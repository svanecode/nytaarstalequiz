// En hel nytårsaften i en rigtig browser, med en efterlignet lydtjeneste. Brug: DATABASE_URL=… npm run test:browser [-- mappe-til-billeder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import pg from 'pg';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? path.join(os.tmpdir(), 'kongens-fyrvaerkeri'); fs.mkdirSync(out, { recursive: true });
const LOCK_FILE = path.join(out, 'lukket'); fs.rmSync(LOCK_FILE, { force: true });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect(); await db.query('drop table if exists gaester, borde, stand, forsoeg'); await db.end();
const noegle = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify({ token: q.headers['xi-api-key'] === 'k' ? 'engang' : null })); }).listen(3114);
const srv = spawn('node', ['server/local.js'], { env: { ...process.env, PORT: '3112', HOST_PIN: 'en-lang-studiekode', LOCK_FILE, ELEVENLABS_API_KEY: 'k', STT_HTTP: 'http://127.0.0.1:3114', STT_WS: 'ws://127.0.0.1:3115' }, stdio: 'inherit' }); await new Promise(r => setTimeout(r, 1500));
const base = 'http://127.0.0.1:3112', problems = [], b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const page = async (w, h, url, foer) => { const c = await b.newContext({ viewport: { width: w, height: h }, permissions: ['clipboard-write', 'microphone'] }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => problems.push('JS ' + e.message)); p.on('console', m => m.type() === 'error' && problems.push(m.text())); p.on('dialog', d => d.accept()); await foer?.(p); await p.goto(base + url); return p; };
const shot = async (p, n, full) => { await p.waitForTimeout(300); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) problems.push(`${n}: vandret scroll ${o}`); await p.screenshot({ path: `${out}/${n}.png`, fullPage: full }); };
const pak = async (p, ord) => { for (const o of ord) { await p.click(`.ord:text-is("${o[0]}")`); if (o[1]) { await p.click('[data-a=tilf]').catch(() => {}); await p.click('[data-a=videre]'); } } };
try {
  const a = await page(375, 760, '/'); await shot(a, '01-forside'); await a.click('[data-a=start]'); await a.fill('[name=name]', 'Andreas'); await shot(a, '02-start'); await a.click('form .knap'); await a.waitForSelector('.ord');
  await a.click('.ord:text-is("Krig")'); await shot(a, '03-pak'); await a.click('[data-a=tilf]'); await a.click('[data-a=videre]');
  await a.click('[data-a=alle]'); await a.fill('#q', 'svinemælk'); await a.waitForSelector('text=hører til under kanonslag'); await a.fill('#q', ''); await a.click('[data-a=alle]');
  await pak(a, [['Tasmanien', 1]]); await a.click('.ord:text-is("Mors dreng")'); await shot(a, '04-kanon'); await a.click('[data-a=tilf]'); await a.click('[data-a=videre]'); await a.waitForSelector('.qr svg'); await shot(a, '05-klar', true);
  const kode = (await a.textContent('.kode')).trim(), gaest = [];
  for (const n of ['Johanne', 'Onkel Kaj med det lange n']) { const p = await page(375, 760, '/?b=' + kode); await p.waitForSelector('text=Nytår hos Andreas'); if (!gaest.length) await shot(p, '06-inviteret'); await p.fill('[name=name]', n); await p.click('form .knap'); await p.waitForSelector('.ord'); for (let i = 0; i < 3; i++) { await p.click('[data-a=tilf]'); await p.click('[data-a=videre]'); } await p.waitForSelector('text=Din kasse er pakket'); gaest.push(p); }
  const k = await page(375, 760, '/'); await k.click('[data-a=kode]'); await k.fill('[name=code]', kode); await k.fill('[name=name]', 'Sent Ude'); await k.click('form .knap'); await k.waitForSelector('.ord');
  await a.reload(); await a.waitForSelector('text=Din kasse er pakket'); if (await a.locator('.kasse li').count() !== 10) problems.push('kassen overlevede ikke genindlæsning');
  const tv = await page(1280, 720, '/tv?b=' + kode); await tv.waitForSelector('.qr svg'); await shot(tv, '07-tv-lobby');

  let lyd, bidder = 0, forbindelser = 0;
  const s = await page(900, 900, '/studie', p => p.routeWebSocket(/speech-to-text\/realtime/, ws => { forbindelser++; if (!/token=engang/.test(ws.url())) problems.push('nøglen mangler i ' + ws.url()); lyd = m => ws.send(JSON.stringify(m)); lyd.luk = () => ws.close(); ws.onMessage(m => { const d = JSON.parse(m); if (d.message_type === 'input_audio_chunk' && atob(d.audio_base_64).length === 8000) bidder++; }); setTimeout(() => lyd({ message_type: 'session_started' }), 50); }));
  await s.fill('[name=pin]', 'en-lang-studiekode'); await s.click('.knap'); await s.click('[data-a=mik]'); await s.waitForSelector('text=Lytter.'); await s.waitForTimeout(900); if (bidder < 2) problems.push('ingen lyd sendt');
  lyd({ message_type: 'committed_transcript', text: 'Prøve med fred og Grønland.' }); await s.waitForSelector('#sagt >> text=Fred'); await shot(s, '08-studie-proeve');
  fs.writeFileSync(LOCK_FILE, '1'); await a.waitForSelector('text=Kongen taler', { timeout: 20000 }); await shot(a, '09-stille');
  await s.waitForSelector('[data-a=luft]:enabled', { timeout: 20000 }).catch(async () => { await s.reload(); await s.waitForSelector('[data-a=luft]:enabled'); await s.click('[data-a=mik]'); await s.waitForSelector('text=Lytter.'); });
  lyd({ message_type: 'partial_transcript', text: 'Værten siger fred' }); await s.click('[data-a=luft]');
  lyd({ message_type: 'partial_transcript', text: 'Værten siger fred Kære alle der er krig i' }); lyd({ message_type: 'partial_transcript', text: 'Værten siger fred Kære alle der er krig i Euro' });
  await a.waitForSelector('.kasse .af:has-text("Krig")', { timeout: 15000 }); await a.waitForTimeout(700); await shot(a, '10-live');
  lyd({ message_type: 'committed_transcript', text: 'Værten siger fred Kære alle, der er krig i Europa.' }); lyd.luk(); await s.waitForTimeout(2500); if (forbindelser < 2) problems.push('forbandt ikke igen'); await s.waitForSelector('text=Lytter.');
  lyd({ message_type: 'committed_transcript', text: 'Dronningen og jeg var på Tasmanien. Min egen mors dreng.' }); await a.waitForSelector('#skaal:not([hidden])', { timeout: 15000 }); await a.waitForTimeout(500); await shot(a, '11-skaal'); await a.click('#skaal');
  if ((await s.textContent('#sagt')).includes('Fred')) problems.push('værtens snak talte med'); await shot(s, '12-studie-live', true); await shot(a, '13-live-bord', true); await a.click('[data-a=plus]'); await a.waitForSelector('text=5 sek.');
  await s.fill('#facit', 'Kære alle. Krig og fred. Dronningen og jeg var på Tasmanien. Min egen mors dreng. Gud bevare Danmark'); await s.click('[data-a=sammenlign]'); await s.waitForSelector('text=Skrevet, men ikke hørt'); await s.click('[data-a=afgoer]'); await s.waitForSelector('text=Spillet er afgjort');
  await a.waitForSelector("text=Se på tv'et", { timeout: 20000 }); if (await a.isVisible('#skaal')) problems.push('skålen hænger over slutskærmen'); await shot(a, '14-se-tv'); await tv.waitForSelector('[data-a=go]', { timeout: 20000 }); await shot(tv, '15-tv-start'); await tv.click('[data-a=go]'); await tv.waitForTimeout(1100); await shot(tv, '16-tv-ord');
  await tv.waitForSelector('.skaal', { timeout: 30000 }); await tv.waitForTimeout(1000); await shot(tv, '17-tv-kanon'); await tv.waitForSelector('.fusere'); await shot(tv, '18-tv-fusere'); await tv.click('[data-a=slut]'); await tv.waitForTimeout(1300); await shot(tv, '19-tv-vinder'); await tv.click('[data-a=tale]'); await shot(tv, '20-tv-tale');
  await a.waitForSelector('text=i hele landet', { timeout: 30000 }); await shot(a, '21-resultat', true);
  const d = await page(1280, 720, '/tv?demo&hurtig'); await d.click('[data-a=go]'); await d.waitForSelector('text=Nytårets bedste kasse', { timeout: 20000 }); const m = await page(375, 700, '/tv?demo&hurtig'); await m.click('[data-a=go]'); await m.waitForSelector('.scene'); await shot(m, '22-tv-paa-telefon');
} catch (e) { problems.push('AFBRUDT ' + e.message); }
console.log(problems.length ? problems : 'Alt gik godt'); await b.close(); srv.kill(); noegle.close(); process.exit(problems.length ? 1 : 0);
