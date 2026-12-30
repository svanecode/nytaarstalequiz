// Siden /test og reserven i studiet i en rigtig browser, med efterlignet lyd og genkendelse. Brug: DATABASE_URL=… node test/proeve.mjs [mappe-til-billeder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2] ?? path.join(os.tmpdir(), 'nytaarstalequiz-proeve'), fejl = []; fs.mkdirSync(out, { recursive: true });
const noegle = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end('{"token":"engang"}'); }).listen(3121);
const LOCK_FILE = path.join(out, 'lukket'); fs.rmSync(LOCK_FILE, { force: true });
const srv = spawn('node', ['server/local.js'], { env: { ...process.env, PORT: '3120', HOST_PIN: 'en-lang-studiekode', LOCK_FILE, ELEVENLABS_API_KEY: 'k', STT_HTTP: 'http://127.0.0.1:3121', STT_WS: 'ws://127.0.0.1:3122' }, stdio: 'inherit' }); await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const TALE = 'Kære alle. Der er krig i Europa, og vi håber på fred i Grønland. Gud bevare Danmark';
const side = async url => {
  const c = await b.newContext({ viewport: { width: 1000, height: 900 }, permissions: ['microphone'] }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => fejl.push(e.message)); p.on('dialog', d => d.accept()); p.kald = [];
  p.on('request', q => /api\/(ord|afgoer|aabn)/.test(q.url()) && p.kald.push(q.url()));
  await p.addInitScript(() => {
    navigator.mediaDevices.getDisplayMedia = async () => navigator.mediaDevices.getUserMedia({ audio: true });
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start(spor) { window.gen = this; this.spor = spor; setTimeout(() => this.onstart?.(), 20); } stop() { setTimeout(() => this.onend?.(), 20); } };
    window.sigChrome = t => { const x = [{ transcript: t }]; x.isFinal = true; gen.onresult({ resultIndex: 0, results: [x] }); };
  });
  await p.route('**/api/skrevet', async x => { p.aar = x.request().postDataJSON().aar; await x.fulfill({ json: { tekst: TALE } }); });
  await p.routeWebSocket(/speech-to-text\/realtime/, ws => { p.eleven = t => ws.send(JSON.stringify({ message_type: 'committed_transcript', text: t })); setTimeout(() => ws.send('{"message_type":"session_started"}'), 50); });
  await p.goto('http://127.0.0.1:3120' + url); await p.fill('[name=pin]', 'en-lang-studiekode'); await p.click('.knap'); return p;
};
try {
  const p = await side('/test'); await p.waitForSelector('#aar'); await p.selectOption('#aar', '2020'); if (!/Margrethe.*2020/.test(decodeURIComponent(await p.getAttribute('#yt', 'href')))) fejl.push('forkert link til YouTube'); await p.screenshot({ path: out + '/test-1.png' });
  await p.click('[data-a=start]'); await p.waitForSelector('#fase:text-is("Venter på talen")'); if (p.aar !== 2020) fejl.push('hentede ' + p.aar); await p.waitForFunction(() => document.querySelectorAll('#resultat section').length === 2 && [...document.querySelectorAll('#resultat .svag')].every(e => e.textContent === 'Lytter.'));
  if (!await p.evaluate(() => gen.spor?.kind === 'audio')) fejl.push('Chrome hører ikke fanen');
  p.eleven('Værten nævner fred.'); await p.click('[data-a=nu]'); p.eleven('Kære alle. Der er krig i Europa.'); p.eleven('Vi håber på fred i Grønland. Gud bevare Danmark'); await p.evaluate(() => sigChrome('kære alle der er krig i Europa og en flæskesteg')); await p.waitForSelector('text=5 af 5'); await p.screenshot({ path: out + '/test-2.png' });
  await p.click('[data-a=slut]'); await p.waitForSelector('#fase:text-is("Resultatet")'); await p.waitForSelector('text=Alle ord blev hørt'); await p.waitForSelector('text=2 af 5'); await p.waitForSelector('text=1 forkert'); await p.waitForSelector('li:has-text("Grønland")'); await p.screenshot({ path: out + '/test-3.png', fullPage: true });
  await p.click('[data-a=igen]'); await p.selectOption('#med', 'chrome'); await p.click('[data-a=start]'); await p.waitForSelector('#fase:text-is("Venter på talen")'); if (await p.locator('#resultat section').count() !== 1) fejl.push('kun Chrome bruger også kvoten'); if (p.kald.length) fejl.push('testen sender ud: ' + p.kald);
  // Reserven i studiet: skift fra lydtjenesten til Chrome midt i talen uden at miste noget.
  fs.writeFileSync(LOCK_FILE, '1'); const s = await side('/studie'); await s.click('[data-a=fane]'); await s.waitForSelector('text=Lytter.'); await s.click('[data-a=luft]'); s.eleven('Der er krig.'); await s.waitForSelector('#sagt >> text=Krig');
  await s.click('[data-a=stop]'); await s.waitForSelector('text=Lytningen er stoppet'); await s.screenshot({ path: out + '/studie-reserve.png' });
  await s.click('[data-a=chrome]'); await s.waitForSelector('text=Lytter.'); await s.evaluate(() => sigChrome('og fred i Grønland')); await s.waitForSelector('#sagt >> text=Grønland'); if (await s.locator('#sagt .ord').count() !== 3 || await s.textContent('#fase') !== 'Kongen taler') fejl.push('skiftet til Chrome tabte noget');
  await s.waitForSelector('text=Alt er sendt.'); await s.click('[data-a=luft]'); await s.click('[data-a=afgoernu]'); await s.waitForSelector('#fase:text-is("Spillet er afgjort")');
} catch (e) { fejl.push(e.message); }
console.log(fejl.length ? fejl.join('\n') : 'Testsiden virker'); await b.close(); srv.kill(); noegle.close(); process.exitCode = fejl.length ? 1 : 0;
