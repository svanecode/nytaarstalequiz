import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import pg from 'pg';
import { createApi } from '../server/api.js'; import { count } from '../server/match.js'; import { MARKETS, BY_ID } from '../public/markets.js';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let shift = 0, server, base;
const call = async (path, { token, body } = {}) => { const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: body && JSON.stringify(body) }); return { status: r.status, data: await r.json() }; };
const boot = () => { server?.close(); server = http.createServer(createApi({ db, pin: 'hemmelig', baseUrl: () => 'http://x', now: () => new Date('2026-12-30').getTime() + shift })); return new Promise(r => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api/`; r(); })); };
test.before(async () => { await db.query('drop table if exists players, tables, settings'); await db.query(fs.readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8')); await boot(); });
test.after(async () => { server.closeAllConnections(); server.close(); await db.end(); });

test('ordlisten er gyldig', () => { assert.equal(BY_ID.size, MARKETS.length); for (const m of MARKETS) assert.ok(m.odds > 1 && m.odds <= 100 && m.forms.every(Boolean), m.id); });
test('kun hele ord i de viste former tæller', () => {
  const g = t => Object.fromEntries(count(t).map(m => [m.id, m]));
  let r = g('Vi er stolte. NATO-landene mødtes, og  Kongeriget\nDanmark hilser Grønlands folk. Den 31. Mors blomster. H.C. Andersen!');
  assert.ok(r.stolthed.hit && r['kongeriget-danmark'].hit && r.groenland.hit && r.folket.hit && r['h-c-andersen'].hit);
  assert.ok(!r.nato.hit && !r.mor.hit && !r.krig.hit);
  r = g('Danmark '.repeat(6)); assert.equal(r['over-danmark'].hit, true); assert.equal(r['under-danmark'].hit, false);
  r = g(''); assert.equal(r['under-mary'].hit, true); assert.equal(count('').filter(m => m.hit).length, 8);
});
test('et helt spil', async () => {
  const a = (await call('join', { body: { name: 'Andreas' } })).data;
  const t = (await call('table', { token: a.token, body: { name: 'Nytår i Lystrup' } })).data;
  assert.match(t.table, /^[A-Z]{5}$/);
  const b = (await call('join', { body: { name: ' Johanne ', table: t.table.toLowerCase() } })).data;
  assert.equal(b.me.name, 'Johanne'); assert.equal(b.me.table, t.table);
  assert.equal((await call('join', { body: { name: 'johanne', table: t.table } })).status, 409);
  assert.equal((await db.query('select count(*)::int n from players')).rows[0].n, 2, 'afvist tilmelding efterlader ingen spiller');
  assert.equal((await call('join', { body: { name: 'X', table: 'QQQQQ' } })).status, 404);
  for (const bets of [{ findesikke: 50 }, { krig: 300 }, { krig: 75 }, { krig: -50 }, { krig: '50' }, { krig: 250, fred: 250, told: 250, usa: 250, eu: 50 }, null, []]) assert.equal((await call('bets', { token: a.token, body: { bets } })).status, 400, JSON.stringify(bets));
  assert.equal((await call('bets', { token: a.token, body: { bets: { krig: 250, told: 100 } } })).status, 200);
  assert.equal((await call('bets', { token: b.token, body: { bets: { told: 250 } } })).status, 200);
  assert.equal((await call('bets', { token: 'nej', body: { bets: {} } })).status, 401);
  let s = (await call('table?b=' + t.table)).data;
  assert.equal(s.players[0].staked, 350); assert.equal(s.players[0].bets, undefined, 'bud er skjult før kl. 18');
  assert.equal((await call('settle', { body: { pin: 'hemmelig', hits: [] } })).status, 409);
  shift = 3 * 864e5;
  assert.equal((await call('bets', { token: a.token, body: { bets: {} } })).status, 409);
  assert.equal((await call('join', { body: { name: 'Sen' } })).status, 409);
  assert.deepEqual((await call('table?b=' + t.table)).data.players[0].bets, { krig: 250, told: 100 });
  assert.equal((await call('preview', { body: { pin: 'gæt', text: '' } })).status, 403);
  assert.equal((await call('settle', { body: { pin: 'hemmelig', hits: ['krig'] } })).status, 200);
  s = (await call('table?b=' + t.table)).data;
  assert.deepEqual(s.players.map(p => [p.score, p.hits]), [[263, 1], [0, 0]]); // 250 x 1,05 = 262,5
  const m = (await call('me', { token: a.token })).data; assert.equal(m.rank, 1);
  await boot(); assert.equal((await call('status')).data.top.length, 1);
  await call('undo', { body: { pin: 'hemmelig' } }); assert.equal((await call('status')).data.result, null);
});
test('bordet kan ikke sprænges af samtidige tilmeldinger', async () => {
  shift = 0; const a = (await call('join', { body: { name: 'Vært' } })).data, t = (await call('table', { token: a.token, body: { name: 'Fuldt' } })).data.table;
  const r = await Promise.all(Array.from({ length: 45 }, (_, i) => call('join', { body: { name: 'G' + i, table: t } })));
  assert.equal(r.filter(x => x.status === 200).length, 39);
});
