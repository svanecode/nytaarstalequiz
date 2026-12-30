import test from 'node:test'; import assert from 'node:assert/strict';
import { satser, satsninger, resten } from '../public/kupon.js'; import { ORD, BY_ID, ANTAL, VAERDIER } from '../public/ord.js'; import { find } from '../public/match.js'; import { forloeb } from '../public/finale.js'; import { bland } from '../public/common.js';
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
test('beslægtede ord og dele af navne giver ikke point', () => {
  const tael = t => find(t).map(x => x.id);
  for (const [t, id] of [['jødiske familier', 'antisemitisme'], ['67 år', 'six-seven'], ['6-7 år', 'six-seven'], ['Smukfest', 'roskilde-festival'], ['en blyant', 'kladdehaefte'], ['herrelandsholdet i fodbold', 'haandbold'], ['Novo Nordisk', 'norden'], ['en øl', 'fredagsoel'], ['GTA', 'gta-6'], ['søens folk', 'folket'], ['ulven', 'problemulv'], ['mistrivsel', 'trivsel'], ['rystelser', 'jordskaelv']]) { assert.ok(BY_ID.has(id), id); assert.ok(!tael(t).includes(id), t); }
  assert.deepEqual(tael('Novo Nordisk og nordisk samarbejde'), ['novo-nordisk', 'norden'], 'ordet tæller, når det også står for sig selv'); assert.deepEqual(tael('søens folk'), ['soeens-folk']);
});
test('delt sejr viser alle vindere og ingens kupon alene', () => {
  const p = [{ id: 1, name: 'A', picks: ['krig', 'fred'] }, { id: 2, name: 'B', picks: ['krig', 'verden'] }, { id: 3, name: 'C', picks: ['krig'] }], slags = h => forloeb(p, h).map(t => t.slags);
  const l = forloeb(p, ['krig', 'fred', 'verden']); assert.equal(l.filter(t => t.slags === 'kupon').length, 0); assert.deepEqual(l.find(t => t.slags === 'delt').vindere.map(x => x.name), ['A', 'B']); assert.ok(slags(['krig', 'fred']).includes('kupon')); assert.ok(!slags(['krig', 'fred']).includes('delt'));
});
