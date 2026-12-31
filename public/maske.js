// Finder underteksten i et billede: hvide bogstaver på en mørk boks. Alt andet, også sidens egen tekst, bliver hvidt papir.
const LYS = 165, MOERK = 135, TYK = 9; // TYK: største massive kvadrat i et bogstav ved 1600 punkters bredde. Et M måler op til 7 på DR, så der er lidt luft.
/** Siden i det største fyldte kvadrat i en prik. */
function massiv(p, antal, x0, y0, bb, hh, b) {
  const q = new Uint8Array((bb + 1) * (hh + 1)); let bedst = 0; for (let i = 0; i < antal; i++) q[(((p[i] / b) | 0) - y0 + 1) * (bb + 1) + p[i] % b - x0 + 1] = 1;
  for (let y = 1; y <= hh; y++) for (let x = 1; x <= bb; x++) { const i = y * (bb + 1) + x; if (q[i]) { q[i] = 1 + Math.min(q[i - 1], q[i - bb - 1], q[i - bb - 2]); if (q[i] > bedst) bedst = q[i]; } }
  return bedst;
}
/** px er RGBA. Giver bogstaverne som sort på hvidt og en maske, der kan sammenlignes med den næste. */
export function maske(px, b, h) {
  const n = b * h, lum = new Uint8Array(n), m = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) { const r = px[j], g = px[j + 1], bl = px[j + 2]; lum[i] = (r * 3 + g * 6 + bl) / 10; if (r > LYS && g > LYS && bl > LYS) m[i] = 1; }
  const stak = new Int32Array(n), ud = new Uint8Array(n).fill(255), holdt = new Uint8Array(n), sikre = [], tvivl = [];
  for (let s = 0; s < n; s++) {
    if (m[s] !== 1) continue; let top = 0, antal = 0, x0 = b, x1 = 0, y0 = h, y1 = 0; stak[top++] = s; m[s] = 2;
    while (antal < top) { // Stakken er også listen over prikkens punkter.
      const p = stak[antal++], x = p % b, y = (p - x) / b; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= b || Y >= h) continue; const q = Y * b + X; if (m[q] === 1) { m[q] = 2; stak[top++] = q; } }
    }
    const bb = x1 - x0 + 1, hh = y1 - y0 + 1; if (antal < 6 || hh > 75 || bb > 160) continue;
    if (massiv(stak, antal, x0, y0, bb, hh, b) > TYK) continue; // Papir og manchetter er massive. Bogstaver har tynde streger.
    let moerk = 0, kant = 0; const se = (x, y) => { if (x < 0 || y < 0 || x >= b || y >= h) return; kant++; if (lum[y * b + x] < MOERK) moerk++; };
    for (let x = x0 - 4; x <= x1 + 4; x++) { se(x, y0 - 4); se(x, y1 + 4); } for (let y = y0 - 3; y <= y1 + 3; y++) { se(x0 - 4, y); se(x1 + 4, y); }
    (moerk >= kant * .6 ? sikre : tvivl).push({ x0, y0, x1, y1, moerk: moerk / kant, p: stak.slice(0, antal) });
  }
  // Bollen over å og tætte bogstaver ser ikke mørkt hele vejen rundt. De tages med, når de sidder op ad et sikkert bogstav.
  const store = sikre.filter(c => c.y1 - c.y0 > 10), op = (c, d) => c.x0 - d.x1 < 9 && d.x0 - c.x1 < 9 && c.y0 - d.y1 < 3 && d.y0 - c.y1 < 9;
  let med = [...sikre, ...tvivl.filter(c => c.moerk > .25 && store.some(d => op(c, d) && (c.y1 - c.y0) < 1.6 * (d.y1 - d.y0)))];
  // DR's boks er halvgennemsigtig, så tøj, hænder og navneskilte slipper med. Kun bogstaver på række tæller: den længste linje og den linje, der står lige over eller under og har nogenlunde samme midte.
  const linjer = []; for (const c of med.filter(c => c.y1 - c.y0 > 10).sort((c, d) => c.x0 - d.x0)) {
    const g = linjer.find(g => c.y0 < g.y1 - 4 && c.y1 > g.y0 + 4 && c.x0 - g.x1 < 45); if (!g) { linjer.push({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, n: 1 }); continue; }
    g.x1 = Math.max(g.x1, c.x1); g.y0 = Math.min(g.y0, c.y0); g.y1 = Math.max(g.y1, c.y1); g.n++;
  }
  const midt = g => (g.x0 + g.x1) / 2, hoejde = g => (g.y0 + g.y1) / 2, bedst = linjer.reduce((a, g) => g.n > (a?.n ?? 1) ? g : a, null); if (!bedst) return null;
  const gode = linjer.filter(g => g === bedst || (g.n > 2 && Math.abs(hoejde(g) - hoejde(bedst)) < 85 && Math.abs(midt(g) - midt(bedst)) < 240) || (g.n > 1 && Math.abs(hoejde(g) - hoejde(bedst)) < 12 && g.x0 - bedst.x1 < 120 && bedst.x0 - g.x1 < 120));
  med = med.filter(c => gode.some(g => c.x0 >= g.x0 - 16 && c.x1 <= g.x1 + 16 && c.y0 >= g.y0 - 14 && c.y1 <= g.y1 + 10));
  const bogstaver = med.filter(c => c.y1 - c.y0 > 10).map(c => [c.x0, c.y0, c.x1, c.y1]);
  for (const c of med) for (const i of c.p) holdt[i] = 1;
  if (bogstaver.length < 2) return null;
  let areal = 0; for (const c of med) areal += c.p.length;
  for (const [x0, y0, x1, y1] of bogstaver) { // Hele feltet om bogstavet tegnes, så tynde streger som bollen over å kommer med. Aldrig højere end linjens højeste bogstav.
    const linje = Math.min(...bogstaver.filter(d => d[1] < y1 && d[3] > y0 && Math.abs(d[0] - x0) < 400).map(d => d[1])), top = Math.max(0, linje - 2, y0 - 16);
    for (let y = top; y <= Math.min(h - 1, y1 + 3); y++) for (let x = Math.max(0, x0 - 3); x <= Math.min(b - 1, x1 + 3); x++) { const i = y * b + x; ud[i] = 255 - Math.max(0, Math.min(255, (lum[i] - 100) * 255 / 110)); }
  }
  for (const c of med) for (const i of c.p) ud[i] = Math.min(ud[i], 255 - Math.max(0, Math.min(255, (lum[i] - 100) * 255 / 110)));
  const kasse = [Math.max(0, Math.min(...bogstaver.map(c => c[0])) - 20), Math.max(0, Math.min(...bogstaver.map(c => c[1])) - 24), Math.min(b, Math.max(...bogstaver.map(c => c[2])) + 20), Math.min(h, Math.max(...bogstaver.map(c => c[3])) + 24)];
  return { ud, holdt, areal, kasse };
}
/** Er det samme undertekst? Lidt støj fra billedet må ikke tælle som ny tekst. */
export function ens(a, b) {
  if (!a || !b || a.holdt.length !== b.holdt.length) return false; let faelles = 0;
  for (let i = 0; i < a.holdt.length; i++) faelles += a.holdt[i] & b.holdt[i];
  return faelles > .8 * Math.max(a.areal, b.areal);
}
