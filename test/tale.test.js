import test from 'node:test'; import assert from 'node:assert/strict';
import { tale, hoejt, resten, alvor } from '../public/tale.js'; import { ORD, BY_ID, ANTAL, VAERDIER } from '../public/ord.js'; import { find } from '../public/match.js'; import { bland } from '../public/common.js';
const helt = s => `${s.foer}${s.foran}${s.ord}${s.slut}`, SJOV = tale(ORD.filter(m => !alvor(m.id)).map(m => m.id)).map(s => s.efter);
test('alle ord kan stå i talen i en form, der tæller', () => {
  for (const m of ORD) { const [s] = tale([m.id]); assert.ok(find(helt(s)).some(x => x.id === m.id), `${m.name}: ${helt(s)}`); assert.ok(VAERDIER.includes(m.point), m.name); }
});
test('ti frie ord giver ti forskellige sætninger, og alvor får aldrig en joke', () => {
  const grupper = [ORD, ORD.filter(m => alvor(m.id)), ...Object.values(Object.groupBy(ORD, m => m.cat)), ORD.filter(m => m.point >= 20)].filter(g => g.length >= 10);
  for (const g of grupper) for (let i = 0; i < 300; i++) {
    const p = bland(g).slice(0, 10).map(m => m.id), t = tale(p); assert.deepEqual(t.map(s => s.id), p); assert.equal(new Set(t.map(s => s.foer + s.slut)).size, 10, t.map(helt).join(' / ')); assert.deepEqual(tale(p), t);
    for (const s of t) { assert.ok(find(helt(s)).some(x => x.id === s.id), helt(s)); if (alvor(s.id)) assert.ok(!SJOV.includes(s.efter), helt(s)); }
    const h = hoejt(p, i); assert.ok(h.ord && (!alvor(h.id) || p.every(alvor)));
  }
});
test('kongen kan vælge resten uden at røre gæstens egne', () => {
  for (let i = 0; i < 200; i++) { const egne = bland(ORD).slice(0, i % 11).map(m => m.id), r = resten(egne); assert.equal(new Set(r).size, ANTAL); assert.deepEqual(r.slice(0, egne.length), egne); assert.ok(r.every(id => BY_ID.has(id))); }
});
