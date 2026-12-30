// Studiet hen over kl. 17.45 og kl. 18 med et ur, der går. Brug: DATABASE_URL=… node test/skift.mjs [mappe-til-billeder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
import { LOCK } from '../public/ord.js';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2] ?? path.join(os.tmpdir(), 'nytaarstalequiz-skift'), fejl = []; fs.mkdirSync(out, { recursive: true });
const L = path.join(out, 'lukket'), klokken = foer => { fs.writeFileSync(L, 'oplaes'); const t = (Date.now() - 300000 + foer) / 1000; fs.utimesSync(L, t, t); }; // foer: millisekunder til kl. 18.
const noegle = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end('{"token":"engang"}'); }).listen(3141);
klokken(15 * 60000 + 9000);
const srv = spawn('node', ['server/local.js'], { env: { ...process.env, PORT: '3140', HOST_PIN: 'en-lang-studiekode', LOCK_FILE: L, ELEVENLABS_API_KEY: 'k', STT_HTTP: 'http://127.0.0.1:3141', STT_WS: 'ws://127.0.0.1:3142' }, stdio: 'inherit' }); await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), status = async () => (await fetch('http://127.0.0.1:3140/api/status')).json();
try {
  const c = await b.newContext({ viewport: { width: 900, height: 900 }, permissions: ['microphone'] }), p = await c.newPage(); let lyd; const kald = []; p.setDefaultTimeout(12000); p.on('pageerror', e => fejl.push(e.message)); p.on('dialog', d => d.accept()); p.on('request', q => /api\/(ord|afgoer)$/.test(q.url()) && kald.push(q.url()));
  await p.routeWebSocket(/speech-to-text\/realtime/, ws => { lyd = t => ws.send(JSON.stringify({ message_type: 'committed_transcript', text: t })); setTimeout(() => ws.send('{"message_type":"session_started"}'), 50); });
  await p.goto('http://127.0.0.1:3140/studie'); await p.fill('[name=pin]', 'en-lang-studiekode'); await p.click('.knap'); await p.waitForSelector('#ur:has-text("Generalprøve")'); await p.click('[data-a=mik]'); await p.waitForSelector('text=Lytter.'); await p.click('[data-a=luft]'); lyd('Fred i verden.'); await p.waitForSelector('#sagt >> text=Fred');
  // Kl. 17.45: generalprøven slutter midt i det hele, og lytningen fortsætter.
  await p.waitForSelector('#ur:has-text("Nu gælder det")'); await p.waitForSelector('#fase:text-is("Venter på kongen")'); if (await p.locator('#sagt .ord').count()) fejl.push('ordene fra generalprøven blev hængende'); if (!await p.isDisabled('[data-a=luft]')) fejl.push('kongen kan starte et kvarter for tidligt'); if (await p.isVisible('[data-a=uden]')) fejl.push('kan afgøres før kl. 18');
  lyd('Værten nævner Grønland.'); await p.waitForSelector('#tekst >> text=Værten nævner'); await p.fill('#q', 'Krig'); await p.click('#ord .ord:has-text("Krig")'); await p.waitForSelector('text=Tryk Kongen taler nu først'); await p.screenshot({ path: out + '/kvart-i.png' });
  // Kl. 17.59.48: han begynder lidt før tid. Ordene venter og kommer ud kl. 18, uden at noget nulstilles.
  klokken(12000); await p.reload(); await p.waitForSelector('#fase'); await p.click('[data-a=mik]'); await p.waitForSelector('text=Lytter.'); await p.click('[data-a=luft]'); lyd('Der er krig i Europa.'); await p.waitForSelector('text=Ordene sendes kl. 18'); await p.screenshot({ path: out + '/foer-18.png' });
  if (kald.length || (await status()).live.length) fejl.push('noget blev sendt før kl. 18: ' + kald);
  await p.waitForSelector('#sagt >> text=Europa', { timeout: 20000 }); lyd('Og fred.'); await p.waitForSelector('#sagt >> text=Fred'); await p.waitForSelector('text=Alt er sendt.'); const s = await status(); if (s.live.length !== 3 || !s.sendt?.start || s.sendt.start < Date.parse(LOCK)) fejl.push('serveren fik ikke det hele: ' + JSON.stringify(s)); if (await p.textContent('#fase') !== 'Kongen taler') fejl.push('studiet nulstillede sig kl. 18'); if (await p.textContent('#fejl')) fejl.push('fejl i studiet: ' + await p.textContent('#fejl'));
} catch (e) { fejl.push(e.message); }
console.log(fejl.length ? fejl.join('\n') : 'Skiftet kl. 17.45 og kl. 18 virker'); await b.close(); srv.kill(); noegle.close(); process.exitCode = fejl.length ? 1 : 0;
