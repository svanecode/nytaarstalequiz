// Prøver undertekstlæseren på en rigtig fane. Ingen database, ingen nøgler, og intet sendes ud. Brug: node test/laeser.mjs, og åbn http://localhost:3160 i Chrome.
// Log og billeder lægges i en midlertidig mappe, som skrives i terminalen.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const rod = new URL('../public/', import.meta.url).pathname, ud = fs.mkdtempSync(path.join(os.tmpdir(), 'dr-undertekster-')), port = 3160; let nr = 0;
const side = `<!doctype html><html lang="da"><meta charset="utf-8"><title>Undertekstlæser</title><style>body{font:18px/1.4 system-ui;margin:2rem;max-width:60rem}button{font:inherit;padding:.6rem 1rem}b{background:#fd6}li{margin:.3rem 0}</style><h1>Undertekstlæser</h1><button id="k">Del DR-fanen</button><p id="s">Ikke startet.</p><ol id="l" reversed></ol><script type="module" src="/_proev.js"></script></html>`;
const kode = `import { laesUndertekst } from '/undertekst.js'; import { find } from '/match.js'; import { BY_ID } from '/ord.js';
const s = document.querySelector('#s'), l = document.querySelector('#l'), log = o => fetch('/_log', { method: 'POST', body: JSON.stringify({ kl: new Date().toISOString(), ...o }) }); let li = null, sidst = null, billeder = 0;
document.querySelector('#k').onclick = async () => {
  const strom = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }), spor = strom.getVideoTracks()[0], v = document.createElement('video'); v.srcObject = strom; v.muted = true; await v.play(); s.textContent = 'Gør læseren klar.'; log({ start: spor.getSettings() });
  const billede = async (id, navn) => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); await fetch('/_billede?n=' + navn + '-' + id, { method: 'POST', body: await new Promise(r => c.toBlob(r, 'image/png')) }); };
  setInterval(() => billeder < 6 && ++billeder && billede(billeder, 'fast'), 10000);
  laesUndertekst(spor, { onKlar() { s.textContent = 'Læser. Venter på den første undertekst.'; log({ klar: true }); }, onTik() {}, onFejl(m) { s.textContent = 'Fejl: ' + m; log({ fejl: m }); },
    onTekst(t, n) { if (!t) return; if (n !== sidst) { sidst = n; li = l.insertBefore(document.createElement('li'), l.firstChild); if (n <= 30) billede(n, 'tekst'); } li.textContent = t + '  '; const o = find(t).map(x => BY_ID.get(x.id).name); if (o.length) { const b = document.createElement('b'); b.textContent = o.join(', '); li.append(b); } s.textContent = 'Læser underteksterne.'; log({ nr: n, tekst: t, ord: o }); }, onOrd(ids) { log({ taeller: ids }); } });
};`;
const csp = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers, typer = { js: 'text/javascript', gz: 'application/octet-stream', css: 'text/css' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); for (const h of csp) if (new RegExp(`^${h.source}$`).test(u.pathname)) for (const x of h.headers) r.setHeader(x.key, x.value); // Samme sikkerhedsregler som i drift.
  if (q.method === 'POST') { const b = []; for await (const d of q) b.push(d); const d = Buffer.concat(b); if (u.pathname === '/_log') { fs.appendFileSync(path.join(ud, 'log.jsonl'), d + '\n'); console.log(d.toString()); } else if (u.pathname === '/_billede' && nr++ < 60) fs.writeFileSync(path.join(ud, u.searchParams.get('n').replace(/[^a-z0-9-]/g, '') + '.png'), d); return r.end(); }
  if (u.pathname === '/') { r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(side); } if (u.pathname === '/_proev.js') { r.setHeader('Content-Type', 'text/javascript'); return r.end(kode); }
  const f = path.join(rod, path.normalize(u.pathname)); if (!f.startsWith(rod) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', typer[f.split('.').pop()] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', () => console.log(`Åbn http://localhost:${port} i Chrome. Log og billeder: ${ud}`));
