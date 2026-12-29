import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';
import { BY_ID, MARKETS, RULES, LOCK } from '../public/markets.js';
import { count } from './match.js';

class Fail extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const hash = t => createHash('sha256').update(String(t)).digest('hex');
const clean = (s, max, what) => {
  const v = String(s ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!v) throw new Fail(`Skriv ${what}.`);
  if ([...v].length > max) throw new Fail(`Højst ${max} tegn.`);
  return v;
};
const LETTERS = 'ABCDEFGHJKLMNPRSTUVXYZ';
const newCode = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
// Landsstillingen viser titler i stedet for navne, så ingen skal læse eller moderere fremmedes navne.
const A = ['Kammerjunker', 'Hofjægermester', 'Kammerherre', 'Overhofmester', 'Livlæge', 'Hofdame', 'Staldmester', 'Mundskænk', 'Hofmarskal', 'Lakaj', 'Løjtnant', 'Etatsråd', 'Geheimeråd', 'Ridder', 'Baronesse', 'Køkkenchef', 'Kancelliråd'];
const B = ['Vejle Nord', 'Rema 1000', 'Rønde', 'Brugsen i Hammel', 'Motorvej E45', 'Ikast', 'Kvickly', 'Hobro Rasteplads', 'Hirtshals', 'Bilka Tilst', 'Ringe', 'Thyborøn', 'Fakse', 'Skjern', 'Harald Nyborg', 'Tarm', 'Holeby', 'Billund Lufthavn', 'Vemb', 'Lystrup'];
export const title = id => `${A[(id * 7) % A.length]} af ${B[(id * 3) % B.length]} nr. ${id}`;

