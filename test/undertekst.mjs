// Studiet læser undertekster i en efterlignet fane. Brug: DATABASE_URL=… node test/undertekst.mjs [mappe-til-billeder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2] ?? path.join(os.tmpdir(), 'nytaarstalequiz-tekst'), fejl = []; fs.mkdirSync(out, { recursive: true });
const L = path.join(out, 'lukket'), klokken = foer => { fs.writeFileSync(L, 'oplaes'); const t = (Date.now() - 300000 + foer) / 1000; fs.utimesSync(L, t, t); };
const noegle = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end('{"token":"engang"}'); }).listen(3151); klokken(3600000);
const srv = spawn('node', ['server/local.js'], { env: { ...process.env, PORT: '3150', HOST_PIN: 'en-lang-studiekode', LOCK_FILE: L, ELEVENLABS_API_KEY: 'k', STT_HTTP: 'http://127.0.0.1:3151', STT_WS: 'ws://127.0.0.1:3152', OPENAI_API_KEY: '' }, stdio: 'inherit' }); await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch(), status = async () => (await (await fetch('http://127.0.0.1:3150/api/status?t=' + Date.now())).json()).live.map(x => x.id).sort().join();
try {
  const c = await b.newContext({ viewport: { width: 1000, height: 900 } }), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => fejl.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(() => {
    window.linjer = []; const c = document.createElement('canvas'); c.width = 1512; c.height = 799; const g = c.getContext('2d'); let n = 0;
    setInterval(() => {
      n++; g.fillStyle = '#fff'; g.fillRect(0, 0, 1512, 799); for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(${i * 9 + n},40%,${45 + i % 5 * 10}%)`; g.fillRect((i * 97 + n * 2) % 1000, i * 17, 88, 60); }
      g.fillStyle = '#fff'; g.fillRect(1088, 0, 424, 799); g.fillStyle = '#111'; g.font = '16px sans-serif'; g.fillText('Kongen taler om Grønland og Ukraine', 1105, 520); g.font = '29px sans-serif'; g.textAlign = 'center';
      window.linjer.forEach((l, i) => { const w = g.measureText(l).width; g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(544 - w / 2 - 8, 530 + i * 42, w + 16, 41); g.fillStyle = '#fff'; g.fillText(l, 544, 560 + i * 42); }); g.textAlign = 'left';
    }, 50);
    navigator.mediaDevices.getDisplayMedia = async () => { const st = c.captureStream(15), ctx = new AudioContext(), o = ctx.createOscillator(), d = ctx.createMediaStreamDestination(); o.connect(d); o.start(); st.addTrack(d.stream.getAudioTracks()[0]); return st; };
  });
  let lyd; await p.routeWebSocket(/speech-to-text\/realtime/, ws => { const send = (t, text) => ws.send(JSON.stringify({ message_type: t, text })), puls = setInterval(() => send('partial_transcript', ''), 5000); lyd = t => send('committed_transcript', t); ws.onClose(() => clearInterval(puls)); setTimeout(() => send('session_started'), 50); });
  const siger = (...l) => p.evaluate(x => { window.linjer = x; }, l), har = async re => re.test(await p.textContent('#sagt')), lig = async (ord, hvor) => { await p.waitForSelector('text=Alt er sendt.'); const s = await status(); if (s !== ord) fejl.push(`${hvor}: gæsterne fik ${s}, ikke ${ord}`); };
  await p.goto('http://127.0.0.1:3150/studie'); await p.fill('[name=pin]', 'en-lang-studiekode'); await p.click('.knap'); await p.click('[data-a=fane]'); await p.waitForSelector('text=Lytter.'); await p.waitForSelector('text=Ingen undertekster fundet endnu');
  // Generalprøven: teksten styrer, og »Gud bevare Danmark« i teksten stopper.
  await siger('Værten hilser fra Bornholm'); await p.waitForSelector('text=Både underteksterne og lyden'); await p.waitForTimeout(800); await siger(); await p.waitForTimeout(500); await p.click('[data-a=luft]'); await siger('Der er mange isbjørne', 'nord for Nuuk'); await p.waitForSelector('#sagt >> text=Isbjørn'); await p.waitForSelector('#sagt >> text=Nuuk'); if (await har(/Bornholm/)) fejl.push('værtens tekst talte med'); if (await har(/Grønland|Ukraine/)) fejl.push('sidens egen tekst talte med');
  await siger('Gud bevare Danmark'); await p.waitForSelector('#fase:text-is("Kongen er færdig")');
  // Lyden er bagefter og får sin sidste sætning med. Værtens ord tæller hverken i teksten eller lyden.
  await siger('Nu tilbage til studiet i Aarhus'); lyd('Vi taler om Grønland. Gud bevare Danmark. Nu til Tasmanien.'); await p.waitForSelector('#sagt >> text=Grønland'); lyd('Og til Bornholm.'); await p.waitForSelector('#laest >> text=Aarhus'); await p.waitForTimeout(2500); if (await har(/Aarhus|Tasmanien|Bornholm/)) fejl.push('værtens ord efter talen talte med'); if (!await har(/Isbjørn/) || !await har(/Nuuk/)) fejl.push('slutningen fjernede rigtige ord');
  await p.click('[data-a=fortryd]'); await p.waitForSelector('#sagt >> text=Aarhus'); // »Han taler stadig«: så tæller det alligevel med.
  // Det ægte: kl. er lidt over 18. Et ord tæller, når enten teksten eller lyden har det.
  klokken(-2000); await p.evaluate(() => { onbeforeunload = null; }); await p.reload(); await p.click('[data-a=fane]'); await p.waitForSelector('text=Lytter.'); await siger('Nu går vi over til kongen på Bornholm'); lyd('Værten er på Bornholm.'); await p.waitForSelector('text=Både underteksterne og lyden'); await p.waitForTimeout(800); await siger(); await p.waitForTimeout(500); await p.click('[data-a=luft]');
  await siger('Der er krig i Europa'); await p.waitForSelector('#sagt >> text=Europa'); lyd('Der er krig i Europa, og Tasmanien er langt væk.'); await p.waitForSelector('#sagt >> text=Tasmanien'); await lig('europa,krig,tasmanien', 'begge kilder tæller');
  await p.waitForSelector('#kunlydord >> text=Tasmanien'); if (/Krig|Europa/.test(await p.textContent('#kunlydord'))) fejl.push('ord fra teksten står på tjeklisten'); await p.screenshot({ path: out + '/tekst.png' });
  // Værtens rettelser holder, selv om begge kilder siger ordet igen.
  await p.click('#kunlydord >> text=Tasmanien'); await p.click('#sagt >> text=Krig'); await siger('Vi tænker på krig og fred'); await p.waitForSelector('#sagt >> text=Fred'); lyd('Vi tænker på krig og fred i Tasmanien.'); await p.waitForTimeout(800); await lig('europa,fred', 'værtens rettelser');
  // Driller en kilde, kan den vælges fra. Ord, den var alene om, ryger, og de kommer igen, når den vælges til.
  await siger('Kongen taler om Nuuk og fred'); await p.waitForSelector('#sagt >> text=Nuuk'); lyd('Og så kaffemik i dag.'); await p.waitForSelector('#kuntekstord >> text=Nuuk'); await p.waitForSelector('#kunlydord >> text=Kaffemik'); await p.screenshot({ path: out + '/tjek.png', fullPage: true });
  await p.click('#brug [data-a=kuntekst]'); await p.waitForSelector('#sagt >> text=Kaffemik', { state: 'detached' }); await lig('europa,fred,nuuk', 'kun undertekster'); lyd('Der er isbjørne.'); await p.waitForTimeout(800); if (await har(/Isbjørn/)) fejl.push('lyden lagde ord ind, selv om den var valgt fra');
  await p.click('#brug [data-a=kunlyd]'); await p.waitForSelector('#sagt >> text=Nuuk', { state: 'detached' }); await p.waitForSelector('#sagt >> text=Kaffemik'); await lig('europa,fred,isbjoern,kaffemik', 'kun lyd');
  await p.click('#brug [data-a=begge]'); await p.waitForSelector('#sagt >> text=Nuuk'); await lig('europa,fred,isbjoern,kaffemik,nuuk', 'begge igen');
  // Underteksterne forsvinder: lyden fortsætter uden pause, og de kommer igen.
  await siger(); lyd('Vi spiser flæskesteg.'); await p.waitForSelector('#sagt >> text=Flæskesteg', { timeout: 3000 }); await p.waitForSelector('text=Ingen undertekst lige nu.'); await siger('Vi holder af Dannebrog og Danmark'); await p.waitForSelector('text=Både underteksterne og lyden'); await p.waitForSelector('#sagt >> text=Dannebrog');
  // Genindlæst midt i talen: intet tabt og intet nyt.
  await p.waitForSelector('text=Alt er sendt.'); await p.waitForTimeout(500); const inden = await status(); await p.reload(); await p.waitForSelector('#sagt >> text=Dannebrog'); await p.waitForTimeout(2500); if (await status() !== inden) fejl.push(`genindlæsning ændrede ordene: ${inden} blev ${await status()}`);
  // Læseren går i stykker, og lyden kører videre.
  await p.route('**/ocr/**', r => r.abort()); await p.click('[data-a=fane]'); await p.waitForSelector('text=Kan ikke læses'); lyd('Vi rejser til Bornholm.'); await p.waitForSelector('#sagt >> text=Bornholm');
} catch (e) { fejl.push(e.message); }
console.log(fejl.length ? fejl.join('\n') : 'Underteksterne og lyden lægger ord ind sammen'); await b.close(); srv.kill(); noegle.close(); process.exitCode = fejl.length ? 1 : 0;
