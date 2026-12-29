import test from 'node:test'; import assert from 'node:assert/strict';
import { HUL, ALVOR, fordel, linje, bud, resten, hoejt, FULDT } from '../public/tale.js'; import { ORD, BY_ID, TYPER } from '../public/ord.js'; import { find } from '../public/match.js';
test('hvert hul har mindst otte ord til den rigtige pris, og ordet tæller i den form, det står', () => {
  for (const [t, x] of Object.entries(TYPER)) assert.equal(HUL.filter(h => h.type === t).length, x.antal);
  const set = new Set();
  for (const [n, h] of HUL.entries()) { assert.ok(h.ord.length >= 8); for (const o of h.ord) {
    assert.equal(BY_ID.get(o.id)?.type, h.type, `${o.navn} hører ikke til i hul ${n}`); assert.ok(!set.has(o.id), `${o.navn} står to steder`); set.add(o.id);
    const s = linje(n, o.id); assert.ok(find(`${s.foer}${s.foran}${s.ord}${s.slut}`).some(x => x.id === o.id), `${o.navn} tæller ikke som »${o.ord}«`);
  } }
  assert.ok(![...ALVOR].includes(undefined)); assert.equal(FULDT, 34);
});
test('talen kan altid skrives igen ud fra ordene', () => {
  for (let i = 0; i < 300; i++) { const p = resten([]); assert.equal(new Set(p).size, 10); for (const [t, x] of Object.entries(TYPER)) assert.equal(p.filter(id => BY_ID.get(id).type === t).length, x.antal); assert.deepEqual(new Set(fordel(p)), new Set(p)); }
  for (const m of ORD) { const f = fordel([m.id]), n = f.indexOf(m.id); assert.ok(n >= 0, m.name); const s = linje(n, m.id); if (ALVOR.has(m.id) && !HUL[n].ord.some(o => o.id === m.id)) assert.doesNotMatch(s.efter, /mig|bilen|sagt|op\./); }
  const l = ['krig', 'sorg']; assert.equal(linje(fordel(l).indexOf('sorg'), 'sorg').ord, 'Sorg');
});
test('otte naboer læser mindst fem forskellige sætninger højt, og aldrig alvor', () => {
  for (let i = 0; i < 200; i++) { const l = Array.from({ length: 8 }, (_, j) => hoejt(resten([]), i + j)); assert.ok(l.every(x => x.ord && !ALVOR.has(x.id))); assert.ok(new Set(l.map(x => x.foer)).size >= 5); }
});
test('gæsterne får forskellige bud, men altid de samme, når siden åbnes igen', () => {
  for (let g = 1; g < 200; g++) for (const [n, h] of HUL.entries()) { const b = bud(n, g); assert.equal(new Set(b.map(o => o.id)).size, 4); for (const o of h.ord.slice(0, 2)) assert.ok(b.includes(o), 'alle får de to fælles ord'); }
  assert.deepEqual(bud(4, 7), bud(4, 7)); assert.notDeepEqual(bud(4, 7), bud(4, 8)); assert.equal(new Set([...bud(4, 7), ...bud(4, 7, 1)].map(o => o.id)).size, 8);
});
