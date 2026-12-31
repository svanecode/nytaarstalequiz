import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';
import { BY_ID, ANTAL, PLADSER, LOCK, OPLAES } from '../public/ord.js';
import { satsninger } from '../public/kupon.js';
import { hentTale } from './tale.js';

class Fail extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const hash = t => createHash('sha256').update(String(t)).digest('hex');
const clean = (s, max, what) => {
  const v = String(s ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!v) throw new Fail(`Skriv ${what}.`);
  if ([...v].length > max) throw new Fail(`Højst ${max} tegn.`);
  return v;
};
/** Beskeder må have linjeskift, men ingen styretegn. */
const brev = s => { const v = String(s ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[^\P{C}\n]/gu, '').replace(/\n{3,}/g, '\n\n').trim(); if ([...v].length < 2) throw new Fail('Skriv en besked.'); if ([...v].length > 2000) throw new Fail('Højst 2.000 tegn.'); return v; };
const LETTERS = 'ABCDEFGHJKLMNPRSTUVXYZ';
const newCode = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const TOM = { live: [], final: null, sendt: null }; // sendt: hvornår kongen begyndte og sluttede.
const SLET = Date.parse('2027-02-01T00:00:00Z'); // Fristen, der står i sidefoden.
const SLET_BREVE = Date.parse('2027-03-01T00:00:00Z'); // En måned senere, så den sidste besked også kan besvares.

// Statistik: kun tællere. Vi gemmer hverken IP-adresse, browser eller noget, der binder to besøg sammen.
const SIDER = ['forside', 'invitation', 'spiller', 'skaerm', 'kontakt'], REGION = { 81: 'Nordjylland', 82: 'Midtjylland', 83: 'Syddanmark', 84: 'Hovedstaden', 85: 'Sjælland' };
const KILDER = [['Reddit', /reddit|redd\.it/], ['Facebook og Messenger', /facebook|messenger|(^|\.)fb\./], ['Instagram', /instagram/], ['LinkedIn', /linkedin|lnkd/], ['Google', /google/], ['Bing, DuckDuckGo og Ecosia', /bing|duckduckgo|ecosia/], ['Bluesky og Mastodon', /bsky|bluesky|mastodon/], ['X', /^(t\.co|x\.com|(www\.)?twitter\.com)$/], ['TV 2', /tv2/], ['DR', /(^|\.)dr\.dk$/], ['Avisen.dk', /(^|\.)avisen\.dk$/]];
const kilde = s => { const v = String(s ?? '').toLowerCase().slice(0, 200); return v ? KILDER.find(([, r]) => r.test(v))?.[0] ?? 'Andre sider' : 'Direkte eller ukendt'; };
const enhed = ua => /ipad|tablet|android(?!.*mobile)/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Telefon' : 'Computer';
const by = s => { try { const b = decodeURIComponent(s ?? '').slice(0, 60); return b === 'Copenhagen' ? 'København' : b; } catch { return ''; } };

