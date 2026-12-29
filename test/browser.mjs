// Et helt spil i en rigtig browser. Brug: DATABASE_URL=… npm run test:browser [-- mappe-til-billeder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? path.join(os.tmpdir(), 'hofbookmakeren'); fs.mkdirSync(out, { recursive: true });
const LOCK_FILE = path.join(out, 'lukket'); fs.rmSync(LOCK_FILE, { force: true });
const srv = spawn('node', ['server/local.js'], { env: { ...process.env, PORT: '3112', HOST_PIN: 'test', LOCK_FILE }, stdio: 'inherit' }); await new Promise(r => setTimeout(r, 1500));
const base = 'http://127.0.0.1:3112', problems = [], b = await chromium.launch();
const page = async (w, h, url) => { const c = await b.newContext({ viewport: { width: w, height: h }, permissions: ['clipboard-write'] }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => problems.push('JS ' + e.message)); p.on('console', m => m.type() === 'error' && problems.push(m.text())); p.on('dialog', d => d.accept()); await p.goto(base + url); return p; };
const shot = async (p, n) => { await p.waitForTimeout(350); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) problems.push(`${n}: vandret scroll ${o}`); await p.screenshot({ path: `${out}/${n}.png` }); };
const bet = async (p, word, s) => { await p.fill('#q', word); await p.locator('.ord').first().click(); await p.click(`[data-s="${s}"]`); };
try {
  const a = await page(375, 760, '/'); await shot(a, '1-start'); await a.fill('[name=name]', 'Andreas'); await a.click('.knap'); await a.waitForSelector('.ord'); await shot(a, '2-odds');
  await bet(a, 'dronning mary', 250); await bet(a, 'tasmanien', 250); await bet(a, 'krig', 250); await bet(a, 'mors dreng', 100); await a.fill('#q', ''); await a.locator('.ord').nth(3).click(); await shot(a, '3-valgt');
  await a.waitForSelector('text=Gemt'); await a.click('.klynger button:nth-child(4)'); await a.selectOption('#s', 'hoej'); await shot(a, '4-sorteret'); await a.click('[data-t=kupon]'); await shot(a, '5-kupon');
  await a.click('[data-t=bord]'); await a.fill('#ny input', 'Nytår i Lystrup'); await a.click('#ny button'); await a.waitForSelector('.qr svg'); await shot(a, '6-bord'); const code = (await a.textContent('.kode')).trim();
  for (const [n, w] of [['Johanne', 'told'], ['Onkel Kaj med det lange navn', 'svinemælk']]) { const p = await page(375, 760, '/?b=' + code); await p.waitForSelector('text=Nytår i Lystrup'); await p.fill('[name=name]', n); await p.click('.knap'); await p.waitForSelector('.ord'); await bet(p, w, 250); await bet(p, 'færøerne', 150); await p.waitForSelector('text=Gemt'); }
  await a.reload(); await a.waitForSelector('.saldo b'); if (!(await a.textContent('.saldo')).includes('150')) problems.push('kuponen overlevede ikke genindlæsning');
  const tv = await page(1280, 720, '/tv?b=' + code); await tv.waitForSelector('.qr svg'); await shot(tv, '7-tv-lobby'); await a.click('[data-t=land]'); await shot(a, '8-land');
  fs.writeFileSync(LOCK_FILE, '1'); await a.reload(); await a.click('[data-t=bord]'); await a.waitForSelector('details'); await a.locator('summary').first().click(); await shot(a, '9-lukket');
  const v = await page(375, 760, '/afgoer'); await v.fill('[name=pin]', 'test'); await v.fill('textarea', 'Dronning Mary og jeg var på Tasmanien. Krigen raser. Færøerne er skønne. GUD BEVARE DANMARK'); await v.click('.knap'); await v.waitForSelector('#gem'); await shot(v, '10-afgoer'); await v.click('#gem'); await v.waitForSelector('text=Spillet er afgjort');
  await a.reload(); await a.waitForSelector('.facit'); await shot(a, '11-facit'); await a.click('[data-t=bord]'); await a.waitForSelector('.tale'); await a.screenshot({ path: `${out}/12-bord-facit.png`, fullPage: true });
  await tv.reload(); await tv.click('[data-a=go]'); await tv.waitForSelector('.dom.ja'); await shot(tv, '13-tv-ord'); await tv.click('[data-a=slut]'); await shot(tv, '14-tv-slut');
  const d = await page(1280, 720, '/tv?demo&hurtig'); await d.click('[data-a=go]'); await d.waitForSelector('text=vinder med', { timeout: 20000 }); await shot(d, '15-demo');
} catch (e) { problems.push('AFBRUDT ' + e.message); }
console.log(problems.length ? problems : 'Alt gik godt'); await b.close(); srv.kill(); process.exit(problems.length ? 1 : 0);
