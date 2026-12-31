import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import pg from 'pg';
import { createApi } from '../server/api.js'; import { hentTale, udTale } from '../server/tale.js'; import { find } from '../public/match.js'; import { til24 } from '../public/reserve.js'; import { ORD, BY_ID, TYPER, LISTE, VAERDIER } from '../public/ord.js'; import { stilling, foerer, plads, bland, tilbage, snart } from '../public/common.js';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL }), PIN = 'en-lang-studiekode';
let shift = 0, server, base; const start = new Date('2026-12-30').getTime();
const raw = (path, { token, body, ip, h } = {}) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(ip && { 'x-real-ip': ip }), ...h }, body: body && JSON.stringify(body) });
const call = async (path, o) => { const r = await raw(path, o); return { status: r.status, cache: r.headers.get('cache-control'), data: await r.json() }; };
const boot = (pin = PIN) => { server?.close(); server = http.createServer(createApi({ db, pin, baseUrl: () => 'http://x', now: () => start + shift })); return new Promise(r => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api/`; r(); })); };
const studie = (path, body = {}) => call(path, { body: { pin: PIN, ...body } });
test.before(async () => { await db.query('drop table if exists gaester, borde, stand, forsoeg, henvendelser, maal'); await db.query(fs.readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8')); await boot(); });
test.after(async () => { server.closeAllConnections(); server.close(); await db.end(); });

test('ordlisten er gyldig', () => {
  assert.equal(BY_ID.size, ORD.length); for (const m of ORD) assert.ok(m.forms.every(Boolean) && TYPER[m.type], m.id);
  assert.deepEqual(LISTE.map(x => x.point), VAERDIER); assert.equal(new Set(LISTE.flatMap(x => x.ord)).size, ORD.length, 'alle ord står på listen'); for (const x of LISTE) assert.ok(x.ord.length && x.ord.every(m => m.point === x.point && m.type === x.type));
});
test('kun hele ord i de viste former tæller, i den rækkefølge de bliver sagt', () => {
  const g = t => find(t).map(m => m.id);
  const r = g('Vi er stolte. NATO-landene mødtes, og  Kongeriget\nDanmark hilser Grønlands folk. Mors blomster. H.C. Andersen!');
  for (const id of ['stolthed', 'kongeriget-danmark', 'groenland', 'folket', 'h-c-andersen']) assert.ok(r.includes(id), id);
  for (const id of ['nato', 'mor', 'krig']) assert.ok(!r.includes(id), id);
  assert.deepEqual(g('Fred og krig'), ['fred', 'krig']); assert.deepEqual(g(''), []);
});
test('gæsternes sider bruger ikke lookbehind, for så er siden tom på iPhones før iOS 16.4', () => {
  const set = new Set(), hent = f => { if (set.has(f)) return; set.add(f); const s = fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'); assert.doesNotMatch(s, /\(\?<[=!]/, f); for (const m of s.matchAll(/from '\.\/([\w.]+)'/g)) hent(m[1]); };
  for (const f of ['app.js', 'tv.js', 'kontakt.js']) hent(f); assert.ok(set.has('engelsk.js') && set.size >= 6, [...set].join());
});
test('reserven: engangsnøgle fra OpenAI, også hvis sproget afvises, og aldrig den rigtige nøgle', async () => {
  const set = []; let svar = [400, {}]; const falsk = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { set.push([q.url, q.headers.authorization, JSON.parse(b)]); const [k, o] = set.length === 1 ? svar : [200, { value: 'ek_engang' }]; r.statusCode = k; r.end(JSON.stringify(o)); }); }); await new Promise(r => falsk.listen(0, r));
  const api = createApi({ db, pin: 'en-lang-studiekode', baseUrl: () => '', stt: { openai: 'sk-rigtig', openaiHttp: `http://127.0.0.1:${falsk.address().port}` } }), s = http.createServer(api); await new Promise(r => s.listen(0, r));
  const kald = pin => fetch(`http://127.0.0.1:${s.address().port}/api/reserve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) }); assert.equal((await kald('forkert')).status, 403); assert.equal(set.length, 0);
  const r = await kald('en-lang-studiekode'), t = await r.text(); assert.equal(r.status, 200, t); assert.equal(JSON.parse(t).noegle, 'ek_engang'); assert.ok(!t.includes('sk-rigtig')); assert.equal(set.length, 2); assert.equal(set[0][0], '/v1/realtime/client_secrets'); assert.equal(set[0][1], 'Bearer sk-rigtig');
  assert.deepEqual(set[0][2].session.audio.input.transcription, { model: 'gpt-live-transcribe', languages: ['da'] }); assert.equal(set[1][2].session.audio.input.transcription.languages, undefined); s.close(); falsk.close();
  const ud = til24(Int16Array.from([300, 600, 900, 1200]).buffer, 0); assert.deepEqual([...ud], [0, 200, 400, 600, 800, 1000]);
});
test('uret tæller et minut ned og går aldrig under nul', () => {
  assert.equal(tilbage(1000, 1000), 60); assert.equal(tilbage(1000, 0), 60, 'uret må ikke vise over et minut'); assert.equal(tilbage(0, 59001), 1); assert.equal(tilbage(0, 60000), 0); assert.equal(tilbage(0, 1e9), 0);
  assert.equal(snart(0, 15000), 'om 45 sekunder'); assert.equal(snart(0, 59500), 'om 1 sekund'); assert.equal(snart(0, 60000), 'hvert øjeblik');
});
test('fair lodtrækning, delte pladser og hvem der fører', () => {
  const l = ORD.slice(0, 14).map(m => m.id), n = Object.fromEntries(l.map(x => [x, 0])); for (let i = 0; i < 28000; i++) for (const x of bland(l).slice(0, 2)) n[x]++;
  for (const [x, a] of Object.entries(n)) assert.ok(Math.abs(a / 28000 - 1 / 7) < .015, `${x} ${a}`); // Under syv standardafvigelser.
  const p = [{ id: 1, name: 'A', picks: ['krig'] }, { id: 2, name: 'B', picks: ['krig'] }, { id: 3, name: 'C', picks: ['mors-dreng'] }, { id: 4, name: 'D', picks: ['fred'] }], r = stilling(p, ['krig']);
  assert.deepEqual(r.map(x => plads(r, x)), [1, 1, 3, 3]); assert.equal(foerer(r), 'A og B fører med 2'); assert.equal(foerer(r, 2), 'Du og A fører med 2');
  assert.equal(foerer(stilling(p, ['krig', 'mors-dreng'])), 'C fører med 50'); assert.equal(foerer(stilling(p, [])), '');
});
test('et helt spil', async () => {
  const vaert = (await call('join', { body: { name: 'Sletmig', party: true } })).data; assert.equal((await call('bord?b=' + vaert.me.code)).data.name, 'Nytår hos Sletmig'); await call('slet', { token: vaert.token, body: {} }); assert.equal((await db.query('select count(*)::int as n from borde where name like $1', ['%Sletmig%'])).rows[0].n, 0, 'navnet bliver stående på bordet');
  const a = (await call('join', { body: { name: 'Andreas', party: true } })).data, kode = a.me.code; assert.match(kode, /^[A-Z]{5}$/);
  const b = (await call('join', { body: { name: ' Johanne ', code: kode.toLowerCase() } })).data; assert.equal(b.me.name, 'Johanne');
  assert.equal((await call('join', { body: { name: 'johanne', code: kode } })).status, 409); assert.equal((await call('join', { body: { name: 'X', code: 'QQQQQ' } })).status, 404);
  assert.equal((await db.query('select count(*)::int n from gaester')).rows[0].n, 2, 'afvist tilmelding efterlader ingen gæst');
  for (const picks of [['findesikke'], ORD.slice(0, 11).map(m => m.id), 'krig', null, {}]) assert.equal((await call('kasse', { token: a.token, body: { picks } })).status, 400, JSON.stringify(picks));
  assert.equal((await call('kasse', { token: a.token, body: { picks: LISTE.at(-1).ord.slice(0, 10).map(m => m.id) } })).status, 200, 'man må satse alt'); assert.equal((await call('kasse', { token: a.token, body: { picks: ['krig', 'tasmanien', 'mors-dreng'] } })).status, 200); assert.equal((await call('kasse', { token: b.token, body: { picks: ['krig'] } })).status, 200);
  assert.equal((await call('kasse', { token: 'nej', body: { picks: [] } })).status, 401);
  // Ordlisten er ændret, efter at Johanne valgte: ét ord findes ikke mere.
  await db.query('update gaester set picks=$1 where name=$2', [['krig', 'fandtes-engang', 'kaenguru'], 'Johanne']); assert.deepEqual((await call('me', { token: b.token })).data.picks, ['krig', 'kaenguru']); assert.equal((await call('bord?b=' + kode)).data.players[1].n, 2);
  await db.query('update gaester set picks=$1 where name=$2', [['krig'], 'Johanne']); await new Promise(r => setTimeout(r, 1050));
  let t = await call('bord?b=' + kode); assert.equal(t.data.players[0].n, 3); assert.equal(t.data.players[0].picks, undefined, 'ordene er skjult før kl. 18'); assert.match(t.cache, /s-maxage=5/);
  assert.equal((await studie('ord', { add: ['krig'] })).status, 409); assert.equal((await studie('afgoer', { hits: [] })).status, 409);
  assert.equal((await call('forsink', { token: a.token, body: { sek: 500 } })).status, 400); assert.equal((await call('forsink', { token: a.token, body: { sek: 25 } })).status, 200);

  assert.equal(t.data.satser, null, 'det, bordet satser på, er skjult før kl. 17.50');
  shift = Date.parse('2026-12-31T16:55:00Z') - start; await new Promise(r => setTimeout(r, 1050)); t = await call('bord?b=' + kode); assert.equal(t.data.players[0].picks, undefined); assert.deepEqual(t.data.satser, [], 'kun de, der har ti ord, er med');
  shift = 3 * 864e5; await new Promise(r => setTimeout(r, 1050));
  assert.equal((await call('kasse', { token: a.token, body: { picks: [] } })).status, 409); assert.equal((await call('join', { body: { name: 'Sen' } })).status, 409);
  t = await call('bord?b=' + kode); assert.deepEqual(t.data.players[0].picks, ['krig', 'tasmanien', 'mors-dreng']); assert.equal(t.data.delay, 25);
  await Promise.all([studie('ord', { add: ['krig'] }), studie('ord', { add: ['fred'] }), studie('ord', { add: ['krig'] })]);
  let s = (await call('status')).data; assert.deepEqual(s.live.map(x => x.id).sort(), ['fred', 'krig'], 'samtidige ord overskriver ikke hinanden');
  assert.deepEqual((await studie('ord', { remove: ['fred'] })).data.live.map(x => x.id), ['krig']);
  assert.equal((await studie('afgoer', { hits: ['krig', 'mors-dreng'] })).status, 200);
  s = (await call('status')).data; assert.deepEqual(s.final.hist, [[52, 1], [2, 1]]); assert.equal((await studie('ord', { add: ['fred'] })).status, 409);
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
  await boot(); assert.equal((await call('studie', { ip: '9.9.9.9', body: { pin: PIN } })).status, 200, 'den rigtige kode virker, selv om nettet har gættet forkert'); assert.equal((await f(12)).status, 429, 'spærringen overlever en ny instans'); await db.query("insert into forsoeg (ip_hash) select ip_hash from forsoeg, generate_series(1,20)"); assert.equal((await call('studie', { ip: '9.9.9.9', body: { pin: PIN } })).status, 429, 'over 200 gæt lukker helt'); assert.equal((await studie('studie')).status, 200, 'andre er ikke spærret');
  await boot('kort'); assert.equal((await call('studie', { body: { pin: 'kort' } })).status, 503); await boot();
});
test('bordet kan ikke sprænges af samtidige tilmeldinger', async () => {
  const kode = (await call('join', { body: { name: 'Vært', party: true } })).data.me.code;
  const r = await Promise.all(Array.from({ length: 45 }, (_, i) => call('join', { ip: '1.1.1.' + i, body: { name: 'G' + i, code: kode } }))); assert.equal(r.filter(x => x.status === 200).length, 39);
});
test('kontakt uden mail', async () => {
  assert.equal((await call('kontakt', { ip: '2.2.2.2', body: { besked: ' ' } })).status, 400); assert.equal((await call('kontakt', { ip: '2.2.2.2', body: { besked: 'x'.repeat(2001) } })).status, 400);
  const k = (await call('kontakt', { ip: '2.2.2.2', body: { besked: 'Slet mig\r\n<b>Kaj</b>' } })).data.kode; assert.match(k, /^([A-Z]{4}-){3}[A-Z]{4}$/); assert.match((await call('kontakt', { body: { besked: 'spam', web: 'x' } })).data.kode, /-/);
  assert.equal((await db.query('select count(*)::int n from henvendelser where kode_hash<>$1', [k])).rows[0].n, 1, 'robotten blev ikke gemt, og koden ligger kun som aftryk');
  let s = (await call('sag', { body: { kode: k.toLowerCase().replaceAll('-', ' ') } })).data; assert.equal(s.besked, 'Slet mig\n<b>Kaj</b>'); assert.equal(s.svar, null); assert.equal((await call('sag', { body: { kode: 'AAAA' } })).status, 404);
  assert.equal((await call('indbakke', { ip: '3.3.3.3', body: { pin: 'nej' } })).status, 403); assert.equal((await call('svar', { ip: '3.3.3.3', body: { pin: 'nej', id: 1, svar: 'hej' } })).status, 403);
  const [b] = (await studie('indbakke')).data.beskeder; assert.equal((await studie('svar', { id: b.id, svar: 'Det er gjort.' })).status, 200); s = (await call('sag', { body: { kode: k } })).data; assert.equal(s.svar, 'Det er gjort.'); assert.ok(s.svaret);
  for (let i = 0; i < 9; i++) assert.equal((await call('kontakt', { ip: '2.2.2.2', body: { besked: 'nr. ' + i } })).status, 200); assert.equal((await call('kontakt', { ip: '2.2.2.2', body: { besked: 'for meget' } })).status, 429);
  assert.equal((await studie('svar', { id: b.id, slet: true })).status, 200); assert.equal((await call('sag', { body: { kode: k } })).status, 404); assert.equal((await studie('svar', { id: b.id, svar: 'hej' })).status, 404);
});
test('statistikken tæller åbninger uden at gemme, hvem det var', async () => {
  const b = (side, fra, h = {}, ip = '7.7.7.7') => call('besoeg', { ip, body: { side, fra }, h: { 'user-agent': 'Mozilla/5.0 (iPhone) Mobile', 'x-vercel-ip-country': 'DK', 'x-vercel-ip-country-region': '82', 'x-vercel-ip-city': 'Aarhus', ...h } });
  await db.query('delete from maal'); const foer = shift; shift = 0;
  for (let i = 0; i < 6; i++) assert.equal((await b('forside', 'www.reddit.com')).status, 200);
  await b('invitation', '', { 'x-vercel-ip-city': 'S%C3%A6by', 'user-agent': 'Mozilla/5.0 (Macintosh)' }); await b('forside', 'evil.example', { 'x-vercel-ip-city': '%E0%A4%A', 'x-vercel-ip-country-region': '99' }); await b('findes-ikke', ''); await b('forside', '', { 'user-agent': 'Googlebot/2.1' });
  assert.equal((await call('tal', { ip: '7.7.7.8', body: { pin: 'forkert-studiekode' } })).status, 403);
  const { data: d } = await studie('tal'); assert.equal(d.aabnet, 8); assert.deepEqual(d.fra, [['Reddit', 6], ['Andre sider', 1], ['Direkte eller ukendt', 1]]); assert.deepEqual(d.by, [['Aarhus', 6], ['Under fem hver', 2]], 'små byer vises ikke');
  assert.deepEqual(d.enhed, [['Telefon', 7], ['Computer', 1]]); assert.deepEqual(d.land, [['DK', 8]]); assert.deepEqual(d.region[0], ['Midtjylland', 7]); assert.equal(d.timer[0][1], 8); assert.equal(d.ord, null, 'ord skjules, når få har valgt');
  const alt = JSON.stringify((await db.query('select * from maal')).rows); for (const x of ['7.7.7.7', 'iPhone', 'evil', 'www.reddit']) assert.ok(!alt.includes(x), x); assert.ok(alt.includes('Sæby'));
  shift = Date.parse('2026-12-31T17:01:00Z') - start; await b('forside', ''); assert.equal((await db.query("select sum(n)::int as n from maal where slags='besoeg'")).rows[0].n, 8, 'der tælles ikke under talen'); shift = foer;
});
test('oprydningen venter til fristen', async () => {
  assert.equal((await call('oprydning')).data.slettet, false); shift = 40 * 864e5; assert.equal((await call('oprydning')).data.slettet, true);
  assert.equal((await db.query('select count(*)::int n from gaester')).rows[0].n, 0); const breve = async () => (await db.query('select count(*)::int n from henvendelser')).rows[0].n;
  assert.equal(await breve(), 9, 'beskeder bliver en måned længere'); shift = 70 * 864e5; await call('oprydning'); assert.equal(await breve(), 0);
});