export function createApi({ db, pin, baseUrl, lockAt = LOCK, now = () => Date.now() }) {
  const q = async (text, params) => (await db.query(text, params)).rows;
  const locked = () => now() >= new Date(lockAt).getTime();
  const memo = new Map();
  const cached = async (key, ms, fn) => {
    const old = memo.get(key);
    if (old && Date.now() - old.at < ms) return old.value;
    const value = fn(); memo.set(key, { at: Date.now(), value });
    value.catch(() => memo.delete(key));
    return value;
  };
  const player = async token => {
    const [p] = token ? await q('select * from players where token_hash=$1', [hash(token)]) : [];
    if (!p) throw new Fail('Vi kender dig ikke på denne enhed. Skriv dit navn igen.', 401);
    return p;
  };
  const result = () => cached('result', 5000, async () => (await q("select value from settings where key='result'"))[0]?.value ?? null);
  const me = async p => {
    const out = { id: Number(p.id), name: p.name, table: p.table_code, bets: p.bets, title: title(Number(p.id)) };
    if (await result()) {
      const [r] = await q('select count(*)::int as n from players where score > $1', [p.score]);
      Object.assign(out, { score: p.score, hits: p.hits, rank: r.n + 1 });
    }
    return out;
  };
  const open = () => { if (locked()) throw new Fail('Spillet lukkede kl. 18.00. Kongen er på.', 409); };
  const admin = given => {
    const a = Buffer.from(hash(given)), b = Buffer.from(hash(pin));
    if (!pin || !timingSafeEqual(a, b)) throw new Fail('Forkert kode.', 403);
  };
  const seat = async (id, code) => {
    // Lås bordet, så to samtidige tilmeldinger ikke kan sprænge grænsen.
    const c = await db.connect();
    try {
      await c.query('begin');
      const t = (await c.query('select code from tables where code=$1 for update', [code])).rows[0];
      if (!t) throw new Fail('Bordet findes ikke. Tjek koden.', 404);
      const n = (await c.query('select count(*)::int as n from players where table_code=$1', [code])).rows[0].n;
      if (n >= RULES.seats) throw new Fail('Bordet er fuldt. Opret et nyt.', 409);
      await c.query('update players set table_code=$1 where id=$2', [code, id]);
      await c.query('commit');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      if (e.code === '23505') throw new Fail('Navnet er taget ved det bord. Find på et andet.', 409);
      throw e;
    } finally { c.release(); }
  };
  const joins = new Map(); // Bremse pr. serverinstans. Nok til at stoppe et script, ikke en familie på samme wifi.
  const brake = ip => {
    const t = Date.now(), list = (joins.get(ip) ?? []).filter(x => t - x < 600000);
    if (list.length >= 60) throw new Fail('For mange tilmeldinger herfra. Vent ti minutter.', 429);
    if (joins.size > 5000) joins.clear();
    joins.set(ip, [...list, t]);
  };
  const code = s => { const c = String(s ?? '').toUpperCase().trim(); if (!/^[A-Z]{5}$/.test(c)) throw new Fail('En bordkode er fem bogstaver.'); return c; };

  const routes = {
    async 'POST join'({ body, ip }) {
      open(); brake(ip);
      const name = clean(body.name, 24, 'dit navn'), table = body.table ? code(body.table) : null;
      if (table && !(await q('select 1 from tables where code=$1', [table]))[0]) throw new Fail('Bordet findes ikke. Tjek koden.', 404);
      const token = randomBytes(24).toString('hex');
      const [p] = await q('insert into players (token_hash,name) values ($1,$2) returning *', [hash(token), name]);
      if (table) try { await seat(p.id, table); } catch (e) { await q('delete from players where id=$1', [p.id]); throw e; }
      return { token, me: await me({ ...p, table_code: table }) };
    },
    async 'GET me'({ token }) { return me(await player(token)); },
    async 'POST table'({ token, body, ip }) {
      open(); const p = await player(token);
      if (body.code) await seat(p.id, code(body.code));
      else {
        brake(ip);
        const name = clean(body.name, 30, 'et navn til bordet');
        for (let i = 0; ; i++) {
          const c = newCode();
          if ((await q('insert into tables (code,name) values ($1,$2) on conflict do nothing returning code', [c, name]))[0]) { await seat(p.id, c); break; }
          if (i > 5) throw new Fail('Prøv igen.', 503);
        }
      }
      return me(await player(token));
    },
    async 'POST bets'({ token, body }) {
      open();
      const bets = {}, given = body.bets;
      if (!given || typeof given !== 'object' || Array.isArray(given)) throw new Fail('Kuponen kan ikke læses.');
      let sum = 0;
      for (const [id, stake] of Object.entries(given)) {
        if (!BY_ID.has(id)) throw new Fail('Et af ordene findes ikke længere. Genindlæs siden.');
        if (!Number.isInteger(stake) || stake < RULES.chip || stake > RULES.max || stake % RULES.chip) throw new Fail('Ugyldig indsats.');
        bets[id] = stake; sum += stake;
      }
      if (sum > RULES.purse) throw new Fail('Du har kun 1.000 daler.');
      const [p] = await q('update players set bets=$1, updated=now() where token_hash=$2 returning id', [JSON.stringify(bets), hash(token)]);
      if (!p) throw new Fail('Vi kender dig ikke på denne enhed. Skriv dit navn igen.', 401);
      return { ok: true };
    },
    async 'GET status'() {
      const r = await result();
      const s = await cached('stats', 30000, async () => {
        const [n] = await q("select count(*)::int as players, count(*) filter (where bets <> '{}')::int as active, count(distinct table_code)::int as tables from players");
        const pop = await q('select b.key as id, count(*)::int as n from players, jsonb_object_keys(bets) as b(key) group by 1');
        return { ...n, pop: Object.fromEntries(pop.map(x => [x.id, x.n])) };
      });
      const top = r ? (await cached('top', 10000, () => q('select id, score, hits from players where score > 0 order by score desc, id limit 50'))).map(x => ({ title: title(Number(x.id)), score: x.score, hits: x.hits })) : undefined;
      return { cache: r ? 10 : 20, now: now(), lock: new Date(lockAt).getTime(), ...s, result: r, top };
    },
    async 'GET table'({ query }) {
      const c = code(query.get('b'));
      const [t] = await q('select code,name from tables where code=$1', [c]);
      if (!t) throw new Fail('Bordet findes ikke. Tjek koden.', 404);
      const r = await result(), show = locked() || !!r;
      const list = await q('select id,name,bets,score,hits from players where table_code=$1 order by id', [c]);
      return { ...t, now: now(), lock: new Date(lockAt).getTime(), locked: show, result: r, players: list.map(p => ({
        id: Number(p.id), name: p.name, staked: Object.values(p.bets).reduce((a, b) => a + b, 0),
        ...(show && { bets: p.bets }), ...(r && { score: p.score, hits: p.hits }) })) };
    },
    async 'GET qr'({ query, base }) { return { svg: await QRCode.toString(`${base}/?b=${code(query.get('b'))}`, { type: 'svg', margin: 1, color: { dark: '#10233f', light: '#ffffff' } }) }; },
    async 'POST preview'({ body }) { admin(body.pin); return { markets: count(String(body.text ?? '').slice(0, 60000)) }; },
    async 'POST settle'({ body }) {
      admin(body.pin);
      if (!locked()) throw new Fail('Du kan først afgøre, når spillet er lukket kl. 18.00.', 409);
      if (!Array.isArray(body.hits) || body.hits.some(h => !BY_ID.has(h))) throw new Fail('Listen over ord kan ikke læses.');
      const hits = [...new Set(body.hits)], won = hits.map(id => ({ id, odds: BY_ID.get(id).odds }));
      const c = await db.connect();
      try {
        await c.query('begin');
        await c.query(`update players p set (score, hits) = (
          select coalesce(sum(round(b.value::int * w.odds)), 0)::int, count(w.id)::int
          from jsonb_each_text(p.bets) b join jsonb_to_recordset($1::jsonb) as w(id text, odds numeric) on w.id = b.key)`, [JSON.stringify(won)]);
        await c.query("insert into settings values ('result',$1) on conflict (key) do update set value=excluded.value", [JSON.stringify({ hits, at: now() })]);
        await c.query('commit');
      } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
      memo.clear();
      return { ok: true, hits: hits.length, of: MARKETS.length };
    },
    async 'POST undo'({ body }) { admin(body.pin); await q("delete from settings where key='result'"); await q('update players set score=0, hits=0'); memo.clear(); return { ok: true }; },
  };

  return async function handle(req, res) {
    const send = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const s = status === 200 && data.cache; delete data.cache;
      res.setHeader('Cache-Control', s ? `public, max-age=0, s-maxage=${s}, stale-while-revalidate=30` : 'no-store');
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://x');
      const route = routes[`${req.method} ${url.pathname.replace(/^\/api\//, '')}`];
      if (!route) return send(404, { error: 'Findes ikke.' });
      let body = {};
      if (req.method === 'POST') {
        let raw = ''; req.setEncoding('utf8');
        for await (const c of req) { raw += c; if (raw.length > 150000) throw new Fail('For meget tekst.', 413); }
        try { body = JSON.parse(raw || '{}') ?? {}; } catch { throw new Fail('Kunne ikke læses.'); }
      }
      send(200, await route({ body, query: url.searchParams, token: req.headers.authorization?.replace(/^Bearer /, ''), base: baseUrl(req),
        ip: String(req.headers['x-real-ip'] ?? req.socket?.remoteAddress ?? '') }));
    } catch (e) {
      if (!(e instanceof Fail)) console.error(e);
      send(e.status ?? 500, { error: e instanceof Fail ? e.message : 'Noget gik galt hos os. Prøv igen.' });
    }
  };
}
