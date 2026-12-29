// Lokal server med samme adresser som på Vercel. Kræver DATABASE_URL.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import pg from 'pg';
import { createApi } from './api.js';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '../public'), port = +(process.env.PORT ?? 3000);
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await db.query(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
// LOCK_FILE lader browsertesten flytte lukketiden, mens serveren kører.
const lock = () => process.env.LOCK_FILE && fs.existsSync(process.env.LOCK_FILE);
const api = createApi({ db, pin: process.env.HOST_PIN ?? 'nytaarstest', baseUrl: r => `http://${r.headers.host}`, lockAt: process.env.LOCK_AT,
  stt: { key: process.env.ELEVENLABS_API_KEY, http: process.env.STT_HTTP, ws: process.env.STT_WS }, kontakt: process.env.KONTAKT ?? '', now: () => Date.now() + (lock() ? 10 * 864e5 : 0) });
const { headers } = JSON.parse(fs.readFileSync(path.join(here, '../vercel.json'), 'utf8')); // Samme sikkerhedsregler som i drift.
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
http.createServer((req, res) => {
  for (const h of headers[0].headers) res.setHeader(h.key, h.value);
  if (req.url.startsWith('/api/')) return api(req, res);
  let p = path.normalize(decodeURIComponent(req.url.split('?')[0])); if (p === '/') p = '/index.html'; if (!path.extname(p)) p += '.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', types[path.extname(f).slice(1)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
