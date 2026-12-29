// Et stregalfabet: hvert bogstav er den bevægelse, hånden laver med en stjernekaster. Bredde ca. 4, højde 6.
const G = {
  A: 'M0 6L2 0L4 6M.8 4L3.2 4', B: 'M0 6L0 0L2 0Q3.6 0 3.6 1.5Q3.6 3 2 3L0 3M2 3Q4 3 4 4.5Q4 6 2 6L0 6', C: 'M4 1Q3.2 0 2 0Q0 0 0 3Q0 6 2 6Q3.2 6 4 5', D: 'M0 6L0 0L1.5 0Q4 0 4 3Q4 6 1.5 6L0 6',
  E: 'M3.6 0L0 0L0 6L3.6 6M0 3L3 3', F: 'M3.6 0L0 0L0 6M0 3L3 3', G: 'M4 1Q3.2 0 2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3.4L2.4 3.4', H: 'M0 0L0 6M0 3L4 3M4 0L4 6', I: 'M0 0L0 6', J: 'M3 0L3 4Q3 6 1.5 6Q0 6 0 4.4',
  K: 'M0 0L0 6M4 0L0 3.6M1.2 2.6L4 6', L: 'M0 0L0 6L3.4 6', M: 'M0 6L0 0L2.5 4L5 0L5 6', N: 'M0 6L0 0L4 6L4 0', O: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', P: 'M0 6L0 0L2 0Q4 0 4 1.7Q4 3.4 2 3.4L0 3.4', Q: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0M2.6 4.4L4.2 6.4',
  R: 'M0 6L0 0L2 0Q4 0 4 1.6Q4 3.2 2 3.2L0 3.2M2 3.2L4 6', S: 'M3.8 .9Q3.2 0 2 0Q.2 0 .2 1.5Q.2 2.7 2 3Q4 3.3 4 4.6Q4 6 2 6Q.6 6 0 4.9', T: 'M0 0L4 0M2 0L2 6', U: 'M0 0L0 4Q0 6 2 6Q4 6 4 4L4 0', V: 'M0 0L2 6L4 0', W: 'M0 0L1.4 6L2.8 1L4.2 6L5.6 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3L2 6', Z: 'M0 0L4 0L0 6L4 6',
  'Æ': 'M0 6L2.6 0L5.8 0M2.8 0L2.8 6L5.8 6M1.1 3.6L5.2 3.6', 'Ø': 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0M4.3 -.4L-.3 6.4', 'Å': 'M0 6L2 .4L4 6M.8 4L3.2 4M2 -1.7Q1.2 -1.7 1.2 -.9Q1.2 -.1 2 -.1Q2.8 -.1 2.8 -.9Q2.8 -1.7 2 -1.7', 'É': 'M3.6 0L0 0L0 6L3.6 6M0 3L3 3M1.6 -.6L2.6 -1.6',
  0: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0', 1: 'M0 1.4L1.6 0L1.6 6', 2: 'M0 1.4Q.2 0 2 0Q4 0 4 1.7Q4 3 0 6L4 6', 3: 'M0 0L4 0L1.8 2.5Q4 2.5 4 4.2Q4 6 2 6Q.4 6 0 4.8', 4: 'M3 6L3 0L0 4.2L4 4.2', 5: 'M3.8 0L.4 0L.2 2.6Q4 1.8 4 4Q4 6 2 6Q.4 6 0 5', 6: 'M3.4 0Q0 1.6 0 4.2Q0 6 2 6Q4 6 4 4.2Q4 2.6 2 2.6Q.4 2.6 0 4', 7: 'M0 0L4 0L1.4 6', 8: 'M2 0Q.3 0 .3 1.4Q.3 2.8 2 3Q4 3.2 4 4.6Q4 6 2 6Q0 6 0 4.6Q0 3.2 2 3Q3.7 2.8 3.7 1.4Q3.7 0 2 0', 9: 'M4 2Q3.6 3.4 2 3.4Q0 3.4 0 1.7Q0 0 2 0Q4 0 4 1.8Q4 4.4 1 6',
  '-': 'M0 3L2 3', '.': 'M0 5.8L0 6',
};
const tal = s => s.match(/-?\d*\.?\d+/g).map(Number);
function glyf(c) { // [[x, y, løft?]] med jævn afstand
  const ud = []; let x = 0, y = 0;
  for (const [, k, r] of (G[c] ?? '').matchAll(/([MLQ])([^MLQ]*)/g)) {
    const n = tal(r);
    if (k === 'M') { [x, y] = n; ud.push([x, y, 1]); continue; }
    const [a, b, c2, d] = k === 'L' ? [(x + n[0]) / 2, (y + n[1]) / 2, ...n] : n, m = Math.max(2, Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(c2 - a, d - b)) / .28));
    for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t; ud.push([u * u * x + 2 * u * t * a + t * t * c2, u * u * y + 2 * u * t * b + t * t * d, 0]); }
    x = c2; y = d;
  }
  return ud;
}
/** Deler lange ord på to linjer ved mellemrum. */
export function linjer(ord) {
  const d = ord.split(' '); if (d.length < 2 || ord.length < 10) return [ord];
  let bedst = 1, min = 99; for (let i = 1; i < d.length; i++) { const l = Math.max(d.slice(0, i).join(' ').length, d.slice(i).join(' ').length); if (l < min) { min = l; bedst = i; } }
  return [d.slice(0, bedst).join(' '), d.slice(bedst).join(' ')];
}
/** Punkter for ordet, skaleret til en ramme med midte i (cx, cy). */
export function skriv(ord, cx, cy, bred, hoej) {
  const rk = linjer(ord.toUpperCase()).map(l => { let x = 0; const p = []; [...l].forEach((c, i) => { if (c === ' ') { x += 2.6; return; } const g = glyf(c), w = Math.max(.1, ...g.map(q => q[0])), hop = Math.sin(i * 2.3 + l.length) * .22; for (const q of g) p.push([x + q[0] - q[1] * .1, q[1] + hop, q[2]]); x += w + 1.5; }); return { p, w: x - 1.5 }; });
  const W = Math.max(...rk.map(r => r.w)), H = rk.length * 6 + (rk.length - 1) * 3.2, s = Math.min(bred / W, hoej / (H + 1.6), 21);
  return { s, p: rk.flatMap((r, i) => r.p.map(([x, y, l]) => [cx + (x - r.w / 2) * s, cy + (y + i * 9.2 - H / 2) * s, l])) };
}
