// Lokal server med samme adresser som på Vercel. Kræver DATABASE_URL.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import pg from 'pg';
import { createApi } from './api.js'; import { LOCK } from '../public/ord.js';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '../public'), port = +(process.env.PORT ?? 3000);
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await db.query(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
// LOCK_FILE giver browsertesten sit eget ur: to dage før talen, og kl. 18 i det øjeblik filen bliver til. Står der »oplaes« i den, er klokken 17.55.
const lock = () => process.env.LOCK_FILE && fs.existsSync(process.env.LOCK_FILE), foedt = Date.now();
const minutter = () => fs.readFileSync(process.env.LOCK_FILE, 'utf8') === 'oplaes' ? 300000 : 0;
const ur = () => !process.env.LOCK_FILE ? Date.now() : lock() ? Date.parse(LOCK) - minutter() + Math.round(Date.now() - fs.statSync(process.env.LOCK_FILE).mtimeMs) : Date.parse(LOCK) - 2 * 864e5 + Date.now() - foedt;
const api = createApi({ db, pin: process.env.HOST_PIN ?? 'nytaarstest', baseUrl: r => `http://${r.headers.host}`, lockAt: process.env.LOCK_AT,
  stt: { key: process.env.ELEVENLABS_API_KEY, http: process.env.STT_HTTP, ws: process.env.STT_WS, openai: process.env.OPENAI_API_KEY, openaiHttp: process.env.OPENAI_HTTP }, now: ur });
const { headers } = JSON.parse(fs.readFileSync(path.join(here, '../vercel.json'), 'utf8')); // Samme sikkerhedsregler som i drift.
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', txt: 'text/plain; charset=utf-8', xml: 'application/xml' };
// Vercels mellemcache: gemmer svaret i s-maxage, giver et gammelt videre i stale-while-revalidate og viser ingen af delene til telefonen.
const gemt = new Map();
async function hent(req, k) {
  const h = {}, ud = { statusCode: 200, setHeader: (n, v) => { h[n] = v; } }; await new Promise(ok => { ud.end = t => { ud.tekst = t; ok(); }; api(req, ud); });
  const [, frisk, gammel] = /s-maxage=(\d+), stale-while-revalidate=(\d+)/.exec(h['Cache-Control'] ?? '') ?? []; if (frisk) h['Cache-Control'] = 'public, max-age=0';
  const svar = { h, kode: ud.statusCode, tekst: ud.tekst, frisk: Date.now() + frisk * 1000, slut: Date.now() + (+frisk + +gammel) * 1000 }; if (frisk) gemt.set(k, svar); return svar;
}
async function kant(req, res) {
  const k = `${lock() ? minutter() : -1} ${req.url}`; let s = gemt.get(k);
  if (!s || Date.now() > s.slut) s = await hent(req, k); else if (Date.now() > s.frisk) hent(req, k).catch(() => {});
  for (const [n, v] of Object.entries(s.h)) res.setHeader(n, v); res.statusCode = s.kode; res.end(s.tekst);
}
http.createServer((req, res) => {
  for (const r of headers) if (new RegExp(`^${r.source}$`).test(req.url.split('?')[0])) for (const h of r.headers) res.setHeader(h.key, h.value);
  if (req.url.startsWith('/api/')) return req.method === 'GET' ? kant(req, res) : api(req, res);
  let p = path.normalize(decodeURIComponent(req.url.split('?')[0])); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', types[path.extname(f).slice(1)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
