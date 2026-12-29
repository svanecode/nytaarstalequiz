import test from 'node:test'; import assert from 'node:assert/strict';
import { satser, satsninger, resten } from '../public/kupon.js'; import { ORD, BY_ID, ANTAL, VAERDIER } from '../public/ord.js'; import { find } from '../public/match.js'; import { bland } from '../public/common.js';
const id = n => ORD.find(m => m.name === n).id;
test('alle ord tæller i den form, de står på kuponen', () => {
  for (const m of ORD) { assert.ok(find(`Kære alle, ${m.name}.`).some(x => x.id === m.id), m.name); assert.ok(VAERDIER.includes(m.point), m.name); }
});
test('gæsten satser på sit dyreste ord, men helst ikke på krig og sygdom', () => {
  assert.equal(satser([]), null); assert.equal(satser(['findes-ikke']), null); assert.equal(satser([id('Krig')]), id('Krig')); assert.equal(satser([id('Gaza'), id('Sammen')]), id('Sammen')); assert.equal(satser([id('Sammen'), id('Pingvin'), id('Mors dreng')]), id('Pingvin'));
  const g = [1, 2, 3].map(i => ({ id: i, picks: resten([]) })), s = satsninger([...g, { id: 4, picks: [id('Krig')] }]); assert.deepEqual(s.map(x => x.gaest).sort(), [1, 2, 3], 'kun de, der har ti ord, er med');
  for (const x of s) { assert.deepEqual(Object.keys(x), ['gaest', 'id'], 'de andre ni ord slipper ikke ud'); assert.ok(g.find(y => y.id === x.gaest).picks.includes(x.id)); } assert.deepEqual(s.map(x => BY_ID.get(x.id).point), s.map(x => BY_ID.get(x.id).point).sort((a, b) => a - b));
});
test('spillet kan vælge resten uden at røre gæstens egne', () => {
  for (let i = 0; i < 200; i++) { const egne = bland(ORD).slice(0, i % 11).map(m => m.id), r = resten(egne); assert.equal(new Set(r).size, ANTAL); assert.deepEqual(r.slice(0, egne.length), egne); assert.ok(r.every(id => BY_ID.has(id))); }
});
