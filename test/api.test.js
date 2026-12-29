import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import pg from 'pg';
import { createApi } from '../server/api.js'; import { hentTale, udTale } from '../server/tale.js'; import { find } from '../public/match.js'; import { ORD, BY_ID, TYPER, UDVALGT } from '../public/ord.js'; import { stilling, taber, tale, plads, bland, fejlskud } from '../public/common.js';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL }), PIN = 'en-lang-studiekode';
let shift = 0, server, base; const start = new Date('2026-12-30').getTime();
const raw = (path, { token, body, ip } = {}) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(ip && { 'x-real-ip': ip }) }, body: body && JSON.stringify(body) });
const call = async (path, o) => { const r = await raw(path, o); return { status: r.status, cache: r.headers.get('cache-control'), data: await r.json() }; };
const boot = (pin = PIN) => { server?.close(); server = http.createServer(createApi({ db, pin, baseUrl: () => 'http://x', now: () => start + shift })); return new Promise(r => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api/`; r(); })); };
const studie = (path, body = {}) => call(path, { body: { pin: PIN, ...body } });
test.before(async () => { await db.query('drop table if exists gaester, borde, stand, forsoeg'); await db.query(fs.readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8')); await boot(); });
test.after(async () => { server.closeAllConnections(); server.close(); await db.end(); });

test('ordlisten er gyldig', () => {
  assert.equal(BY_ID.size, ORD.length); for (const m of ORD) assert.ok(m.forms.every(Boolean) && TYPER[m.type], m.id);
  for (const [t, l] of Object.entries(UDVALGT)) { assert.ok(l.length >= TYPER[t].antal * 2); for (const id of l) assert.equal(BY_ID.get(id)?.type, t, id); }
});
test('kun hele ord i de viste former tæller, i den rækkefølge de bliver sagt', () => {
  const g = t => find(t).map(m => m.id);
  const r = g('Vi er stolte. NATO-landene mødtes, og  Kongeriget\nDanmark hilser Grønlands folk. Mors blomster. H.C. Andersen!');
  for (const id of ['stolthed', 'kongeriget-danmark', 'groenland', 'folket', 'h-c-andersen']) assert.ok(r.includes(id), id);
  for (const id of ['nato', 'mor', 'krig']) assert.ok(!r.includes(id), id);
  assert.deepEqual(g('Fred og krig'), ['fred', 'krig']); assert.deepEqual(g(''), []);
});
test('taberen er den med flest fusere, men aldrig vinderen', () => {
  const p = [{ id: 1, name: 'A', picks: ['mors-dreng', 'told'] }, { id: 2, name: 'B', picks: ['krig', 'fred'] }, { id: 3, name: 'C', picks: ['krig', 'aura', 'nato'] }];
  const r = stilling(p, ['mors-dreng', 'krig', 'fred']); assert.deepEqual(r.map(x => [x.name, x.point]), [['A', 10], ['B', 2], ['C', 1]]); assert.equal(taber(r).name, 'C'); assert.match(tale(r[2]), /»Aura«/);
  assert.equal(taber(stilling(p, [])), null, 'ingen taber, når alle står lige');
  const tom = { id: 9, name: 'Tom', picks: [] }, halv = { id: 8, name: 'Halv', picks: ['told'] };
  assert.equal(taber(stilling([...p, tom, halv], ['mors-dreng', 'krig', 'fred'])).name, 'C', 'en halv kasse har færre fusere end en fuld');
  assert.equal(taber(stilling([p[0], tom], ['mors-dreng'])), null, 'en tom kasse holder ikke tale');
});
test('fair lodtrækning, delte pladser, fulde kasser holder tale, og fejlskud kommer fra bordet', () => {
  const n = Object.fromEntries(UDVALGT.kanon.map(x => [x, 0])); for (let i = 0; i < 28000; i++) for (const x of bland(UDVALGT.kanon).slice(0, 2)) n[x]++;
  for (const [x, a] of Object.entries(n)) assert.ok(Math.abs(a / 28000 - 1 / 7) < .015, `${x} ${a}`); // Under syv standardafvigelser.
  const fuld = Object.entries(UDVALGT).flatMap(([t, l]) => l.slice(-TYPER[t].antal)), r = stilling([{ id: 1, name: 'A', picks: ['krig'] }, { id: 2, name: 'B', picks: ['krig'] }, { id: 3, name: 'C', picks: fuld }, { id: 4, name: 'D', picks: ['fred'] }], ['krig']);
  assert.deepEqual(r.map(p => plads(r, p)), [1, 1, 3, 3]); assert.equal(taber(r).name, 'C');
  assert.deepEqual(fejlskud([{ name: 'A', picks: ['kransekage', 'agf'] }, { name: 'B', picks: ['kransekage'] }], []), ['To ventede på Kransekage. Det gjorde kongen ikke.', 'Kun A troede på AGF.']); assert.deepEqual(fejlskud([{ name: 'A', picks: ['krig'] }], ['krig']), []);
});
test('et helt spil', async () => {
  const a = (await call('join', { body: { name: 'Andreas', party: true } })).data, kode = a.me.code; assert.match(kode, /^[A-Z]{5}$/);
  const b = (await call('join', { body: { name: ' Johanne ', code: kode.toLowerCase() } })).data; assert.equal(b.me.name, 'Johanne');
  assert.equal((await call('join', { body: { name: 'johanne', code: kode } })).status, 409); assert.equal((await call('join', { body: { name: 'X', code: 'QQQQQ' } })).status, 404);
  assert.equal((await db.query('select count(*)::int n from gaester')).rows[0].n, 2, 'afvist tilmelding efterlader ingen gæst');
  for (const picks of [['findesikke'], UDVALGT.kanon.slice(0, 3), UDVALGT.raket.slice(0, 4), 'krig', null, {}]) assert.equal((await call('kasse', { token: a.token, body: { picks } })).status, 400, JSON.stringify(picks));
  assert.equal((await call('kasse', { token: a.token, body: { picks: ['krig', 'tasmanien', 'mors-dreng'] } })).status, 200); assert.equal((await call('kasse', { token: b.token, body: { picks: ['krig'] } })).status, 200);
  assert.equal((await call('kasse', { token: 'nej', body: { picks: [] } })).status, 401);
  let t = await call('bord?b=' + kode); assert.equal(t.data.players[0].n, 3); assert.equal(t.data.players[0].picks, undefined, 'ordene er skjult før kl. 18'); assert.match(t.cache, /s-maxage=5/);
  assert.equal((await studie('ord', { add: ['krig'] })).status, 409); assert.equal((await studie('afgoer', { hits: [] })).status, 409);
  assert.equal((await call('forsink', { token: a.token, body: { sek: 500 } })).status, 400); assert.equal((await call('forsink', { token: a.token, body: { sek: 25 } })).status, 200);

  shift = 3 * 864e5; await new Promise(r => setTimeout(r, 1050));
  assert.equal((await call('kasse', { token: a.token, body: { picks: [] } })).status, 409); assert.equal((await call('join', { body: { name: 'Sen' } })).status, 409);
  t = await call('bord?b=' + kode); assert.deepEqual(t.data.players[0].picks, ['krig', 'tasmanien', 'mors-dreng']); assert.equal(t.data.delay, 25);
  await Promise.all([studie('ord', { add: ['krig'] }), studie('ord', { add: ['fred'] }), studie('ord', { add: ['krig'] })]);
  let s = (await call('status')).data; assert.deepEqual(s.live.map(x => x.id).sort(), ['fred', 'krig'], 'samtidige ord overskriver ikke hinanden');
  assert.deepEqual((await studie('ord', { remove: ['fred'] })).data.live.map(x => x.id), ['krig']);
  assert.equal((await studie('afgoer', { hits: ['krig', 'mors-dreng'] })).status, 200);
  s = (await call('status')).data; assert.deepEqual(s.final.hist, [[11, 1], [1, 1]]); assert.equal((await studie('ord', { add: ['fred'] })).status, 409);
  assert.equal((await call('bord?b=' + kode)).data.skaerm, false, 'uden skærm er udgangspunktet'); await call('skaerm', { body: { code: kode, paa: true } }); assert.equal((await call('bord?b=' + kode)).data.skaerm, true);
  await call('vist', { body: { code: kode } }); assert.equal((await call('bord?b=' + kode)).data.shown, s.final.at);
  assert.equal(s.sendt, null); await studie('aabn'); assert.equal((await studie('ord', { tid: 'vrøvl' })).status, 400);
  const paa = (await studie('ord', { tid: 'paa' })).data.sendt; assert.ok(paa.start && paa.slut === null); assert.deepEqual((await studie('ord', { add: ['krig'] })).data.sendt, paa, 'ord rører ikke sendetiden');
  const slut = (await studie('ord', { tid: 'slut' })).data.sendt; assert.equal(slut.start, paa.start); assert.ok(slut.slut >= slut.start); assert.equal((await studie('ord', { tid: 'paa' })).data.sendt.slut, null); assert.equal((await studie('ord', { tid: 'venter' })).data.sendt, null);
  s = (await call('status')).data; assert.equal(s.final, null); assert.equal(s.live.length, 1);
  assert.equal((await call('slet', { token: b.token, body: {} })).status, 200); assert.equal((await call('me', { token: b.token })).status, 401);
});
test('den skrevne tale klippes ud af siden', async () => {
  const side = `<h1>Læs talen</h1><p>Billedtekst om Labubu</p><div class="rich-text__container__content"><p>K&#xE6;re alle.&nbsp;Vi b&oslash;r</p>${'<p>holde sammen i verden.</p>'.repeat(100)}<p style="x"><br>GUD BEVARE DANMARK</p></div><p>Se også Trump</p>`;
  const t = udTale(side); assert.match(t, /^Kære alle\. Vi bør\nholde/); assert.match(t, /GUD BEVARE DANMARK$/); assert.equal(udTale('<h1>Vedligeholdelse</h1>'), null); assert.equal(udTale(side.replace('BEVARE', '')), null, 'en halv tale er ingen tale');
  assert.equal(await hentTale(2026, async () => ({ status: 404 })), null); await assert.rejects(hentTale(2026, async () => ({ status: 500 })));
});
test('studiekoden kan ikke gættes', async () => {
  shift = 0; const f = i => call('studie', { ip: '9.9.9.9', body: { pin: 'gæt' + i } });
  for (let i = 0; i < 10; i++) assert.equal((await f(i)).status, 403); assert.equal((await f(11)).status, 429);
  await boot(); assert.equal((await call('studie', { ip: '9.9.9.9', body: { pin: PIN } })).status, 429, 'spærringen overlever en ny instans'); assert.equal((await studie('studie')).status, 200, 'andre er ikke spærret');
  await boot('kort'); assert.equal((await call('studie', { body: { pin: 'kort' } })).status, 503); await boot();
});
test('bordet kan ikke sprænges af samtidige tilmeldinger', async () => {
  const kode = (await call('join', { body: { name: 'Vært', party: true } })).data.me.code;
  const r = await Promise.all(Array.from({ length: 45 }, (_, i) => call('join', { ip: '1.1.1.' + i, body: { name: 'G' + i, code: kode } }))); assert.equal(r.filter(x => x.status === 200).length, 39);
});
test('oprydningen venter til fristen', async () => {
  assert.equal((await call('oprydning')).data.slettet, false); shift = 40 * 864e5; assert.equal((await call('oprydning')).data.slettet, true);
  assert.equal((await db.query('select count(*)::int n from gaester')).rows[0].n, 0);
});
