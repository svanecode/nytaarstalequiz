// Kongen og serpentinen. Siger han et ord, ruller det ud af munden på ham, vender ved kanten og lægger sig tværs over skærmen.
// Båndet er en bane i plan, skåret i smalle striber. Ét lærred, ingen filtre, og der tegnes kun, når noget bevæger sig.
import { t as sprog } from './sprog.js';
const ro = matchMedia('(prefers-reduced-motion: reduce)');
export const konge = `<svg class="konge" viewBox="118 8 366 458" aria-hidden="true"><path class="kb" d="M126 466A158 159 0 0 1 442 466Z"/><circle fill="#ff532b" cx="331" cy="254" r="151"/><path fill="#f6f1de" d="M214 350H312V466L206 396Z"/><path fill="#4a5378" d="M181 121H374Q390 140 390 170V291H300V152H181Z"/><path fill="#ffb628" d="M181 130L144 21L225 74L277 10L327 74L409 21L374 130Z"/><path fill="#ff532b" d="M181 150H308V300H181V240H134Q121 236 130 222L181 170Z"/><path fill="#4a5378" d="M194 163L226 152L264 159V171L226 164L194 175Z"/><path fill="#f6f1de" d="M202 187Q230 154 261 187Q230 216 202 187"/><circle class="pupil" cx="224" cy="186" r="13" fill="#2467d8"/><path fill="none" stroke="#c93a10" stroke-width="5" stroke-linecap="round" d="M272 175l17-8M275 187h19M272 199l17 8"/><circle cx="321" cy="226" r="30" fill="#ffb628"/><circle class="kb" cx="321" cy="226" r="13"/><path fill="#b4bacd" d="M312 256V306Q312 398 236 398Q172 398 172 346V300Q174 268 214 268H262Q296 268 312 256Z"/><path fill="#7f88a8" d="M172 309Q176 279 212 278H242Q264 281 276 309Z"/><path class="mund" fill="#c22a0c" d="M168 322H239A36 36 0 0 1 168 322"/><path fill="#ffb628" d="M332 354L442 465H332Z"/><path class="kb" d="M332 379L416 465H332Z"/></svg>`;
/** Kongen med plads til et bånd. */
export const taler = `<div class="taler">${konge}<canvas aria-hidden="true"></canvas></div>`;

const DAG = { stjerne: ['#ffbf25', '#d18a00', '#141c66'], raket: ['#ff6a3d', '#c93a10', '#160f45'], kanon: ['#172ac6', '#0c1770', '#fff7e2'] };
const NAT = { ...DAG, kanon: ['#fff7e2', '#ff8fa3', '#1023ae'], andre: ['#8ea2ff', '#5468d6', '#0b1158'] };
const mix = (a, b, d) => { const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16); return `rgb(${[16, 8, 0].map(s => Math.round((n >> s & 255) + ((m >> s & 255) - (n >> s & 255)) * d))})`; };
const klem = t => Math.min(1, Math.max(0, t)), ud = t => 1 - (1 - klem(t)) ** 3, ind = t => klem(t) ** 2, glat = t => { t = klem(t); return t * t * (3 - 2 * t); };

