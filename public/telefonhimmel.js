// Himlen over kassen. Stjernekasteren skriver ordet i luften, raketten springer ud i ordet, kanonslaget overlader resten til SKÅL.
// Tegner kun, når noget brænder. Ingen shadowBlur og ingen filtre, så det holder 60 billeder i sekundet på en mellemtelefon.
import { skriv, linjer } from './streg.js';
const ro = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), glat = t => t * t * (3 - 2 * t);
export function himmel(canvas) {
  const g = canvas.getContext('2d'); let w = 0, h = 0, k = 1, job = [], gn = [], i = 0, sidst = 0, tempo = 1;
  const fit = () => { canvas.style.height = canvas.previousElementSibling.offsetHeight + 16 + 'px'; const r = canvas.getBoundingClientRect(); k = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; canvas.width = w * k; canvas.height = h * k; };
  const midt = () => 96 + (h - 184) / 2; // Midten mellem pointene øverst og kassens indhold nederst.
  const gnist = (x, y, a, v, liv, f, r = 1.6, t = .06) => { if (gn.length < 900) gn.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, liv, f, r, g: t }); };
  /* 1 point: hånden skriver ordet med en stjernekaster. Sporet køler af bagfra, som på et foto med lang lukketid. */
  function stjerne(ord, x0, y0, slut) {
    const { s, p } = skriv(ord, w / 2, midt(), w - 60, Math.min(h - 176, 170)), SKR = 1500, HOLD = 1100, KOEL = 900, IND = 420; let t = 0, n = 0;
    return dt => {
      t += dt; let tip;
      if (t < IND) { const u = glat(t / IND); tip = [x0 + (p[0][0] - x0) * u, y0 + (p[0][1] - y0) * u]; }
      else { const m = Math.min(p.length, Math.ceil((t - IND) / SKR * p.length)); for (; n < m; n++) p[n][3] = t; tip = n < p.length ? p[n] ?? p.at(-1) : null; }
      const doed = IND + SKR + HOLD; g.lineCap = g.lineJoin = 'round';
      for (const [bred, lag] of [[s * .62, 0], [s * .3, 1]]) for (let b = 0; b < 5; b++) {
        g.beginPath(); let tegn = false;
        for (let j = 1; j < n; j++) {
          if (p[j][2]) continue; const alder = t < doed ? Math.min(3, Math.floor((t - p[j][3]) / 420)) : 4; if (alder !== b) continue;
          g.moveTo(p[j - 1][0], p[j - 1][1]); g.lineTo(p[j][0], p[j][1]); tegn = true;
        }
        if (!tegn) continue; const ud = b === 4 ? Math.max(0, 1 - (t - doed) / KOEL) : 1;
        g.globalAlpha = lag ? ud : ud * .55; g.strokeStyle = lag ? ['#fffdf2', '#fff3c0', '#ffe89a', '#ffdf80', '#ffb84d'][b] : ['#ffb52e', '#f79a1e', '#e27f12', '#c96a0c', '#8a3f08'][b]; g.lineWidth = bred; g.stroke();
      }
      g.globalAlpha = 1;
      if (tip) { // Selve stjernekasteren: grå stang, nåle af lys i spidsen
        g.lineWidth = 6; g.strokeStyle = '#7d7a76'; g.beginPath(); g.moveTo(tip[0] + 3, tip[1] + 5); g.lineTo(tip[0] + 26, tip[1] + 60); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.lineTo(tip[0] + 26, tip[1] + 60); g.lineTo(tip[0] + 42, tip[1] + 98); g.stroke();
        g.strokeStyle = '#fff6d0'; g.lineWidth = 1.6; g.beginPath(); for (let j = 0; j < 14; j++) { const a = rnd(0, TAU), r = rnd(9, 34); g.moveTo(tip[0] + Math.cos(a) * 4, tip[1] + Math.sin(a) * 4); g.lineTo(tip[0] + Math.cos(a) * r, tip[1] + Math.sin(a) * r); } g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(tip[0], tip[1], 5, 0, TAU); g.fill();
        for (let j = 0; j < 2; j++) gnist(tip[0], tip[1], rnd(0, TAU), rnd(1, 4), rnd(240, 620), '#ffcf5a', 1.6, .09);
      } else if (t < doed && Math.random() < .5) { const q = p[Math.floor(Math.random() * p.length)]; gnist(q[0], q[1], rnd(0, TAU), .5, 500, '#ffb84d', 1.6, .05); }
      if (t > doed + KOEL) { slut?.(); return false; } return true;
    };
  }
  /* 3 point: raketten går op, springer, og stumperne samler sig til ordet, før de falder. */
  function raket(ord, x0, y0, slut) {
    const cx = w / 2, cy = midt(), OP = 620, UD = 340, SAML = 520, HOLD = 1500, FALD = 1100, f = ['#fff4d6', '#ff4a3a', '#ffe58a']; let t = 0, dele = null, rk = linjer(ord.toUpperCase());
    const byg = () => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const q = c.getContext('2d', { willReadFrequently: true });
      let px = 150; const maal = () => { q.font = `900 ${px}px Smal`; return Math.max(...rk.map(l => q.measureText(l).width)); };
      px = Math.min(150, px * (w - 36) / maal(), (h - 150) / rk.length); maal(); q.textAlign = 'center'; q.textBaseline = 'middle'; rk.forEach((l, j) => q.fillText(l, cx, cy + (j - (rk.length - 1) / 2) * px * .92));
      const d = q.getImageData(0, 0, c.width, c.height).data, ud = [], trin = Math.max(2.5, px / 30);
      for (let y = 0; y < c.height; y += trin) for (let x = 0; x < c.width; x += trin) if (d[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 120) { const a = rnd(0, TAU), r = rnd(.35, 1) * Math.min(w * .52, h * .42); ud.push({ x: x + rnd(-.2, .2) * trin, y: y + rnd(-.2, .2) * trin, m: rnd(.8, 1.35), bx: cx + Math.cos(a) * r, by: cy + Math.sin(a) * r, f: Math.floor(rnd(0, 10)), s: rnd(0, .3), v: rnd(.6, 1.7), sk: rnd(-26, 26) }); }
      ud.r = trin * .8; return ud;
    };
    return dt => {
      t += dt;
      if (t < OP) {
        const u = 1 - (1 - t / OP) ** 2, x = x0 + (cx - x0) * u + Math.sin(u * 9) * 5 * (1 - u), y = y0 + (cy - y0) * u;
        g.save(); g.translate(x, y); g.rotate((cx - x0) / h * .5); g.fillStyle = '#c79a5f'; g.fillRect(-1.5, 20, 3, 58); g.fillStyle = '#e3271b'; g.fillRect(-10, -22, 20, 44); g.fillStyle = '#fff4d6'; g.fillRect(-10, -6, 20, 9); g.fillStyle = '#fff4d6'; g.beginPath(); g.moveTo(-13, -22); g.lineTo(0, -44); g.lineTo(13, -22); g.fill(); g.restore();
        for (let j = 0; j < 5; j++) gnist(x + rnd(-4, 4), y + 24, rnd(1.2, 1.95), rnd(2, 6), rnd(260, 700), j % 2 ? '#ffcf5a' : '#ff7a2e', 2.2, .02); return true;
      }
      if (!dele) { dele = byg(); for (let j = 0; j < 90; j++) gnist(cx, cy, rnd(0, TAU), rnd(3, 9), rnd(400, 1000), f[j % 3], 2.2); navigator.vibrate?.([120, 60, 220]); }
      const e = t - OP, r = dele.r;
      for (let lag = 0; lag < 3; lag++) {
        g.fillStyle = f[lag];
        for (const p of dele) {
          if ((p.f < 5 ? 0 : p.f < 7 && e < UD + SAML * .8 ? 1 : 2) !== lag) continue; let x, y, m = r * p.m;
          if (e < UD) { const u = 1 - (1 - e / UD) ** 3; x = cx + (p.bx - cx) * u; y = cy + (p.by - cy) * u; }
          else if (e < UD + SAML) { const u = glat(Math.min(1, Math.max(0, ((e - UD) / SAML - p.s) / (1 - .3)))); x = p.bx + (p.x - p.bx) * u; y = p.by + (p.y - p.by) * u; }
          else if (e < UD + SAML + HOLD) { x = p.x; y = p.y; if (Math.random() < .04) m = r * 2.1; }
          else { const q = (e - UD - SAML - HOLD) / 1000; x = p.x + p.sk * q; y = p.y + 260 * p.v * q * q; m = r * Math.max(0, 1 - q / (FALD / 1000) / p.v * 1.1); if (m <= 0) continue; }
          g.fillRect(x - m / 2, y - m / 2, m, m);
        }
      }
      if (e > UD + SAML + HOLD + FALD) { slut?.(); return false; } return true;
    };
  }
  /* En andens ord: et lille skud bag hustagene. */
  function fjern() { const x = rnd(w * .12, w * .88), y = h * rnd(.4, .55), f = '#ffcf5a'; let t = 0; return dt => { const foer = t; t += dt; if (t < 500) { g.fillStyle = f; g.fillRect(x, h * .8 + (y - h * .8) * (t / 500), 2, 9); } else if (foer < 500) for (let j = 0; j < 46; j++) gnist(x, y, j / 46 * TAU, rnd(.6, 2.2), rnd(500, 900), j % 3 ? f : '#ff4a3a', 1.6, .025); return t < 520; }; }
  const billede = ts => {
    const dt = Math.min(50, ts - sidst || 16); sidst = ts; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    job = job.filter(j => j(dt * tempo)); const d = dt / 16.7; g.lineCap = 'butt';
    gn = gn.filter(p => { p.t += dt; p.vx *= .97 ** d; p.vy = p.vy * .97 ** d + p.g * d; p.x += p.vx * d; p.y += p.vy * d; const l = 1 - p.t / p.liv; if (l <= 0) return false; g.globalAlpha = Math.min(1, l * 1.6); g.strokeStyle = p.f; g.lineWidth = p.r; g.beginPath(); g.moveTo(p.x - p.vx * 2, p.y - p.vy * 2 - .5); g.lineTo(p.x, p.y); g.stroke(); return true; });
    g.globalAlpha = 1; i = job.length || gn.length ? requestAnimationFrame(billede) : 0;
  };
  const igang = j => { job.push(j); if (!i) { sidst = performance.now(); i = requestAnimationFrame(billede); } };
  /** Skyder ét ord af fra punktet (x, y) i lærredets koordinater. Løser, når himlen er sort igen. */
  return { /** Over 1, når flere ord venter i kø. */ set tempo(v) { tempo = v; }, fjern() { if (ro.matches || document.hidden) return; fit(); igang(fjern()); },
    skyd(type, ord, x, y) {
      if (document.hidden) return Promise.resolve(); fit(); // Målene skal være friske, før banen lægges.
      if (ro.matches) { // Ingen bevægelse: ordet står stille på himlen og forsvinder igen.
        g.setTransform(k, 0, 0, k, 0, 0); const rk = linjer(ord.toUpperCase()); let px = 110; g.font = `900 ${px}px Smal`; px = Math.min(110, px * (w - 40) / Math.max(...rk.map(l => g.measureText(l).width))); g.font = `900 ${px}px Smal`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = type === 'raket' ? '#fff4d6' : '#ffd21f'; rk.forEach((l, j) => g.fillText(l, w / 2, midt() + (j - (rk.length - 1) / 2) * px * .95));
        return new Promise(r => setTimeout(() => { g.clearRect(0, 0, w, h); r(); }, 3000));
      }
      return new Promise(r => igang((type === 'raket' ? raket : stjerne)(ord, x, y, r)));
    } };
}
/** Papirstumperne fra et kanonslag. Ét lærred øverst, aktivt i cirka tre sekunder. */
export function papir(canvas) {
  const g = canvas.getContext('2d');
  return (x, y, n = 150) => {
    if (ro.matches || document.hidden) return; const k = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; canvas.width = w * k; canvas.height = h * k; g.scale(k, k);
    const f = ['#a81810', '#fff4d6', '#111318', '#ffd21f']; let s = performance.now();
    let d = Array.from({ length: n }, (_, i) => { const a = rnd(-2.7, -.45), v = rnd(7, 25); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, b: rnd(5, 15), l: rnd(4, 9), r: rnd(0, TAU), vr: rnd(-.25, .25), f: f[i % 4], fl: rnd(0, TAU) }; });
    requestAnimationFrame(function t(ts) { const q = Math.min(3, (ts - s) / 16.7 || 1); s = ts; g.clearRect(0, 0, w, h); d = d.filter(p => { p.vx *= .965 ** q; p.vy = p.vy * .965 ** q + .3 * q; p.x += (p.vx + Math.sin(p.fl += .1 * q) * .9) * q; p.y += p.vy * q; p.r += p.vr * q; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.fl * 1.4)); g.fillStyle = p.f; g.fillRect(-p.b / 2, -p.l / 2, p.b, p.l); g.restore(); return p.y < h + 20; }); if (d.length) requestAnimationFrame(t); else g.clearRect(0, 0, w, h); });
  };
}
