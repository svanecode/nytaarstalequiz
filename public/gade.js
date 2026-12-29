// Gaden: himmel, by, huse, røg og fyrværkeri på ét lærred. Kender intet til spillets regler eller forløb.
// Alt måles i scene-enheder: 720 høj ved 16:9. Hver gæst er et hus, og husets ti vinduer er gæstens ti stykker fyrværkeri.
export const FARVE = { stjerne: '#ffd76a', raket: '#ff6a5c', kanon: '#ffffff', kold: '#9fd2ee', groen: '#9fe08a', glo: '#ff9a3d', graa: '#8b8f9a' };
const PAL = Object.values(FARVE), NR = Object.fromEntries(Object.keys(FARVE).map((k, i) => [k, i]));
const FACADE = ['#bb8b40', '#93483a', '#b8b1a0', '#5f7c68', '#637c90', '#b07c62'], TAG = ['#7e3f2f', '#4d525e', '#6d3a2e'];
export const ro = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), klem = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const blød = t => { t = klem(t); return t * t * (3 - 2 * t); }, ud3 = t => 1 - (1 - klem(t)) ** 3;
const bland = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lærred = (w, h, opt) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d', opt)]; };
const frø = s => () => (s = s * 16807 % 2147483647) / 2147483647;

export function gade(canvas) {
  const g = canvas.getContext('2d', { alpha: false }), maal = lærred(1, 1)[1];
  const v = { W: 1280, H: 720, S: 1, kam: 0, lys: 0, moerk: 0, gry: 0, ryst: 0, ur: 0, slag: 0, bund: 612, huse: [], ordene: [], lygte: null, tid: 0, lobby: false, t: 0, flag: new Set(), over: null, tårnX: 1130, navne: 1 };
  let kval = 1, lag = {}, dele = [], op = [], gløder = [], skær = [], røg = [], spillere = [], fx, fg, rk, rg, sidsteBlink = -9, falm = 0, tomFx = true;

  // ---------- Opbygning ----------
  function fit() {
    const w = innerWidth, h = Math.min(innerHeight, w * .9), top = (innerHeight - h) / 2, u = Math.min(h / 720, w / 960), px = Math.min((devicePixelRatio || 1), 1920 / w > 1 ? 1920 / w : 1) * kval;
    v.W = w / u; v.H = h / u; v.S = u * px; v.bund = v.H - 108; v.tårnX = v.W - 150; canvas.width = Math.round(w * px); canvas.height = Math.round(h * px); canvas.style.height = h + 'px'; canvas.style.top = top + 'px'; document.documentElement.style.setProperty('--top', top + 'px');
    document.documentElement.style.setProperty('--u', u + 'px'); document.documentElement.style.setProperty('--bred', Math.round(v.tårnX - 124));
    lager.clear(); const f = Math.min(1, 1280 / v.W) * (kval < 1 ? .75 : 1); [fx, fg] = lærred(v.W * f, v.H * f); fg.setTransform(f, 0, 0, f, 0, 0); fg.lineCap = 'butt'; tomFx = true;
    [rk, rg] = lærred(256, 256 * v.H / v.W); bag(); huse(spillere);
  }
  const flade = (w, h) => { const [c, x] = lærred(w * v.S, h * v.S); x.scale(v.S, v.S); return [c, x]; };
  function himmelLag(farver) {
    const [c, x] = flade(v.W + 40, v.H + 40), gr = x.createLinearGradient(0, 0, 0, v.bund); for (const [s, f] of farver) gr.addColorStop(s, f); x.fillStyle = gr; x.fillRect(0, 0, v.W + 40, v.H + 40);
    return [c, x];
  }
  function bag() {
    const [nat, x] = himmelLag([[0, '#060a1a'], [.45, '#0c1328'], [.72, '#1f2233'], [.9, '#46342b'], [1, '#6b4727']]), r = frø(77);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${.1 + r() * .35})`; const s = .6 + r(); x.fillRect(r() * v.W, r() ** 1.6 * v.H * .55, s, s); }
    const [gry] = himmelLag([[0, '#1c2534'], [.5, '#2f3c4d'], [.68, '#5b6470'], [.85, '#b79a8a'], [1, '#e2b48f']]);
    const by = ['#121625', '#4a505c'].map(f => { // Byen bagved: boligblokke, kirke, skorsten, kran.
      const [c, b] = flade(v.W, 260), q = frø(5); b.fillStyle = f; let X = -10;
      while (X < v.W) { const w = 40 + q() * 70, h = 60 + q() * 62; b.fillRect(X, 260 - h, w, 260); if (q() > .5) { b.beginPath(); b.moveTo(X, 261 - h); b.lineTo(X + w / 2, 261 - h - 18 - q() * 16); b.lineTo(X + w, 261 - h); b.fill(); } X += w - 2; }
      const k = v.W * .2; b.fillRect(k, 84, 30, 176); b.beginPath(); b.moveTo(k - 3, 85); b.lineTo(k + 15, 14); b.lineTo(k + 33, 85); b.fill(); b.fillRect(k + 14, 4, 2, 14); b.fillRect(k + 11, 8, 8, 2);
      b.fillRect(v.W * .56, 58, 12, 200); b.fillRect(v.W * .70, 40, 5, 220); b.fillRect(v.W * .70 - 40, 52, 130, 4); b.fillRect(v.W * .70 + 74, 52, 2, 30);
      if (f === '#121625') { b.fillStyle = '#a77b3f'; for (let i = 0; i < 90; i++) if (q() > .4) b.fillRect(q() * v.W, 176 + q() * 70, 3, 4); } return c;
    });
    lag.nat = nat; lag.gry = gry; lag.by = by;
    lag.skær = {}; for (const k of Object.keys(FARVE)) { const [c, s] = lærred(128, 128), q = s.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, FARVE[k] + '70'); q.addColorStop(.35, FARVE[k] + '26'); q.addColorStop(1, FARVE[k] + '00'); s.fillStyle = q; s.fillRect(0, 0, 128, 128); lag.skær[k] = c; }
    const [p, s] = lærred(96, 96), q = frø(9); for (let i = 0; i < 26; i++) { const a = q() * TAU, d = q() * 24, X = 48 + Math.cos(a) * d, Y = 48 + Math.sin(a) * d * .7, R = 9 + q() * 15, z = s.createRadialGradient(X, Y, 0, X, Y, R); z.addColorStop(0, 'rgba(205,200,196,.2)'); z.addColorStop(1, 'rgba(205,200,196,0)'); s.fillStyle = z; s.fillRect(0, 0, 96, 96); } lag.røg = p;
  }
  // Ét hus: mål først, maling bagefter, så natten og lynet kan tegnes af samme mål.
  function hus(x, w, i, gæst) {
    const q = frø(i * 131 + 17), smal = w < 74, kol = smal ? 2 : 5, ræk = smal ? 5 : 2, ch = smal ? 22 : 37, kr = 32 + ræk * ch + (q() * 32 | 0), tagH = [Math.min(56, w * .5), Math.min(50, w * .46), 34, 40][i % 4], ww = Math.min(17, (w - 12) / kol * .62), wh = smal ? 14 : 25, top = v.bund - kr;
    const ruder = Array.from({ length: 10 }, (_, n) => { const c = smal ? n % 2 : n % 5, a = smal ? n / 2 | 0 : n / 5 | 0; return [x + 6 + (w - 12) * (c + .5) / kol - ww / 2, v.bund - 32 - a * ch - wh - 3]; });
    return { x, w, i, gæst, top, kr, tagH, spids: top - tagH, stil: i % 4, facade: FACADE[(i * 5 + (i / 6 | 0)) % 6], tag: TAG[i % 3], ruder, ww, wh, smal, dør: x + w * (.3 + q() * .4), lyst: [], hop: 0, slukket: false, vokset: 1 };
  }
  function mal(b, h, lys) { // lys: 0 nat, 1 oplyst, 2 slukket
    const m = f => bland(f, '#0c1122', [h.gæst ? .56 : .8, .1, .84][lys]), { x, w, top, tagH } = h, X = x + .5, ww = w - 1;
    b.fillStyle = m(h.facade); b.fillRect(X, top, ww, h.kr);
    b.fillStyle = h.stil < 2 ? m(h.facade) : m(h.tag); b.beginPath(); b.moveTo(X, top + .5);
    if (h.stil === 0) b.lineTo(X + ww / 2, top - tagH); // spidsgavl
    else if (h.stil === 1) { const n = 4, sx = ww / 2 / (n + .7), sy = tagH / n; for (let k = 0; k < n; k++) { b.lineTo(X + k * sx, top - (k + 1) * sy); b.lineTo(X + (k + 1) * sx, top - (k + 1) * sy); } for (let k = n; k--;) { b.lineTo(X + ww - (k + 1) * sx, top - (k + 1) * sy); b.lineTo(X + ww - k * sx, top - (k + 1) * sy); } } // kamtakket gavl
    else if (h.stil === 2) { b.lineTo(X + 4, top - tagH); b.lineTo(X + ww - 4, top - tagH); }
    else { b.lineTo(X + 5, top - tagH * .7); b.lineTo(X + 14, top - tagH); b.lineTo(X + ww - 14, top - tagH); b.lineTo(X + ww - 5, top - tagH * .7); }
    b.lineTo(X + ww, top + .5); b.fill();
    if (h.stil === 0) { b.strokeStyle = m(h.tag); b.lineWidth = 4; b.beginPath(); b.moveTo(X - 1, top + 2); b.lineTo(X + ww / 2, top - tagH); b.lineTo(X + ww + 1, top + 2); b.stroke(); }
    if (h.stil > 1) { b.fillStyle = m('#6b4034'); b.fillRect(X + ww * .16, top - tagH - 13, Math.min(11, w * .14), 16); if (!h.smal) for (const k of [.32, .68]) { const kx = X + ww * k; b.fillStyle = m(h.facade); b.fillRect(kx - 9, top - 25, 18, 21); b.fillStyle = m('#20242e'); b.fillRect(kx - 5, top - 20, 10, 12); b.fillStyle = m(h.tag); b.beginPath(); b.moveTo(kx - 12, top - 24); b.lineTo(kx, top - 33); b.lineTo(kx + 12, top - 24); b.fill(); } }
    if (h.i % 5 === 3 && !h.smal) { b.strokeStyle = m('#3a2a20'); b.lineWidth = 3; b.beginPath(); for (let k = 0; k <= 5; k++) { b.moveTo(X + 1.5 + (ww - 3) * k / 5, top); b.lineTo(X + 1.5 + (ww - 3) * k / 5, v.bund - 30); } for (const y of [top + 2, top + 40, v.bund - 31]) { b.moveTo(X, y); b.lineTo(X + ww, y); } b.stroke(); } // bindingsværk
    else { b.fillStyle = m(bland(h.facade, '#ffffff', .25)); b.fillRect(X, top - 1, ww, 2.5); }
    b.fillStyle = m(bland(h.facade, '#000000', .35)); b.fillRect(X, v.bund - 7, ww, 7); b.fillStyle = m('#1d2f2c'); const dw = Math.min(14, w * .3); b.fillRect(h.dør - dw / 2, v.bund - 27, dw, 27);
    b.fillStyle = m('#e6dfd0'); for (const [a, c] of h.ruder) b.fillRect(a - 1.6, c - 1.6, h.ww + 3.2, h.wh + 3.2); b.fillStyle = m('#10131c'); for (const [a, c] of h.ruder) b.fillRect(a, c, h.ww, h.wh);
    b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(X + ww - 1.5, top, 2, h.kr);
  }
  function tårn(b, lys) {
    const m = f => bland(f, '#0c1122', [.52, .08, .52][lys]), x = v.tårnX, y = v.bund; b.fillStyle = m('#8d4a38'); b.fillRect(x - 40, y - 372, 80, 372); b.fillStyle = m('#a2614a'); for (const k of [-34, -12, 10, 28]) b.fillRect(x + k, y - 240, 4, 210);
    b.fillStyle = m('#c9b48c'); b.fillRect(x - 46, y - 240, 92, 6); b.fillRect(x - 48, y - 378, 96, 9); for (let k = 0; k < 5; k++) b.fillRect(x - 47 + k * 21, y - 388, 10, 12);
    b.fillStyle = m('#5f8f7c'); b.beginPath(); b.moveTo(x - 36, y - 378); b.lineTo(x - 26, y - 424); b.lineTo(x - 7, y - 446); b.lineTo(x, y - 520); b.lineTo(x + 7, y - 446); b.lineTo(x + 26, y - 424); b.lineTo(x + 36, y - 378); b.fill(); b.fillStyle = m('#d8b765'); b.beginPath(); b.arc(x, y - 520, 4, 0, TAU); b.fill();
    b.fillStyle = m('#c9b48c'); b.beginPath(); b.arc(x, y - 304, 47, 0, TAU); b.fill();
  }
  function huse(nye) {
    const gl = new Map(v.huse.map(h => [h.gæst?.id, h])); spillere = nye; const n = nye.length, kant = 46, plads = v.W - kant * 2, w = Math.min(150, plads / Math.max(1, n)), ud = []; v.navne = w >= 62;
    let x = (v.W - n * w) / 2; for (let k = 1; k * 104 < x + 104; k++) { ud.push(hus(x - k * 104, 104, 40 + k, null)); ud.push(hus(x + n * w + (k - 1) * 104, 104, 60 + k, null)); }
    nye.forEach((p, i) => { const h = hus(x + i * w, w, i, p), g0 = gl.get(p.id); if (g0) Object.assign(h, { lyst: g0.lyst, slukket: g0.slukket, vokset: g0.vokset, over: g0.over, hop: g0.hop, hopFarve: g0.hopFarve }); ud.push(h); });
    v.huse = ud; lag.huse = [0, 1, 2].map(lys => { const [c, b] = flade(v.W, 540); b.translate(0, 540 - v.bund); tårn(b, lys); for (const h of ud) mal(b, h, lys); slid(b, lys); return c; });
    for (const h of ud) h.navn = h.gæst && v.navne ? linjer(h.gæst.name, h.w - 6, h.w > 100 ? 27 : 21) : null;
  }
  function slid(b, lys) { // Murskifter, sod og gadelygternes varme lys, kun oven på det, der allerede er malet.
    const q = frø(3), B = v.bund; b.globalCompositeOperation = 'source-atop'; b.fillStyle = 'rgba(0,0,0,.13)'; for (let y = B - 520; y < B; y += 4.5) for (let x = -4 - q() * 30; x < v.W; x += 26 + q() * 30) b.fillRect(x, y, 14 + q() * 22, .9);
    for (let i = 0; i < 900; i++) { b.fillStyle = q() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,240,220,.07)'; b.fillRect(q() * v.W, B - q() * 420, 1 + q() * 7, 1 + q() * 2.5); }
    const gr = b.createLinearGradient(0, B - 230, 0, B); gr.addColorStop(0, 'rgba(8,11,26,.42)'); gr.addColorStop(1, 'rgba(8,11,26,0)'); b.fillStyle = gr; b.fillRect(-20, B - 540, v.W + 40, 540);
    if (lys !== 1) { b.globalCompositeOperation = 'source-atop'; for (let x = 70; x < v.W; x += 190) { const z = b.createRadialGradient(x, B - 14, 4, x, B - 14, 120); z.addColorStop(0, lys ? 'rgba(255,170,80,.22)' : 'rgba(255,170,80,.5)'); z.addColorStop(1, 'rgba(255,150,60,0)'); b.fillStyle = z; b.fillRect(x - 120, B - 134, 240, 134); } } b.globalCompositeOperation = 'source-over';
  }
  const fnt = (s, f = 'Smal', vægt = 850) => `${vægt} ${s}px ${f}, "Arial Narrow", sans-serif`;
  function bredde(t, s, f, vægt) { maal.font = fnt(100, f, vægt); return maal.measureText(t).width * s / 100; }
  function kort(t, max, s) { if (bredde(t, s) <= max) return t; while (t.length > 1 && bredde(t + '…', s) > max) t = t.slice(0, -1); return t.trimEnd() + '…'; }
  function linjer(t, max, s) { if (bredde(t, s) <= max) return { s, l: [t] }; const o = t.split(/\s+/), l = ['']; for (const x of o) { const f = (l.at(-1) + ' ' + x).trim(); if (l.at(-1) && l.length < 2 && bredde(f, s) > max) l.push(x); else l[l.length - 1] = f; } if (s > 17 && l.some(x => bredde(x, s) > max)) return linjer(t, max, s - 1); return { s, l: l.map(x => kort(x, max, s)) }; }

  // ---------- Fyrværkeri ----------
  const loft = () => ro.matches ? 0 : kval < 1 ? 900 : 1700;
  const del = (x, y, vx, vy, liv, f, b = 2, tyng = 95) => { if (dele.length < loft()) dele.push({ x, y, vx, vy, t: 0, liv, f, b, tyng }); };
  function blink(styrke, x, y, farve) { // Højst tre glimt i sekundet, og aldrig et helt hvidt billede.
    if (skær.length > 2) skær.shift(); if (!ro.matches) skær.push({ x, y, farve, a: Math.min(1, styrke + .2) }); if (v.t - sidsteBlink < .34) return; sidsteBlink = v.t; v.lys = Math.max(v.lys, ro.matches ? styrke * .4 : styrke);
  }
  function brist(x, y, n, fart, farver, liv = 1.5, b = 2) { // En kugle set fra gaden, ikke en tilfældig sky.
    const f = farver.map(k => NR[k]); for (let i = 0; i < n; i++) { const z = Math.random() * 2 - 1, a = Math.random() * TAU, q = Math.sqrt(1 - z * z) * fart * rnd(.88, 1.06); del(x, y, Math.cos(a) * q, Math.sin(a) * q * .96 - 12, liv * rnd(.65, 1.1), f[i % f.length], b); }
    if (røg.length < 22) røg.push({ x, y, r: 70 + fart * .3, t: 0, liv: 26, a: .55 }); else Object.assign(røg[Math.random() * 12 | 0], { x, y, r: 90, t: 0 });
  }
  const gnist = (x, y) => { const a = Math.random() * TAU, k = rnd(40, 190); del(x, y, Math.cos(a) * k, Math.sin(a) * k, rnd(.12, .45), Math.random() < .5 ? NR.stjerne : NR.glo, 1.6, 160); };
  const raket = (x, y, tx, ty, sek, farve, slut) => op.push({ x, y, tx, ty, sek, farve: NR[farve], slut, t: 0, b: rnd(-26, 26) });
  const glød = (x, y, tx, ty, sek, farve, slut) => gløder.push({ x, y, tx, ty, sek, farve, slut, t: 0 });
  /** Ordet er selve fyrværkeriet. måde: skriv (stjernekaster), brist (raket) eller smæld (kanonslag). */
  function ord(tekst, { type = 'raket', måde = 'brist', x, y, maks = 150, plads = v.tårnX - 126, hold = 2.6, farve = FARVE[type] }) {
    const s = Math.min(maks, maks * plads / bredde(tekst, maks, 'Smal', 900)), w = bredde(tekst, s, 'Smal', 900), h = s * 1.3, k = v.S, P = 26, [c, b] = lærred((w + P * 2) * k, h * k); b.scale(k, k); b.font = fnt(s, 'Smal', 900); b.textBaseline = 'middle';
    b.save(); b.shadowColor = 'rgba(4,7,18,.9)'; b.shadowBlur = s * .2 * k; b.fillStyle = '#04070f'; b.fillText(tekst, P, h / 2); b.restore(); const [ic, ib] = lærred(c.width, c.height); ib.scale(k, k); ib.font = b.font; ib.textBaseline = 'middle'; ib.fillStyle = bland(farve, '#000000', type === 'kanon' ? .03 : .06); ib.fillText(tekst, P, h / 2);
    ib.globalCompositeOperation = 'source-atop'; ib.fillStyle = bland(farve, '#ffffff', .75); const n = Math.min(1500, w * s * .028); for (let i = 0; i < n; i++) { const r = rnd(.5, 1.5) * s / 110; ib.fillRect(rnd(0, w + P * 2), rnd(0, h), r * rnd(1, 3), r); } b.drawImage(ic, 0, 0, w + P * 2, h);
    const [pc, pb] = lærred((w + P * 2) / 3, h / 3, { willReadFrequently: true }); pb.scale(1 / 3, 1 / 3); pb.font = b.font; pb.textBaseline = 'middle'; pb.fillText(tekst, P, h / 2); const d = pb.getImageData(0, 0, pc.width, pc.height).data, alle = []; for (let i = 3; i < d.length; i += 4) if (d[i] > 120) { const j = (i - 3) / 4; alle.push([(j % pc.width) * 3 + 1.5, (j / pc.width | 0) * 3 + 1.5]); }
    const pkt = Array.from({ length: Math.min(alle.length, kval < 1 ? 300 : 560) }, () => { const p = alle[Math.random() * alle.length | 0]; return [p[0] - (w / 2 + P), p[1] - h / 2, rnd(.8, 1.12)]; });
    const o = { tekst, type, måde, x, y, s, w, h, P, c, pkt, t: -1, hold, farve: NR[type], tændt: false, slipt: false, op: 1 }; v.ordene.push(o); return o;
  }
  const tænd = o => { o.t = 0; o.tændt = true; if (o.måde === 'brist') { brist(o.x, o.y, 150, 640, [o.type, 'glo', o.type], 1.9); blink(.55, o.x, o.y, o.type); } };
  const slip = o => { if (o.slipt || !o.tændt) return; o.slipt = true; o.tSlip = 0; const n = Math.min(o.pkt.length, 170); for (let i = 0; i < n; i++) { const p = o.pkt[i]; del(o.x + p[0], o.y + p[1], rnd(-16, 16), rnd(-20, 30), rnd(.7, 1.7), Math.random() < .4 ? NR.glo : o.farve, 1.8, 130); } };
  const streg = Array.from({ length: PAL.length * 4 }, () => []);
  const læg = (f, a, b, x1, y1, x2, y2) => streg[f * 4 + (a > .75 ? 3 : a > .5 ? 2 : a > .25 ? 1 : 0)].push(x1, y1, x2, y2, b);

  function skridt(d) {
    v.t += d; v.lys *= Math.exp(-d * 4.2); v.ryst *= Math.exp(-d * 5); v.slag *= Math.exp(-d * 2.4); for (const s of skær) s.a *= Math.exp(-d * 3.4); skær = skær.filter(s => s.a > .03);
    const dr = Math.exp(-d * 1.9); let j = 0;
    for (const p of dele) { p.t += d; if (p.t >= p.liv) continue; const x = p.x, y = p.y; p.vx *= dr; p.vy = p.vy * dr + p.tyng * d; p.x += p.vx * d; p.y += p.vy * d; const a = 1 - p.t / p.liv; if (a > .4 || Math.random() > .35) læg(p.f, a, p.b, x, y, p.x, p.y); dele[j++] = p; } dele.length = j;
    op = op.filter(r => { const f = q => { const e = 1 - (1 - q) ** 1.7; return [r.x + (r.tx - r.x) * e + Math.sin(q * Math.PI) * r.b, r.y + (r.ty - r.y) * e]; }, a = f(klem(r.t / r.sek)); r.t += d; const b = f(klem(r.t / r.sek)); læg(r.farve, 1, 3.4, ...a, ...b); if (!ro.matches) for (let i = 0; i < 2; i++) del(b[0], b[1], rnd(-22, 22), rnd(20, 90), rnd(.2, .55), NR.glo, 1.4); if (r.t < r.sek) return true; r.slut?.(b[0], b[1]); return false; });
    gløder = gløder.filter(q => { q.t += d; if (q.t < q.sek) return true; q.slut?.(); return false; });
    for (const o of v.ordene) if (o.tændt) {
      const f = o.t; o.t += d; if (o.slipt) o.tSlip += d;
      if (!ro.matches && !o.slipt) {
        if (o.måde === 'skriv' && o.t < 1.05) { // Stjernekasterens spids føres gennem bogstaverne, som når børn skriver i luften.
          const q = blød(o.t / 1), X = o.x - o.w / 2 + o.w * q, Y = o.y + Math.sin(o.t * 34) * o.s * .3; o.spids = [X, Y]; for (let i = 0; i < 15; i++) { const a = Math.random() * TAU, k = rnd(60, 380); del(X, Y, Math.cos(a) * k, Math.sin(a) * k, rnd(.14, .6), Math.random() < .5 ? NR.stjerne : NR.kanon, 1.5, 160); }
        } else if (o.måde !== 'skriv' && o.t < .62) { const e = k => 1 - (1 - klem(k / .58)) ** 3; for (const p of o.pkt) { const a = e(f) * p[2], b = e(o.t) * p[2], m = o.t > .4 ? (o.t - .4) / .2 : 0, z = b + (1 - b) * klem(m); læg(o.farve, 1, 2.1, o.x + p[0] * a, o.y + p[1] * a, o.x + p[0] * z, o.y + p[1] * z); } }
        else for (let i = 0; i < 5; i++) { const p = o.pkt[Math.random() * o.pkt.length | 0]; if (p && Math.random() < .6) { const a = Math.random() * TAU, k = rnd(20, o.måde === 'skriv' ? 170 : 60); del(o.x + p[0], o.y + p[1], Math.cos(a) * k, Math.sin(a) * k, rnd(.2, .8), Math.random() < .3 ? NR.glo : NR[o.type], 1.4, 110); } }
      }
      if (o.t > o.hold) slip(o);
    }
    v.ordene = v.ordene.filter(o => !(o.slipt && o.tSlip > .5));
    for (const s of røg) { s.t += d; s.x += d * 9; s.y += d * 3; s.r += d * 13; } røg = røg.filter(s => s.t < s.liv);
    for (const h of v.huse) { h.hop *= Math.exp(-d * 5); if (h.vokset < 1) h.vokset = Math.min(1, h.vokset + d * 1.7); }
    // Spor: fx-lærredet falmer i stedet for at blive ryddet, så gnisterne trækker hale.
    const nogen = streg.some(s => s.length); falm += d; if ((nogen || !tomFx) && falm > .045) { fg.globalCompositeOperation = 'destination-out'; fg.fillStyle = `rgba(0,0,0,${1 - Math.exp(-falm * 6)})`; fg.fillRect(0, 0, v.W, v.H); falm = 0; } fg.globalCompositeOperation = 'lighter'; // I få, store hak. Små hak runder af og efterlader spøgelser.
    streg.forEach((s, i) => { if (!s.length) return; fg.strokeStyle = PAL[i >> 2]; fg.globalAlpha = [.2, .45, .72, 1][i & 3]; fg.lineWidth = 1.9; fg.beginPath(); let tyk = 0; for (let k = 0; k < s.length; k += 5) { if (s[k + 4] > 2.05) { tyk++; continue; } fg.moveTo(s[k], s[k + 1]); fg.lineTo(s[k + 2] + .01, s[k + 3]); } fg.stroke(); if (tyk) { fg.lineWidth = 3; fg.beginPath(); for (let k = 0; k < s.length; k += 5) if (s[k + 4] > 2.05) { fg.moveTo(s[k], s[k + 1]); fg.lineTo(s[k + 2] + .01, s[k + 3]); } fg.stroke(); } s.length = 0; }); fg.globalAlpha = 1;
    if (nogen) { v.stilleFx = 0; tomFx = false; } else if ((v.stilleFx = (v.stilleFx ?? 0) + d) > 1 && !tomFx) { fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, v.W, v.H); tomFx = true; }
  }

  // ---------- Tegning ----------
  // Tekst males én gang med blød skygge og genbruges. Det er både pænere end en hård kant og billigere end at male den i hvert billede.
  const lager = new Map();
  function tekst(t, x, y, s, { farve = '#fff', midt = true, font = 'Smal', vægt = 850, op = 1, skygge = true, max, skala = 1 } = {}) {
    if (op <= .01 || !t) return; if (max) s = Math.min(s, s * max / bredde(t, s, font, vægt)); s = Math.round(s * 2) / 2; const n = [t, s, farve, font, vægt, skygge].join('|'); let b = lager.get(n);
    if (!b) { if (lager.size > 260) lager.clear(); const P = skygge ? s * .42 : 3, w = bredde(t, s, font, vægt), [c, k] = flade(w + P * 2, s * 1.3 + P * 2); k.font = fnt(s, font, vægt); k.fillStyle = farve; if (skygge) { k.shadowColor = 'rgba(4,7,18,.95)'; k.shadowBlur = s * .26 * v.S; k.fillText(t, P, P + s); } k.fillText(t, P, P + s); b = { c, P, w, s, W: w + P * 2, H: s * 1.3 + P * 2 }; lager.set(n, b); }
    g.globalAlpha = klem(op); g.drawImage(b.c, x - ((midt ? b.w / 2 : 0) + b.P) * skala, y - (b.s + b.P) * skala, b.W * skala, b.H * skala); g.globalAlpha = 1;
  }
  function flag(x, y, k) { // Dannebrog 28:34, hejst hos den, der fører.
    g.fillStyle = '#e8e2d4'; g.fillRect(x - 1, y - 48 * k, 2 * k, 48 * k); const n = 9, w = 34 * k, h = 28 * k;
    for (let i = 0; i < n; i++) { const dy = ro.matches ? 0 : Math.sin(v.t * 6 - i * .75) * i * .32 * k, X = x + k + w * i / n, W = w / n + .4, m = (i + .5) / n * 34; g.fillStyle = '#c8102e'; g.fillRect(X, y - 48 * k + dy, W, h); g.fillStyle = '#fff'; g.fillRect(X, y - 48 * k + dy + 12 * k, W, 4 * k); if (m > 12 && m < 16) g.fillRect(X, y - 48 * k + dy, W, h); }
  }
  function urskive() {
    const x = v.tårnX, y = v.bund - 304, m = v.ur, R = 41 + v.slag * 3; g.fillStyle = bland('#d9cda9', '#fff6d6', klem(v.slag + .15)); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.strokeStyle = '#14182a'; g.lineCap = 'butt'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 3 ? 34 : 30; g.moveTo(x + Math.sin(a) * r, y - Math.cos(a) * r); g.lineTo(x + Math.sin(a) * 38, y - Math.cos(a) * 38); } g.stroke();
    const vis = (a, l, b) => { g.lineWidth = b; g.beginPath(); g.moveTo(x - Math.sin(a) * 7, y + Math.cos(a) * 7); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }; vis(m / 720 * TAU, 22, 6); vis(m / 60 * TAU, 34, 3.6);
  }
  function tegn(ov) {
    const { W, H, S } = v, rx = ro.matches ? 0 : Math.sin(v.t * 71) * v.ryst, ry = ro.matches ? 0 : Math.cos(v.t * 57) * v.ryst, K = v.kam; g.setTransform(S, 0, 0, S, rx * S, ry * S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (v.gry < 1) g.drawImage(lag.nat, -20, -20 - K * .25, W + 40, H + 40); else g.drawImage(lag.gry, -20, -20, W + 40, H + 40); if (v.gry > 0 && v.gry < 1) { g.globalAlpha = v.gry; g.drawImage(lag.gry, -20, -20, W + 40, H + 40); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'lighter'; for (const s of skær) { const r = 420; g.globalAlpha = s.a; g.drawImage(lag.skær[s.farve], s.x - r, s.y - r, r * 2, r * 2); } if (!tomFx) { g.globalAlpha = 1; g.drawImage(fx, 0, 0, W, H); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const by = v.bund - 300 - K * .7; g.drawImage(lag.by[0], 0, by + 40, W, 260); if (v.gry) { g.globalAlpha = v.gry; g.drawImage(lag.by[1], 0, by + 40, W, 260); g.globalAlpha = 1; }
    { const x = W * .4, y = by + 105; g.strokeStyle = v.gry > .5 ? '#c9c6c4' : '#2a3044'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 180); for (let i = 0; i < 3; i++) { const a = (ro.matches ? .4 : v.t * .7) + i * TAU / 3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); } g.stroke(); if (v.gry < .5) { g.fillStyle = '#d0453a'; g.fillRect(x - 1.5, y - 4, 3, 3); } }
    if (røg.length) { const q = 256 / W; rg.setTransform(1, 0, 0, 1, 0, 0); rg.clearRect(0, 0, rk.width, rk.height); rg.setTransform(q, 0, 0, q, 0, 0); for (const s of røg) { rg.globalAlpha = s.a * Math.min(1, s.t * 1.5) * (1 - s.t / s.liv); rg.drawImage(lag.røg, s.x - s.r * 1.3, s.y - s.r, s.r * 2.6, s.r * 2); } g.globalAlpha = klem(.34 + v.lys * .5); g.drawImage(rk, 0, -K, W, H); g.globalAlpha = 1; }
    for (const o of v.ordene) if (o.tændt) tegnOrd(o);
    g.save(); g.translate(0, -K); gadeplan(); g.restore();
    for (const q of gløder) { g.fillStyle = q.farve; for (let i = 0; i < 5; i++) { const e2 = blød(q.t / q.sek - i * .035); g.globalAlpha = 1 - i * .19; g.beginPath(); g.arc(q.x + (q.tx - q.x) * e2, q.y + (q.ty - q.y) * e2 * e2, 4.6 - i * .7, 0, TAU); g.fill(); } } g.globalAlpha = 1;
    if (v.moerk > .01) { g.fillStyle = `rgba(3,5,12,${v.moerk})`; g.beginPath(); g.rect(-20, -20, W + 40, H + 40); if (v.lygte) { g.ellipse(v.lygte.x, v.lygte.y, v.lygte.r * 1.16, v.lygte.r * 1.16, 0, 0, TAU, true); } g.fill(); if (v.lygte) { g.fillStyle = `rgba(3,5,12,${v.moerk * .45})`; g.beginPath(); g.arc(v.lygte.x, v.lygte.y, v.lygte.r * 1.16, 0, TAU); g.arc(v.lygte.x, v.lygte.y, v.lygte.r, 0, TAU, true); g.fill(); g.fillStyle = 'rgba(255,240,205,.13)'; g.beginPath(); g.arc(v.lygte.x, v.lygte.y, v.lygte.r, 0, TAU); g.fill(); } }
    ov?.({ g, tekst, bredde, kort });
  }
  function tegnOrd(o) {
    const L = o.w + o.P * 2, X = o.x - L / 2, Y = o.y - o.h / 2; let a = 1, k = 1; if (o.slipt) a = 1 - o.tSlip / .45; if (a <= 0) return;
    if (o.måde === 'skriv' && !ro.matches) { const q = blød(o.t / 1); if (q < 1) { const p = klem((o.P + o.w * q) / L); g.globalAlpha = a; g.drawImage(o.c, 0, 0, o.c.width * p, o.c.height, X, Y, L * p, o.h); if (o.spids) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .9; g.drawImage(lag.skær.stjerne, o.spids[0] - 60, o.spids[1] - 60, 120, 120); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1; return; } }
    else if (o.måde === 'smæld') { const q = klem(o.t / .16); k = ro.matches ? 1 : 1.5 - .5 * ud3(q); a *= klem(o.t / .05); }
    else a *= ro.matches ? klem(o.t / .4) : blød((o.t - .34) / .26);
    g.globalAlpha = a; g.drawImage(o.c, o.x - L / 2 * k, o.y - o.h / 2 * k, L * k, o.h * k); g.globalAlpha = 1;
  }
  function gadeplan() {
    const { W, bund: B } = v; urBag(); const lys = klem(v.lys * .85 + v.gry * .62);
    // Våd asfalt med spejling. Det regner som regel nytårsaften.
    const gr = v.asfalt?.b === B && v.asfalt.g ? v.asfalt.g : (v.asfalt = { b: B, g: g.createLinearGradient(0, B, 0, B + 330) }).g; if (!v.asfalt.klar) { gr.addColorStop(0, '#15161d'); gr.addColorStop(1, '#0b0c12'); v.asfalt.klar = 1; } g.fillStyle = gr; g.fillRect(-20, B - 1, W + 40, 420);
    g.save(); g.translate(0, B * 2); g.scale(1, -1); g.globalAlpha = .16; const u = Math.min(108 + v.kam, 200); g.drawImage(lag.huse[lys > .3 ? 1 : 0], 0, (540 - u) * v.S, W * v.S, u * v.S, 0, B - u, W, u); for (const h of v.huse) for (let i = 0; i < h.lyst.length; i++) { g.fillStyle = FARVE[h.lyst[i]]; if (!h.slukket) g.fillRect(h.ruder[i][0], h.ruder[i][1], h.ww, h.wh); } g.restore();
    if (v.gry) { g.globalAlpha = v.gry * .4; g.fillStyle = '#8d8a88'; g.fillRect(-20, B, W + 40, 420); g.globalAlpha = 1; } g.fillStyle = '#2c2d35'; g.fillRect(-20, B, W + 40, 3);
    for (const h of v.huse) {
      if (h.vokset < 1) { const q = ud3(h.vokset), hh = (B - h.spids + 20) * q; for (const [n, a] of [[0, 1], [1, lys]]) { if (a < .02) continue; g.globalAlpha = a; g.drawImage(lag.huse[n], h.x * v.S, (h.spids - 20 - (B - 540)) * v.S, h.w * v.S, (B - h.spids + 20) * v.S, h.x, B - hh, h.w, hh); } g.globalAlpha = 1; }
    }
    for (const h of v.huse) if (h.gæst && h.vokset >= 1) {
      for (let i = 0; i < h.lyst.length; i++) { const [a, b] = h.ruder[i]; if (h.slukket) continue; g.fillStyle = FARVE[h.lyst[i]]; g.fillRect(a, b, h.ww, h.wh); if (!h.smal) { g.fillStyle = 'rgba(20,16,20,.5)'; g.fillRect(a + h.ww / 2 - .8, b, 1.6, h.wh); g.fillRect(a, b + h.wh * .42, h.ww, 1.6); } }
      if (h.slukket && !v.gry && lys < .25) { const o = 16, x = Math.max(0, h.x); g.globalAlpha = 1 - lys * 4; g.drawImage(lag.huse[2], x * v.S, (h.spids - o - B + 540) * v.S, h.w * v.S, (B - h.spids + o) * v.S, x, h.spids - o, h.w, B - h.spids + o); g.globalAlpha = 1; }
      if (v.gry < .5 && v.flag.has(h.gæst.id) && !h.slukket) flag(h.x + h.w * .78, h.stil < 2 ? h.top - h.tagH * .4 : h.spids, h.smal ? .6 : 1);
      if (v.gry < .3 && !v.udenTal && h.over != null && (h.w >= 40 || h.hop > .1 || v.flag.has(h.gæst.id))) { const s = (h.w > 100 ? 40 : h.smal ? Math.min(24, h.w * .72) : 32); tekst(String(h.over), h.x + h.w * (h.stil < 2 && !h.smal ? .5 : .42), h.spids - 9 - h.hop * 9 - (h.stil > 1 ? 8 : 0), s, { farve: h.hop > .15 ? h.hopFarve ?? '#fff' : h.slukket ? '#767c8c' : '#fff', vægt: 900, skala: 1 + h.hop * .55 }); }
      if (v.gry < .3 && h.navn) h.navn.l.forEach((l, i) => tekst(l, h.x + h.w / 2, B + 29 + i * h.navn.s * 1.04, h.navn.s, { farve: h.hop > .15 ? h.hopFarve : h.slukket ? '#767c8c' : '#fff', vægt: 750, skygge: false }));
    }
    if (v.gry > .3) affald();
  }
  function urBag() { // Husrækken med tårnet. Den lyse udgave lægges ovenpå, når noget brager.
    const { W, bund: B } = v, lys = klem(v.lys * .85 + v.gry * .62), voks = v.huse.some(h => h.vokset < 1); const læg = n => { if (!voks) return g.drawImage(lag.huse[n], 0, B - 540, W, 540); const skjul = v.huse.filter(h => h.vokset < 1); g.save(); g.beginPath(); g.rect(-20, B - 540, W + 40, 540); for (const h of skjul) { g.moveTo(h.x, B); g.lineTo(h.x + h.w, B); g.lineTo(h.x + h.w, h.spids - 16); g.lineTo(h.x, h.spids - 16); g.closePath(); } g.clip('evenodd'); g.drawImage(lag.huse[n], 0, B - 540, W, 540); g.restore(); };
    læg(0); if (lys > .02) { g.globalAlpha = lys; læg(1); g.globalAlpha = 1; } urskive();
  }
  function affald() { // 1. januar: brugte batterier, pinde og en flaske på asfalten.
    const q = frø(31), a = klem((v.gry - .3) / .5), B = v.bund; g.globalAlpha = a; for (let i = 0; i < 22; i++) { const x = 50 + q() * (v.W - 100), y = B + 20 + q() * 54, t = q(); g.save(); g.translate(x, y); g.rotate(q() * 6); if (t < .6) { g.fillStyle = '#6d5136'; g.fillRect(-26, -1, 52, 2.4); g.fillStyle = ['#a53a30', '#c79a3a', '#3f6b87'][i % 3]; g.fillRect(14, -4, 16, 8); } else if (t < .85) { g.fillStyle = '#7b2f2a'; g.fillRect(-15, -11, 30, 20); g.fillStyle = '#1b1a1c'; for (let k = 0; k < 6; k++) g.fillRect(-12 + (k % 3) * 9, -8 + (k / 3 | 0) * 8, 6, 5); } else { g.fillStyle = '#2f5a41'; g.fillRect(-16, -5, 24, 10); g.fillRect(8, -2, 11, 4); } g.restore(); } g.globalAlpha = 1;
  }
  addEventListener('resize', fit);
  return Object.assign(v, { fit, top: () => (innerHeight - Math.min(innerHeight, innerWidth * .9)) / 2, sætHuse: huse, skridt, tegn, ord, tænd, slip, brist, raket, gnist, glød, blink, bredde, kort,
    husFor: id => v.huse.find(h => h.gæst?.id === id), ryd() { dele = []; op = []; gløder = []; skær = []; røg = []; v.ordene = []; v.lys = v.ryst = v.slag = v.moerk = v.gry = v.kam = 0; v.lygte = null; for (const h of v.huse) h.slukket = false; if (fg) { fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, v.W, v.H); } tomFx = true; },
    puf(x, y, r = 40) { if (røg.length < 24) røg.push({ x, y, r, t: 0, liv: 7, a: .7 }); }, ned() { if (kval > .6 && canvas.height * .75 >= 540) { kval = kval === 1 ? .75 : .55; fit(); } return kval; }, tal: () => ({ dele: dele.length, røg: røg.length, kval, px: canvas.width + 'x' + canvas.height }) });
}
