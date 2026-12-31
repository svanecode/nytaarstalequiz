import test from 'node:test'; import assert from 'node:assert/strict';
import { samler, saml } from '../public/undertekst.js'; import { maske, ens } from '../public/maske.js';
const linje = (s, sikker = 95) => s.split(' ').map(tekst => ({ tekst, sikker }));
test('et ord i underteksten skal ses to gange, før det tæller', () => {
  const s = samler(); assert.deepEqual(s(1, 'Der er krig i Europa').nye, []); assert.deepEqual(s(1, 'Der er kr1g i Europa').nye.includes('krig'), false);
  const r = s(1, 'Der er krig i Europa'); assert.ok(r.nye.includes('krig')); assert.ok(!s(1, 'Der er krig i Europa').nye.includes('krig'), 'kun én gang');
  const f = samler(); f(1, 'fred'); assert.deepEqual(f(2, 'krig').nye, [], 'to forskellige undertekster er ikke to aflæsninger');
});
test('læsningen stopper, når to i træk er ens, eller efter seks forsøg', () => {
  const s = samler(); assert.equal(s(1, 'a b').faerdig, false); assert.equal(s(1, 'a b').faerdig, true);
  for (let i = 0; i < 5; i++) assert.equal(s(2, 'x' + i).faerdig, false); assert.equal(s(2, 'y').faerdig, true); assert.equal(s(3, '').faerdig, false);
});
test('et navn må være delt mellem to undertekster, men gamle ord følger ikke med', () => {
  const s = samler(); s(1, 'Fred og hilsen til Dronning'); s(1, 'Fred og hilsen til Dronning'); s(2, 'Mary og børnene');
  const { nye } = s(2, 'Mary og børnene'); assert.ok(nye.includes('dronning-mary')); assert.ok(!nye.includes('fred'));
});
test('flimrer baggrunden, er det stadig den samme undertekst', () => {
  const s = samler(); assert.deepEqual(s(1, 'v sved, tårer og glæde, kommer de med.').nye, []); assert.deepEqual(s(2, 'sved, tårer og glæde, kommer de med. 3').nye, ['glaede']); assert.deepEqual(s(3, '7').nye, []); assert.deepEqual(s(4, 'f sved, tårer og glæde, kommer de med.').nye, [], 'kun én gang');
  assert.deepEqual(s(5, 'Der er krig i Europa').nye, []); assert.ok(s(6, 'Der er krig i Europa').nye.includes('krig'));
});
test('linjer samles, og usikre ord og streger ryger ud', () => {
  assert.equal(saml([linje('- Der er NATO-'), linje('landene i dag.')]), 'Der er NATO-landene i dag.'); assert.equal(saml([[...linje('Fred'), ...linje('krig', 20)], linje('— |')]), 'Fred');
});
test('masken finder lyse tegn på mørk boks og intet andet', () => {
  const b = 400, h = 200, billede = f => { const p = new Uint8ClampedArray(b * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const v = f(x, y), i = (y * b + x) * 4; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; } return maske(p, b, h); };
  const tegn = (x, y, fra = 100) => y > 100 && y < 130 && x > fra && x < fra + 160 && x % 20 < 6 ? 250 : y > 90 && y < 140 && x > 80 && x < 300 ? 40 : 180;
  const a = billede((x, y) => tegn(x, y)); assert.ok(a); assert.ok(a.kasse[1] >= 70 && a.kasse[3] <= 160); assert.ok(ens(a, billede((x, y) => tegn(x, y)))); assert.ok(!ens(a, billede((x, y) => tegn(x - 9, y))));
  assert.equal(billede(() => 240), null, 'hvid side'); assert.equal(billede(() => 20), null, 'mørkt billede'); assert.equal(billede((x, y) => x % 16 < 8 && y % 16 < 8 ? 230 : 160), null, 'ternet skjorte');
});
