const ro = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
/** Papirstumperne fra et kanonslag. Ét lærred øverst, aktivt i cirka tre sekunder. */
export function papir(canvas) {
  const g = canvas.getContext('2d');
  return (x, y, n = 150) => {
    if (ro.matches || document.hidden) return; const k = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; canvas.width = w * k; canvas.height = h * k; g.scale(k, k);
    const f = ['#ff532b', '#fff7e2', '#8ea2ff', '#ffbf25']; let s = performance.now();
    let d = Array.from({ length: n }, (_, i) => { const a = rnd(-2.7, -.45), v = rnd(7, 25); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, b: rnd(5, 15), l: rnd(4, 9), r: rnd(0, TAU), vr: rnd(-.25, .25), f: f[i % 4], fl: rnd(0, TAU) }; });
    requestAnimationFrame(function t(ts) { const q = Math.min(3, (ts - s) / 16.7 || 1); s = ts; g.clearRect(0, 0, w, h); d = d.filter(p => { p.vx *= .965 ** q; p.vy = p.vy * .965 ** q + .3 * q; p.x += (p.vx + Math.sin(p.fl += .1 * q) * .9) * q; p.y += p.vy * q; p.r += p.vr * q; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.fl * 1.4)); g.fillStyle = p.f; g.fillRect(-p.b / 2, -p.l / 2, p.b, p.l); g.restore(); return p.y < h + 20; }); if (d.length) requestAnimationFrame(t); else g.clearRect(0, 0, w, h); });
  };
}
