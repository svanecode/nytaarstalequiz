// Tager billeder fra den delte fane uden for siden, så lyden ikke hakker, og så det også kører, når studiets fane er skjult.
import { maske, ens } from './maske.js';
const BRED = 1600, FRA = .58, TIL = .94; // Her står underteksten, både i fuld skærm og på DRTV's side.
let nu = null, nr = 0, optaget = false, sidst = 0, laerred, c;
setInterval(() => postMessage({ tik: true }), 250);
onmessage = ({ data }) => { if (data.billeder) laes(data.billeder.getReader()).catch(e => postMessage({ fejl: e.message })); else { optaget = false; if (nu?.nr === data.nr && data.faerdig) nu.faerdig = true; } };
async function laes(r) {
  for (;;) {
    const { value: f, done } = await r.read(); if (done) return;
    const t = performance.now(); if (t - sidst < 190) { f.close(); continue; } sidst = t;
    const h = Math.round(BRED * f.displayHeight / f.displayWidth), y0 = Math.round(h * FRA), hh = Math.round(h * (TIL - FRA));
    if (!laerred || laerred.height !== hh) { laerred = new OffscreenCanvas(BRED, hh); c = laerred.getContext('2d', { willReadFrequently: true }); }
    c.drawImage(f, 0, -y0, BRED, h); f.close();
    const m = maske(c.getImageData(0, 0, BRED, hh).data, BRED, hh);
    if (!m) { if (nu) { nu = null; postMessage({ tom: true }); } continue; }
    if (!nu || !ens(nu.m, m)) nu = { nr: ++nr, m, set: Date.now(), faerdig: false }; // Kun ny tekst læses.
    if (nu.faerdig || optaget) continue;
    optaget = true; const [a, b, x, y] = m.kasse, ud = new ImageData(x - a, y - b);
    for (let j = 0, i = 0; j < ud.height; j++) for (let k = 0; k < ud.width; k++, i += 4) { ud.data[i] = ud.data[i + 1] = ud.data[i + 2] = m.ud[(b + j) * BRED + a + k]; ud.data[i + 3] = 255; }
    const l = new OffscreenCanvas(ud.width, ud.height); l.getContext('2d').putImageData(ud, 0, 0);
    postMessage({ nr: nu.nr, set: nu.set, billede: await l.convertToBlob() });
  }
}
