// Al lyd laves i browseren. Intet lyder før lyd.start(), som skal kaldes fra et klik.
let ctx, ud, stoej;
function tone(fra, til, sek, gain, { vent = 0, form = 'sine', ind = .005 } = {}) {
  const t = ctx.currentTime + vent, o = ctx.createOscillator(), g = ctx.createGain(); o.type = form; o.frequency.setValueAtTime(fra, t); o.frequency.exponentialRampToValueAtTime(til, t + sek);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + ind); g.gain.exponentialRampToValueAtTime(.0001, t + sek); o.connect(g).connect(ud); o.start(t); o.stop(t + sek + .05);
}
function sus(sek, gain, fra, til, { vent = 0, type = 'bandpass' } = {}) {
  const t = ctx.currentTime + vent, k = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); k.buffer = stoej; k.loop = true; f.type = type; f.frequency.setValueAtTime(fra, t); f.frequency.exponentialRampToValueAtTime(til, t + sek);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + sek); k.connect(f).connect(g).connect(ud); k.start(t, Math.random()); k.stop(t + sek + .05);
}
const pauke = (f, gain, vent = 0) => { tone(f * 1.25, f, .9, gain, { vent }); tone(f * 2.4, f * 1.5, .25, gain * .3, { vent }); sus(.06, gain * .35, 900, 300, { vent }); };
const naar = f => (...a) => { if (ctx) f(...a); };
export const lyd = {
  start() {
    if (ctx) { ctx.resume(); return; } const K = window.AudioContext ?? window.webkitAudioContext; if (!K) return; ctx = new K(); ctx.resume();
    const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 7; komp.connect(ctx.destination); ud = ctx.createGain(); ud.gain.value = .8; ud.connect(komp);
    stoej = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = stoej.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  pause: naar(() => ctx.suspend()), fortsaet: naar(() => ctx.resume()),
  /** Båndet ruller ud, og pauken slår. Jo dyrere ord, jo dybere og kraftigere. */
  ord: naar(p => { sus(.5, .05, 1200, 3600); pauke(p < 4 ? 130 : p < 15 ? 98 : 65, p < 4 ? .3 : p < 15 ? .45 : .7, .35); if (p >= 15) { pauke(65, .6, .6); tone(784, 784, 1.6, .08, { vent: .6, form: 'triangle' }); } }),
  fuser: naar(() => sus(.09, .07, 500, 250)),
  hvirvel: naar(sek => { for (let t = 0, i = 0; t < sek; t += .055, i++) sus(.07, .03 + .16 * (t / sek) ** 2, 420 + i % 2 * 90, 260, { vent: t }); }),
  sejr: naar(() => { pauke(65, .8); for (const [f, v, s] of [[262, 0, .25], [330, .16, .25], [392, .32, .3], [523, .5, 1.8], [392, .5, 1.8], [330, .5, 1.8]]) { tone(f, f, s, .13, { vent: v, form: 'triangle', ind: .02 }); tone(f * 2, f * 2, s, .03, { vent: v, form: 'sawtooth', ind: .03 }); } pauke(131, .4, .5); }),
};