export function createApi({ db, pin, baseUrl, lockAt = LOCK, now = () => Date.now(), stt = {}, skrevet = hentTale }) {
  const q = async (text, params) => (await db.query(text, params)).rows;
  const lock = new Date(lockAt).getTime(), locked = () => now() >= lock;
  const memo = new Map();
  const cached = async (key, ms, fn) => {
    const old = memo.get(key);
    if (old && Date.now() - old.at < ms) return old.value;
    const value = fn(); memo.set(key, { at: Date.now(), value });
    value.catch(() => memo.delete(key));
    return value;
  };
  const tx = async fn => {
    const c = await db.connect(); let doed; // Kan den ikke rulle tilbage, er forbindelsen død og skal ikke bruges igen.
    try { await c.query('begin'); const r = await fn(c); await c.query('commit'); return r; }
    catch (e) { await c.query('rollback').catch(x => { doed = x; }); throw e; } finally { c.release(doed); }
  };
  const player = async token => {
    const [p] = token ? await q('select * from gaester where token_hash=$1', [hash(token)]) : [];
    if (!p) throw new Fail('Vi kender dig ikke på denne telefon. Skriv dit navn igen.', 401);
    return p;
  };
  // Ordlisten kan være ændret, siden gæsten valgte. Ord, der er væk eller ikke længere er plads til, giver en tom plads på kuponen.
  const gyldige = picks => picks.filter(id => BY_ID.has(id)).slice(0, ANTAL);
  const me = p => ({ id: Number(p.id), name: p.name, code: p.code, picks: gyldige(p.picks) });
  const open = () => { if (locked()) throw new Fail('Kassen er lukket. Kongen er på.', 409); };

  // Bremser pr. serverinstans. Nok til at stoppe et script, men ikke et helt mobilselskab, hvor mange kunder deler adresse.
  const brake = (max, msg) => { const seen = new Map(); return ip => {
    const t = Date.now(), list = (seen.get(ip) ?? []).filter(x => t - x < 600000);
    if (list.length >= max) throw new Fail(msg, 429);
    if (seen.size > 5000) seen.clear();
    seen.set(ip, [...list, t]);
  }; };
  const joins = brake(400, 'For mange tilmeldinger herfra. Vent ti minutter.'), misses = brake(100, 'For mange forkerte koder. Vent ti minutter.'), breve = brake(10, 'For mange beskeder herfra. Vent ti minutter.'), taelles = brake(1000, 'For mange besøg herfra.');
  // Studiekoden styrer spillet for alle, så forkerte forsøg tælles i databasen på tværs af instanser.
  const admin = async (given, ip) => {
    if (!pin || String(pin).length < 10) throw new Fail('HOST_PIN skal være mindst 10 tegn. Ret den i Vercel, og udrul igen.', 503);
    const who = hash('ip' + ip), [n] = await q("select count(*)::int as n from forsoeg where ip_hash=$1 and at > now() - interval '15 minutes'", [who]);
    if (n.n >= 200) throw new Fail('For mange forkerte koder. Vent et kvarter.', 429);
    if (timingSafeEqual(Buffer.from(hash(given)), Buffer.from(hash(pin)))) return; // Den rigtige kode virker, selv om en gæst på samme net har gættet forkert.
    await q('insert into forsoeg (ip_hash) values ($1)', [who]);
    if (n.n >= 10) throw new Fail('For mange forkerte koder. Vent et kvarter.', 429);
    throw new Fail('Forkert kode.', 403);
  };

  const code = s => { const c = String(s ?? '').toUpperCase().trim(); if (!/^[A-Z]{5}$/.test(c)) throw new Fail('En bordkode er fem bogstaver.'); return c; };
  const seat = (id, c, ip) => tx(async t => {
    // Lås bordet, så to samtidige tilmeldinger ikke kan sprænge grænsen.
    if (!(await t.query('select 1 from borde where code=$1 for update', [c])).rows[0]) { misses(ip); throw new Fail('Bordet findes ikke. Tjek koden.', 404); }
    if ((await t.query('select count(*)::int as n from gaester where code=$1', [c])).rows[0].n >= PLADSER) throw new Fail('Bordet er fuldt. Start et nyt.', 409);
    await t.query('update gaester set code=$1 where id=$2', [c, id]);
  }).catch(e => { throw e.code === '23505' ? new Fail('Navnet er taget ved det bord. Find på et andet.', 409) : e; });
  const newTable = async name => {
    for (let i = 0; i < 6; i++) { const c = newCode(); if ((await q('insert into borde (code,name) values ($1,$2) on conflict do nothing returning code', [c, name]))[0]) return c; }
    throw new Fail('Prøv igen.', 503);
  };
  const party = name => `Nytår hos ${name}`;

  const stand = () => cached('stand', 1000, async () => (await q("select value from stand where key='nu'"))[0]?.value ?? TOM);
  // Fordelingen af point for hele landet. Højst 34 forskellige tal, så telefonen selv kan finde sin plads.
  const fordeling = async (hits, t = db) => (await t.query(`select p::int as p, count(*)::int as n from (
    select coalesce(sum(w.p), 0) as p from gaester g cross join lateral unnest(g.picks) k(id) left join jsonb_to_recordset($1::jsonb) as w(id text, p int) on w.id = k.id group by g.id) x group by 1 order by 1 desc`,
  [JSON.stringify(hits.map(id => ({ id, p: BY_ID.get(id).point })))])).rows.map(x => [x.p, x.n]);
  const change = async fn => {
    const v = await tx(async t => {
      await t.query("insert into stand values ('nu',$1) on conflict do nothing", [JSON.stringify(TOM)]);
      const old = (await t.query("select value from stand where key='nu' for update")).rows[0].value, next = await fn(old, t);
      await t.query("update stand set value=$1 where key='nu'", [JSON.stringify(next)]);
      return next;
    });
    memo.clear(); return v;
  };
  const ids = (list, max = BY_ID.size) => { if (!Array.isArray(list) || list.length > max || list.some(x => !BY_ID.has(x))) throw new Fail('Et af ordene findes ikke. Genindlæs siden.'); return [...new Set(list)]; };
  const afterLock = () => { if (!locked()) throw new Fail('Intet kan sendes ud før kl. 18.00.', 409); };

  const routes = {
    async 'POST join'({ body, ip }) {
      open(); joins(ip);
      const name = clean(body.name, 24, 'dit navn'), given = body.code ? code(body.code) : null, token = randomBytes(24).toString('hex');
      const [p] = await q('insert into gaester (token_hash,name) values ($1,$2) returning *', [hash(token), name]);
      try { if (given || body.party) await seat(p.id, p.code = given ?? await newTable(party(name)), ip); }
      catch (e) { await q('delete from gaester where id=$1', [p.id]); throw e; }
      return { token, me: me(p) };
    },
    async 'GET me'({ token }) { return me(await player(token)); },
    async 'POST bord'({ token, body, ip }) {
      open(); const p = await player(token); if (!body.code) joins(ip);
      await seat(p.id, body.code ? code(body.code) : await newTable(party(p.name)), ip);
      return me(await player(token));
    },
    async 'POST kasse'({ token, body }) {
      open(); const picks = ids(body.picks, ANTAL);
      if (!(await q('update gaester set picks=$1 where token_hash=$2 returning id', [picks, hash(token)]))[0]) throw new Fail('Vi kender dig ikke på denne telefon. Skriv dit navn igen.', 401);
      return { ok: true };
    },
    async 'POST slet'({ token }) { const p = await player(token); await q('delete from gaester where id=$1', [p.id]);
      await q("update borde b set name='Et nytårsselskab' where name=$1 and (code=$2 or not exists (select 1 from gaester g where 'Nytår hos ' || g.name = b.name))", [party(p.name), p.code]); return { ok: true }; }, // Bordet er opkaldt efter gæsten.
    async 'POST forsink'({ token, body }) {
      const p = await player(token), s = body.sek;
      if (!p.code) throw new Fail('Du sidder ikke ved et bord.');
      if (!Number.isInteger(s) || s < 0 || s > 120) throw new Fail('Vælg mellem 0 og 120 sekunder.');
      await q('update borde set delay=$1 where code=$2', [s, p.code]); return { ok: true };
    },
    async 'POST vist'({ body }) { // Tv'et er færdigt med finalen, så telefonerne må vise resultatet.
      const s = await stand(); if (s.final) await q('update borde set shown=$1 where code=$2', [s.final.at, code(body.code)]); return { ok: true };
    },
    async 'POST skaerm'({ body }) { // Bordet har en fælles skærm, så telefonerne venter på finalen dér.
      await q('update borde set skaerm=$1 where code=$2', [body.paa === true, code(body.code)]); return { ok: true };
    },
    async 'GET status'() {
      const s = await stand(), t = now(), near = t > lock - 120000;
      const n = await cached('tal', near ? 5000 : 30000, async () => (await q("select count(*)::int as spillere, count(distinct code)::int as borde from gaester where picks <> '{}'"))[0]);
      return { cache: s.final ? [10, 30] : near ? [2, 2] : [20, 30], now: t, lock, ...n, ...s };
    },
    async 'GET bord'({ query, ip }) {
      const c = code(query.get('b')), [t] = await q('select code,name,delay,shown,skaerm from borde where code=$1', [c]);
      if (!t) { misses(ip); throw new Fail('Bordet findes ikke. Tjek koden.', 404); }
      const show = locked(), list = (await q('select id,name,picks from gaester where code=$1 order by id', [c])).map(p => ({ id: Number(p.id), name: p.name, picks: gyldige(p.picks) }));
      return { cache: show ? [4, 4] : [5, 0], ...t, shown: Number(t.shown), aaben: show, satser: !show && now() >= lock - OPLAES ? satsninger(list) : null, // Ét ord pr. gæst, de sidste ti minutter. Resten er hemmeligt til kl. 18.
        players: list.map(({ id, name, picks }) => ({ id, name, n: picks.length, ...(show && { picks }) })) };
    },
    async 'GET qr'({ query, base }) { return { svg: await QRCode.toString(`${base}/?b=${code(query.get('b'))}`, { type: 'svg', margin: 1, color: { dark: '#0a1230', light: '#ffffff' } }) }; },
    async 'GET oprydning'() { // Kaldes dagligt af Vercel og gør intet før fristen.
      if (now() < SLET) return { slettet: false };
      await q('delete from gaester'); await q('delete from borde'); await q('delete from forsoeg'); await q('delete from maal'); if (now() >= SLET_BREVE) await q('delete from henvendelser'); return { slettet: true };
    },

    async 'POST kontakt'({ body, ip }) {
      const kode = Array.from({ length: 4 }, () => newCode().slice(1)).join('-'); if (body.web) return { kode }; // Feltet er skjult, så kun robotter udfylder det.
      const besked = brev(body.besked); breve(ip);
      if ((await q('select count(*)::int as n from henvendelser'))[0].n >= 500) throw new Fail('Indbakken er fuld lige nu. Prøv igen i morgen.', 503);
      await q('insert into henvendelser (kode_hash,besked) values ($1,$2)', [hash(kode), besked]); return { kode };
    },
    async 'POST sag'({ body, ip }) {
      const k = String(body.kode ?? '').toUpperCase().replace(/[^A-Z]/g, '').match(/.{1,4}/g)?.join('-') ?? '', [s] = await q('select besked,svar,created,svaret from henvendelser where kode_hash=$1', [hash(k)]);
      if (!s) { misses(ip); throw new Fail('Vi kender ikke koden. Tjek, at alle 16 bogstaver er med.', 404); } return s;
    },
    async 'POST indbakke'({ body, ip }) { await admin(body.pin, ip); return { beskeder: (await q('select id,besked,svar,created from henvendelser order by svar is not null, id')).map(b => ({ ...b, id: Number(b.id) })) }; },
    async 'POST svar'({ body, ip }) {
      await admin(body.pin, ip); if (!Number.isInteger(body.id)) throw new Fail('Kunne ikke læses.');
      const [b] = body.slet === true ? await q('delete from henvendelser where id=$1 returning id', [body.id]) : await q('update henvendelser set svar=$1, svaret=now() where id=$2 returning id', [brev(body.svar), body.id]);
      if (!b) throw new Fail('Beskeden findes ikke mere.', 404); return { ok: true };
    },

    async 'POST besoeg'({ body, ip, h }) {
      const t = now(), ua = String(h['user-agent'] ?? ''); if (!SIDER.includes(body.side) || /bot|crawl|spider|preview|externalhit/i.test(ua) || (t > lock - 120000 && t < lock + 1200000)) return { ok: true }; // Under talen får spillet al kraften.
      taelles(ip); const land = /^[A-Z]{2}$/.test(h['x-vercel-ip-country'] ?? '') ? h['x-vercel-ip-country'] : 'Ukendt', dk = land === 'DK', dag = new Date(Math.floor(t / 864e5) * 864e5), time = new Date(Math.floor(t / 36e5) * 36e5);
      const r = [['besoeg', 'alle', time], ['side', body.side, dag], ['fra', kilde(body.fra), dag], ['land', land, dag], ['enhed', enhed(ua), dag], ...(dk ? [['region', REGION[h['x-vercel-ip-country-region']] ?? 'Ukendt', dag], ['by', by(h['x-vercel-ip-city']) || 'Ukendt', dag]] : [])].sort((a, b) => a[0] < b[0] ? -1 : 1); // Fast rækkefølge, så to besøg ikke låser hinanden.
      await q('insert into maal (tid,slags,vaerdi) select * from unnest($1::timestamptz[],$2::text[],$3::text[]) on conflict (tid,slags,vaerdi) do update set n=maal.n+1', [r.map(x => x[2]), r.map(x => x[0]), r.map(x => x[1])]);
      return { ok: true };
    },
    async 'POST tal'({ body, ip }) {
      await admin(body.pin, ip);
      return cached('overblik', 5000, async () => {
        const [m, timer, nye, [g], str, [b], ord] = await Promise.all([q('select slags,vaerdi,sum(n)::int as n from maal group by 1,2 order by 3 desc, 2'), q("select tid,n from maal where slags='besoeg' order by tid"),
          q("select date_trunc('hour',created) as tid,count(*)::int as n from gaester group by 1 order by 1"),
          q("select count(*)::int as alle,count(*) filter (where picks<>'{}')::int as valgt,count(*) filter (where cardinality(picks)=$1)::int as ti,count(*) filter (where code is null)::int as alene from gaester", [ANTAL]),
          q('select s,count(*)::int as n from (select count(*)::int as s from gaester where code is not null group by code) x group by 1 order by 1'), q('select count(*)::int as skaerm from borde where skaerm'),
          q('select o.ord as id,count(*)::int as n from gaester, unnest(picks) as o(ord) group by 1 having count(*)>=5 order by 2 desc,1 limit 15')]);
        const l = (s, faa) => { const r = m.filter(x => x.slags === s).map(x => [x.vaerdi, x.n]); if (!faa) return r; const ud = r.filter(x => x[1] >= 5), rest = r.filter(x => x[1] < 5).reduce((a, x) => a + x[1], 0); return [...ud.slice(0, 15), ...(rest ? [['Under fem hver', rest]] : [])]; }, par = r => r.map(x => [+x.tid, x.n]);
        return { now: now(), aabnet: l('besoeg')[0]?.[1] ?? 0, fra0: timer[0] ? +timer[0].tid : null, timer: par(timer), nye: par(nye), side: l('side'), fra: l('fra'), land: l('land', true), region: l('region', true), by: l('by', true), enhed: l('enhed'),
          gaester: g, borde: { n: str.reduce((a, x) => a + x.n, 0), str: str.map(x => [x.s, x.n]), skaerm: b.skaerm }, ord: g.valgt >= 20 ? ord.map(x => [x.id, x.n]) : null };
      });
    },

    async 'POST studie'({ body, ip }) { await admin(body.pin, ip); memo.delete('stand'); return { ...await stand(), now: now(), lock, stt: !!stt.key, reserve: !!stt.openai }; },
    async 'POST lyd'({ body, ip }) { // Engangsnøgle, så den rigtige nøgle aldrig når browseren.
      await admin(body.pin, ip);
      if (!stt.key) throw new Fail('ELEVENLABS_API_KEY mangler i Vercel. Brug Chromes egen genkendelse.', 503);
      const r = await fetch(`${stt.http ?? 'https://api.elevenlabs.io'}/v1/single-use-token/realtime_scribe`, { method: 'POST', headers: { 'xi-api-key': stt.key }, signal: AbortSignal.timeout(8000) }).catch(() => null);
      const d = r?.ok && await r.json().catch(() => null);
      if (!d?.token) { console.error('lyd', r?.status); throw new Fail(`Lydtjenesten afviste os (${r?.status ?? 'intet svar'}).`, 502); }
      const u = new URL(`${stt.ws ?? 'wss://api.elevenlabs.io'}/v1/speech-to-text/realtime`);
      for (const [k, v] of Object.entries({ model_id: 'scribe_v3_live', language_code: 'da', audio_format: 'pcm_16000', commit_strategy: 'vad', vad_silence_threshold_secs: '0.6', token: d.token })) u.searchParams.set(k, v);
      return { url: u.href };
    },
    async 'POST reserve'({ body, ip }) { // Engangsnøgle til OpenAI, som lytter med, hvis ElevenLabs falder ud.
      await admin(body.pin, ip); if (!stt.openai) throw new Fail('OPENAI_API_KEY mangler i Vercel.', 503);
      const bed = ekstra => fetch(`${stt.openaiHttp ?? 'https://api.openai.com'}/v1/realtime/client_secrets`, { method: 'POST', headers: { Authorization: `Bearer ${stt.openai}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ expires_after: { anchor: 'created_at', seconds: 600 }, session: { type: 'transcription', audio: { input: { format: { type: 'audio/pcm', rate: 24000 }, transcription: { model: 'gpt-live-transcribe', ...ekstra }, turn_detection: null } } } }) }).catch(() => null);
      let r = await bed({ languages: ['da'] }); if (r?.status === 400) { console.error('reserve uden sprog', (await r.text().catch(() => '')).slice(0, 300)); r = await bed({}); }
      const d = await r?.json().catch(() => null); if (!r?.ok || !d?.value) { console.error('reserve', r?.status, d?.error?.code); throw new Fail(`OpenAI afviste os (${d?.error?.code ?? r?.status ?? 'intet svar'}).`, 502); }
      return { url: 'wss://api.openai.com/v1/realtime?intent=transcription', noegle: d.value };
    },
    async 'POST skrevet'({ body, ip }) { // Den skrevne tale hentes, så ingen skal kopiere den i hånden.
      await admin(body.pin, ip); if (![2024, 2025, 2026].includes(body.aar)) throw new Fail('Vælg 2024, 2025 eller 2026.');
      try { return { tekst: await skrevet(body.aar) }; } catch (e) { console.error('skrevet', e.message); throw new Fail('Kunne ikke hente talen fra kongehuset.dk. Indsæt den i hånden.', 502); }
    },
    async 'POST ord'({ body, ip }) { // Tilføj og fjern ord, mens kongen taler.
      await admin(body.pin, ip); afterLock();
      const add = ids(body.add ?? []), remove = ids(body.remove ?? []), tid = body.tid ?? null, at = now(); if (![null, 'venter', 'paa', 'slut'].includes(tid)) throw new Fail('Kunne ikke læses.');
      return change(s => {
        if (s.final) throw new Fail('Spillet er afgjort. Åbn det igen først.', 409);
        const live = s.live.filter(x => !remove.includes(x.id));
        for (const id of add) if (!live.some(x => x.id === id)) live.push({ id, at });
        const start = s.sendt?.start ?? at, sendt = tid === 'paa' ? { start, slut: null } : tid === 'slut' ? { start, slut: s.sendt?.slut ?? at } : tid === 'venter' ? null : s.sendt ?? null;
        return { ...s, live, sendt };
      });
    },
    async 'POST afgoer'({ body, ip }) {
      await admin(body.pin, ip); afterLock();
      const hits = ids(body.hits);
      return change(async (s, t) => {
        return { ...s, final: { hits, at: now(), hist: await fordeling(hits, t) } };
      });
    },
    async 'POST aabn'({ body, ip }) { await admin(body.pin, ip); return change(s => ({ ...s, final: null })); },
  };

  return async function handle(req, res) {
    const send = (status, data) => {
      const s = status === 200 && data.cache; const { cache, ...out } = data;
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', s ? `public, max-age=0, s-maxage=${s[0]}, stale-while-revalidate=${s[1]}` : 'no-store');
      res.end(JSON.stringify(out));
    };
    try {
      const url = new URL(req.url, 'http://x'), route = routes[`${req.method} ${url.pathname.replace(/^\/api\//, '')}`];
      if (!route) return send(404, { error: 'Findes ikke.' });
      let body = {};
      if (req.method === 'POST') {
        let raw = ''; req.setEncoding('utf8');
        for await (const c of req) { raw += c; if (raw.length > 20000) throw new Fail('For meget tekst.', 413); }
        try { body = JSON.parse(raw || '{}') ?? {}; } catch { throw new Fail('Kunne ikke læses.'); }
      }
      send(200, await route({ body, query: url.searchParams, token: req.headers.authorization?.replace(/^Bearer /, ''), base: baseUrl(req), h: req.headers,
        ip: String(req.headers['x-real-ip'] ?? req.socket?.remoteAddress ?? '') }));
    } catch (e) {
      if (!(e instanceof Fail)) console.error(e);
      send(e instanceof Fail ? e.status : 500, { error: e instanceof Fail ? e.message : 'Noget gik galt hos os. Prøv igen.' });
    }
  };
}