function baand(el, ord, type) {
  const c = el.querySelector('canvas'), g = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight, s = el.querySelector('.konge').getBoundingClientRect(), o = c.getBoundingClientRect();
  c.width = W * k; c.height = H * k;
  const F = (el.closest('[data-side=klar], [data-side=live], [data-trin=kanon]') ? NAT : DAG)[type], mx = s.left - o.left + s.width * .2, my = s.top - o.top + s.height * .725; // Kongens mund
  const r = Math.max(9, W * .03), xl = 8, xr = W - r - 8, L1 = mx - xl - r, L2 = Math.PI * r, L3 = xr - xl - r, L = L1 + L2 + L3;
  const R = 3, t = document.createElement('canvas'), q = t.getContext('2d'), maks = Math.min(H * .3, W * .235, el.dataset.stor ? 400 : 120); q.font = '900 100px Smal'; const px = Math.min(maks * .84, (L3 - r * 2.2) / q.measureText(ord).width * 100), h = Math.min(maks, px * 1.42);
  q.font = `900 ${px}px Smal`; const tw = q.measureText(ord).width; t.width = (tw + 4) * R; t.height = h * R; q.scale(R, R); q.font = `900 ${px}px Smal`; q.fillStyle = F[2]; q.fillText(ord, 2, h / 2 + px * .35);
  const t0 = L1 + L2 + (L3 - tw) / 2 - 2, t1 = t0 + tw + 4, yb = H - h / 2 - Math.max(5, h * .09);
  const bane = s => { // Lige ud af munden, en halv omgang ved kanten, og tilbage tværs over brystet
    const x = s < L1 ? mx - s : s < L1 + L2 ? xl + r - Math.sin((s - L1) / r) * r : xl + r + s - L1 - L2, u = glat(s / (L1 + L2)), v = klem((s - L1 - L2) / L3);
    return { x, y: my + (yb - my) * u + (s > L1 + L2 ? Math.sin(v * Math.PI * 2) * h * .07 : 0), h: 7 + (h - 7) * glat(s / (L1 + L2 * .5)) };
  };
  return { L, tegn(a, b = L) {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (b - a < 1) return; const ds = 2.5; let A = bane(a), sa = a;
    for (; sa < b;) {
      const sb = Math.min(b, sa + ds), B = bane(sb), dx = B.x - A.x, front = sa >= L1 + L2 / 2, kant = Math.abs(dx) / (sb - sa), v = klem((sa - L1 - L2) / L3), e = dx < 0 ? -.6 : .6;
      g.fillStyle = mix(front ? F[0] : F[1], '#0b1158', (1 - klem(kant)) * .4 + (front && sa > L1 + L2 ? .07 * (1 - Math.cos(v * Math.PI * 2)) / 2 : 0));
      g.beginPath(); g.moveTo(A.x - e, A.y - A.h / 2); g.lineTo(B.x + e, B.y - B.h / 2); g.lineTo(B.x + e, B.y + B.h / 2); g.lineTo(A.x - e, A.y + A.h / 2); g.fill();
      A = B; sa = sb;
    }
    const x0 = xl + r - L1 - L2; for (let x = Math.round(x0 + t0), n = x; x < n + tw + 4 && x - x0 < b; x++) if (x - x0 >= a) { const y = bane(x - x0).y - h / 2; g.drawImage(t, (x - n) * R, 0, R, t.height, x, y, 1, h); } // Ordet, søjle for søjle på hele billedpunkter, så der ikke kommer sprækker
    const rest = 1 - b / L, q = r * (.55 + rest * .9), hh = A.h, x = A.x + (b > L1 + L2 / 2 ? 1 : -1) * q * .6; if (a >= L - 1) return; // Rullen, der endnu ikke er rullet ud, set lidt fra oven
    g.fillStyle = mix(F[0], '#0b1158', .1); g.beginPath(); g.ellipse(x, A.y + hh / 2, q, q * .32, 0, 0, Math.PI); g.lineTo(x - q, A.y - hh / 2); g.lineTo(x + q, A.y - hh / 2); g.fill();
    g.fillStyle = F[1]; g.beginPath(); g.ellipse(x, A.y - hh / 2, q, q * .32, 0, 0, 7); g.fill(); g.strokeStyle = F[0]; g.lineWidth = 1.3; for (const m of [.72, .4]) { g.beginPath(); g.ellipse(x, A.y - hh / 2, q * m, q * .32 * m, 0, b / 14, b / 14 + 5.2); g.stroke(); }
  } };
}
let gang = 0, staar = null;
/** Lader kongen sige ordet. bliv: båndet bliver hængende. Ellers løber det videre ud af billedet, og løftet løser. */
export async function sig(el, ord, type, { bliv = false, tempo = 1, hold = 1900 } = {}) {
  ord = sprog(ord); const nr = ++gang; staar = null; await Promise.race([document.fonts.load('900 40px Smal').catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (nr !== gang || !el?.isConnected) return; const fast = () => { staar = () => el.isConnected && baand(el, ord, type).tegn(0); }; if (document.hidden) return bliv && fast();
  const b = baand(el, ord, type), sov = ms => new Promise(r => setTimeout(r, ms)), rul = (ms, f) => new Promise(r => { let s = 0; requestAnimationFrame(function t(ts) { if (nr !== gang || !el.isConnected) return r(); s ||= ts; const u = (ts - s) / ms; f(klem(u)); u < 1 ? requestAnimationFrame(t) : r(); }); });
  el.classList.add('siger');
  if (ro.matches) b.tegn(0, b.L); else await rul(950 / tempo, u => b.tegn(0, b.L * ud(u)));
  if (nr !== gang) return; el.classList.remove('siger'); if (bliv) return fast();
  await sov(hold / tempo); if (nr !== gang) return;
  if (ro.matches) b.tegn(0, 0); else await rul(520 / tempo, u => b.tegn(b.L * ind(u), b.L));
  if (nr === gang) b.tegn(0, 0);
}
for (const h of ['resize', 'visibilitychange']) addEventListener(h, () => staar?.());
