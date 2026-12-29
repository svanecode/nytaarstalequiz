// Al lyd laves i browseren. Intet lyder før lyd.start(), som skal kaldes fra et klik.
let ctx, ud, sus, buffere;
const stoej = (sek, f) => { const n = ctx.sampleRate * sek | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = f(i / n, i); return b; };
const r = () => Math.random() * 2 - 1;
function spil(buf, { gain = 1, type = 'lowpass', fra = 2000, til = fra, q = .7, vent = 0, rate = 1, pan = 0 } = {}) {
  const t = ctx.currentTime + vent, k = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
  k.buffer = buf; k.playbackRate.value = rate; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(fra, t); f.frequency.exponentialRampToValueAtTime(til, t + buf.duration / rate);
  g.gain.value = gain; p.pan.value = pan; k.connect(f).connect(g).connect(p); p.connect(ud); p.connect(sus); k.start(t);
}
function tone(fra, til, sek, gain, { vent = 0, form = 'sine', ind = .005, pan = 0 } = {}) {
  const t = ctx.currentTime + vent, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = form; o.frequency.setValueAtTime(fra, t); o.frequency.exponentialRampToValueAtTime(til, t + sek);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + ind); g.gain.exponentialRampToValueAtTime(0.0001, t + sek); p.pan.value = pan; o.connect(g).connect(p); p.connect(ud); p.connect(sus); o.start(t); o.stop(t + sek + .05);
}
const naar = f => (...a) => { if (ctx) f(...a); };
export const lyd = {
  start() {
    if (ctx) { ctx.resume(); return; }
    const K = window.AudioContext ?? window.webkitAudioContext; if (!K) return; ctx = new K(); ctx.resume();
    const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 7; komp.connect(ctx.destination); ud = ctx.createGain(); ud.gain.value = .85; ud.connect(komp);
    // Ekko mellem husene: et kort, mørkt efterslag og et enkelt kast fra den anden side af gaden.
    sus = ctx.createGain(); sus.gain.value = .3; const rum = ctx.createConvolver(), dæmp = ctx.createBiquadFilter(); rum.buffer = stoej(1.3, t => r() * (1 - t) ** 3.2 * (t > .16 && t < .19 ? 2.4 : 1)); dæmp.type = 'lowpass'; dæmp.frequency.value = 1500; sus.connect(rum).connect(dæmp).connect(komp);
    let tik = 0; buffere = {
      brag: stoej(1.8, t => r() * (1 - t) ** 5), knald: stoej(.35, t => r() * (1 - t) ** 6),
      kras: stoej(1.5, t => { if (Math.random() < .0016 * (1 - t)) tik = 1; tik *= .985; return r() * tik; }),
      sprut: stoej(1.3, t => { if (Math.random() < .004) tik = 1; tik *= .994; return r() * (.16 + tik * .7) * Math.min(1, t * 8, (1 - t) * 4); }),
      pfft: stoej(.95, t => r() * Math.min(1, t * 20) * (1 - t) ** 1.4 * (.35 + .65 * (Math.sin(t * 90 + Math.sin(t * 31) * 4) > -.2))),
    };
  },
  pause: naar(() => ctx.suspend()), fortsaet: naar(() => ctx.resume()),
  sprut: naar((pan = 0, gain = .3) => spil(buffere.sprut, { gain, type: 'highpass', fra: 3200, rate: .9 + Math.random() * .3, pan })),
  fløjt: naar((sek = .85, pan = 0) => { tone(700 + Math.random() * 300, 2500 + Math.random() * 500, sek, .05, { ind: .1, pan }); spil(buffere.pfft, { gain: .16, type: 'bandpass', fra: 900, til: 3000, pan }); }),
  brag: naar((stor = 0, pan = 0, vent = 0) => { // 0 er en raket, 1 er et kanonslag
    spil(buffere.knald, { gain: .5 + stor * .5, fra: 5000, til: 500, vent, pan }); spil(buffere.brag, { gain: .55 + stor * .75, fra: 900 - stor * 350, til: 70, rate: 1.25 - stor * .55, vent, pan }); tone(120 - stor * 35, 32, .35 + stor * .75, .5 + stor * .4, { vent, pan });
  }),
  kras: naar((gain = .5, pan = 0, vent = 0) => spil(buffere.kras, { gain, type: 'highpass', fra: 2200, vent, pan })),
  fuser: naar(pan => { spil(buffere.pfft, { gain: .5, type: 'bandpass', fra: 2600, til: 350, q: 1.1, pan }); tone(520, 95, .5, .07, { vent: .45, form: 'triangle', pan }); spil(buffere.knald, { gain: .3, fra: 260, til: 90, vent: 1.0, pan }); }),
  klokke: naar((g = .3) => { for (const [f, v, s] of [[.5, .55, 3.6], [1, 1, 2.8], [1.19, .5, 2.1], [1.5, .3, 1.7], [2, .5, 1.3], [2.74, .22, .7], [4.1, .1, .35]]) tone(196 * f, 196 * f * .999, s, g * v); }),
  tik: naar(() => spil(buffere.knald, { gain: .12, type: 'bandpass', fra: 1800, rate: 3 })),
};
