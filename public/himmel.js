// Nattehimlen: fyrværkeri på et lærred bag siden. Tegner kun, når noget er i luften.
const FARVER = { stjerne: ['#ffd76a', '#fff3c4'], raket: ['#ff5d73', '#ffb3a8', '#ffd76a'], kanon: ['#ffffff', '#8fd3ff', '#ff5d73', '#ffd76a', '#b79bff'] };
const STR = { stjerne: { n: 34, v: 2.2, liv: 60 }, raket: { n: 90, v: 4.4, liv: 85 }, kanon: { n: 210, v: 7.4, liv: 120 } };
const ro = matchMedia('(prefers-reduced-motion: reduce)');
export function himmel(canvas) {
  const g = canvas.getContext('2d'); let dele = [], op = [], w = 0, h = 0, k = 1, i = 0, sidst = 0;
  const fit = () => { k = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; canvas.width = w * k; canvas.height = h * k; };
  addEventListener('resize', fit); fit();
  const spring = (x, y, type) => {
    const s = STR[type], f = FARVER[type], z = Math.min(1.5, Math.max(.8, w / 700));
    for (let j = 0; j < s.n; j++) { const a = Math.random() * 6.283, v = s.v * z * (.25 + .75 * Math.sqrt(Math.random())); dele.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, liv: s.liv * (.6 + Math.random() * .5), f: f[j % f.length], r: type === 'kanon' ? 2.6 : 2 }); }
    if (dele.length > 1500) dele = dele.slice(-1500);
  };
  const tegn = ts => {
    const d = Math.min(3, (ts - sidst) / 16.7 || 1); sidst = ts;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round';
    op = op.filter(r => { r.y -= r.v * d; g.strokeStyle = '#ffe9a8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x, r.y + 26); g.stroke(); if (r.y <= r.top) { spring(r.x, r.y, r.type); return false; } return true; });
    dele = dele.filter(p => { p.t += d; p.vx *= .975 ** d; p.vy = p.vy * .975 ** d + .045 * d; const x = p.x, y = p.y; p.x += p.vx * d; p.y += p.vy * d; g.globalAlpha = Math.max(0, 1 - p.t / p.liv); g.strokeStyle = p.f; g.lineWidth = p.r; g.beginPath(); g.moveTo(x - p.vx * 1.6, y - p.vy * 1.6); g.lineTo(p.x, p.y); g.stroke(); return p.t < p.liv; });
    g.globalAlpha = 1; i = op.length || dele.length ? requestAnimationFrame(tegn) : 0;
  };
  return type => {
    if (ro.matches || document.hidden) return;
    op.push({ x: w * (.18 + Math.random() * .64), y: h, top: h * (.14 + Math.random() * .22), v: h / 42, type });
    if (!i) { sidst = performance.now(); i = requestAnimationFrame(tegn); }
  };
}
