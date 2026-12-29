// Finalen: forløbet oven på gaden. Hver scene har en varighed og regnes ud fra showets egen tid, så pause, spring og langsomme maskiner ikke kan bringe den ud af takt.
import { BY_ID } from './ord.js';
import { stilling } from './common.js';
import { FARVE, blød, ud3, ro } from './gade.js';
import { lyd } from './lyd.js';
const klem = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const og = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' og ' + l.at(-1);
const del = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

/** meld({ scene, tekst }) kaldes ved hver ny scene, så siden kan vise knapper og tekst til skærmlæsere. */
export function finale(v, players, hits, meld) {
  const hvem = id => players.filter(p => p.picks?.includes(id)), rang = stilling(players, hits), topPoint = rang[0]?.point ?? 0, vindere = topPoint ? rang.filter(p => p.point === topPoint) : [];
  const alle = [...new Set(players.flatMap(p => p.picks ?? []))], ramt = hits.filter(id => alle.includes(id)).sort((a, b) => BY_ID.get(a).point - BY_ID.get(b).point), type = id => BY_ID.get(id).type, navn = id => BY_ID.get(id).name;
  const pts = new Map(players.map(p => [p.id, 0])), midt = () => (64 + v.tårnX - 62) / 2;
  let nr = -1, t = 0, koerer = false, kø = [], S = null, urMaal = 0; const scener = [];
  const efter = (s, f) => kø.push({ ved: t + s, f }), pan = x => (x / v.W * 2 - 1) * .7;

  function gem(id, hop = true) { // Lys i vinduet, point på huset, flag hos den, der fører.
    const k = type(id); for (const p of hvem(id)) { const h = v.husFor(p.id); pts.set(p.id, pts.get(p.id) + BY_ID.get(id).point); h.lyst.push(k); h.over = pts.get(p.id); if (hop) { h.hop = 1; h.hopFarve = FARVE[k]; } }
    const m = Math.max(...pts.values()); v.flag = new Set(m ? [...pts].filter(([, p]) => p === m).map(([i]) => i) : []); if (v.flag.size > 4) v.flag = new Set();
  }
  function navne(id, bred, s) { const l = hvem(id).map(p => p.name); for (let n = Math.min(l.length, 6); n > 0; n--) { const r = l.length - n, x = `${BY_ID.get(id).point} point til ${r ? `${l.slice(0, n).join(', ')} og ${r} til` : og(l.slice(0, n))}`; if (n === 1 || v.bredde(x, s, 'Tekst', 750) <= bred) return x; } return ''; }
  function fører() { const m = Math.max(0, ...pts.values()), l = players.filter(p => pts.get(p.id) === m); return !m ? '' : l.length > 2 ? `${l.length} deler føringen med ${m}.` : `${og(l.map(p => p.name))} fører med ${m}.`; }
  const ned = id => { const o = S.ord.find(o => o.id === id); hvem(id).forEach((p, i) => { const h = v.husFor(p.id); v.glød(o.x + (i % 5 - 2) * o.w * .12, o.y + 20, h.x + h.w / 2, h.top + 10, .55, FARVE[type(id)]); }); efter(.55, () => gem(id)); };

  // ---------- Scener ----------
  const kort = (stor, lille, sek = 1.8) => ({ id: 'kort', sek, tekst: stor, start() { this.l = typeof lille === 'function' ? lille() : lille; }, over(o) { const a = blød(t / .25) * blød((sek - t) / .25), y = 214; o.tekst(stor, midt(), y, 118, { op: a, max: v.tårnX - 140, vægt: 900 }); o.tekst(this.l, midt(), y + 58, 33, { op: a, font: 'Tekst', vægt: 650, max: v.tårnX - 140 }); } });
  const RÆKKER = { 1: [212], 2: [122, 278], 3: [84, 194, 304] };
  function salve(ids, sek) { // Et til tre ord ad gangen: stjernekastere skrives, raketter brister.
    const k = type(ids[0]), n = ids.length;
    return { id: 'ord', sek, ids, tekst: ids.map(id => `${navn(id)}: ${og(hvem(id).map(p => p.name))}`).join('. '),
      start() {
        this.ord = ids.map((id, i) => { const maks = { 1: 158, 2: 104, 3: 76 }[n], o = v.ord(navn(id), { type: k, måde: k === 'stjerne' ? 'skriv' : 'brist', x: 0, y: RÆKKER[n][i], maks, hold: sek - (k === 'stjerne' ? .55 : 1.5) - i * .16 }), fri = (v.tårnX - 126 - o.w) / 2; o.id = id; o.x = midt() + (n === 1 ? 0 : [-.55, .6, -.1][i] * Math.min(fri, 260)); return o; });
        this.navne = ids.map(id => navne(id, v.tårnX - 180, n === 3 ? 27 : 32));
        this.ord.forEach((o, i) => { const id = ids[i], d = i * .22;
          if (k === 'stjerne') { efter(d + .05, () => { v.tænd(o); lyd.sprut(pan(o.x)); }); efter(d + .85, () => ned(id)); }
          else { const fra = hvem(id).slice(0, 5); fra.forEach((p, j) => efter(d + j * .04, () => { const h = v.husFor(p.id); v.raket(h.x + h.w / 2, h.spids, o.x + (j - (fra.length - 1) / 2) * 12, o.y, .85, 'raket', j ? null : () => { v.tænd(o); lyd.brag(0, pan(o.x)); lyd.kras(.35, pan(o.x), .3); }); })); efter(d, () => lyd.fløjt(.85, pan(o.x))); efter(d + 1.35, () => ned(id)); }
        });
      },
      over(o) { this.ord.forEach((w, i) => { if (!w.tændt) return; const a = blød((w.t - .55) / .3) * (w.slipt ? 1 - w.tSlip * 3 : 1), s = n === 3 ? 27 : n === 2 ? 30 : 36, b = v.bredde(this.navne[i], s, 'Tekst', 750) / 2, x = Math.max(64 + b, Math.min(v.tårnX - 60 - b, w.x)); o.tekst(this.navne[i], x, w.y + w.s * .42 + s * 1.05, s, { op: a, font: 'Tekst', vægt: 750 }); }); },
      slut() { this.ord.forEach(v.slip); } };
  }
  function kanon(id, sek) { // Mørke, en lunte, to sekunders stilhed. Så braget.
    const T = 1.9; return { id: 'kanon', sek, ids: [id], tekst: `Kanonslag. ${navn(id)}: ${og(hvem(id).map(p => p.name))}. Skål!`,
      start() {
        const o = v.ord(navn(id), { type: 'kanon', måde: 'smæld', x: midt(), y: 142, maks: 196, hold: sek - T - .5 }); o.id = id; this.ord = [o]; this.navne = navne(id, v.tårnX - 160, 40);
        lyd.sprut(0, .12); efter(.9, () => lyd.sprut(0, .16));
        efter(T, () => { v.moerk = 0; v.tænd(o); v.ryst = ro.matches ? 0 : 10; v.blink(.95, o.x, o.y, 'kanon'); v.brist(o.x, o.y, 420, 1150, ['kanon', 'stjerne', 'kanon', 'glo'], 2.8, 2.6); v.brist(o.x, o.y, 220, 720, ['raket', 'kold'], 2, 2); v.puf(o.x - 160, 230, 130); v.puf(o.x + 170, 210, 140); lyd.brag(1); lyd.kras(.7, 0, .5); });
        efter(T + .75, () => ned(id)); if (sek > 6) for (const [d, x] of [[1.7, .2], [2.15, .78], [2.6, .5]]) efter(T + d, () => { v.brist(v.W * x, 120, 150, 560, ['stjerne', 'glo'], 2.2); v.blink(.4, v.W * x, 120, 'stjerne'); lyd.brag(.25, x - .5); lyd.kras(.4, x - .5, .2); });
      },
      frame() { if (t < T) v.moerk = .74 * blød(t / .5); },
      over(o) {
        const [w] = this.ord; if (t < T && !ro.matches) { const g = o.g, p = klem(t / T), x = midt(), L = 230, X = x + L - L * 2 * p; g.strokeStyle = '#8c7b5e'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, 210); g.lineTo(x - L, 210); g.stroke(); stjernegnist(g, X, 210); }
        if (t < T) return; const q = t - T, a = blød((q - .5) / .25) * klem((sek - t) / .4), y = w.y + w.s * .42 + 42; o.tekst(this.navne, midt(), y, 40, { op: a, font: 'Tekst', vægt: 750 });
        const s = klem((q - 1.15) / .22); if (s > 0) o.tekst('SKÅL!', midt(), y + 106, 112, { skala: ro.matches ? 1 : 1 + (1 - ud3(s)) * .7, op: s * klem((sek - t) / .4), farve: FARVE.stjerne, vægt: 900 });
      }, slut() { v.moerk = 0; this.ord.forEach(v.slip); } };
  }
  function stjernegnist(g, x, y) { const n = Math.floor(t * 40); for (let i = 0; i < 9; i++) { const a = Math.sin(i * 77 + n * 3.1) * 3.14, r = 14 + (i * 11 + n * 7) % 48; g.strokeStyle = i % 2 ? '#fff3c4' : '#ffb347'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } }
  // Tolv slag. For hvert slag slukkes et hus nedefra. Den sidste med lys har vundet.
  const andre = rang.filter(p => !vindere.includes(p)).reverse(), slagtid = Array.from({ length: 12 }, (_, i) => 2 + i * .55 + (i > 8 ? (i - 8) * .2 : 0) + (i > 10 ? .4 : 0)), iSlag = andre.map((_, i) => andre.length < 11 ? 10 - Math.round((andre.length - 1 - i) * Math.min(2.5, 9 / Math.max(1, andre.length - 1))) : Math.floor(i * 11 / andre.length));
  const midnat = { id: 'midnat', sek: slagtid[11] + .02, tekst: 'Rådhusuret slår tolv. Den sidste med lys i vinduerne har vundet.',
    start() { this.n = 0; this.ude = new Map(); slagtid.forEach((s, i) => efter(s, () => { lyd.klokke(i === 11 ? .42 : .3); v.slag = 1; this.n = i + 1; andre.forEach((p, j) => { if (iSlag[j] === i) { v.husFor(p.id).slukket = true; this.ude.set(p.id, t); } }); })); },
    frame() { v.moerk = .3 * blød(t / 1.2); v.flag = new Set(); },
    over(o) {
      const a = blød(t / .3) * klem((slagtid[0] + .9 - t) / .4), B = v.tårnX - 140; o.tekst('Rådhusuret slår tolv', midt(), 200, 112, { op: a, max: B, vægt: 900 }); o.tekst('Den sidste med lys i vinduerne har vundet.', midt(), 256, 33, { op: a, font: 'Tekst', vægt: 650 });
      if (this.n) o.tekst(`${this.n}`, v.tårnX, v.bund - 206, 48, { vægt: 900, farve: FARVE.stjerne }); if (t < slagtid[0] + 1) return;
      const n = players.length - this.ude.size, ind = klem((t - slagtid[0] - 1) / .3); if (n > Math.max(4, vindere.length) && this.n < 9) return o.tekst(`${n} har stadig lys`, midt(), 225, 100, { op: ind, max: B, vægt: 900 });
      const sidste = [...vindere, ...[...andre].reverse()].slice(0, 4).sort((x, y) => x.name.localeCompare(y.name, 'da')), hh = Math.min(86, 330 / sidste.length);
      sidste.forEach((p, i) => { const u = this.ude.get(p.id), q = u == null ? 0 : klem((t - u) / .35); o.tekst(p.name, midt(), 246 - (sidste.length - 1) * hh / 2 + i * hh + q * 8, hh * .92, { op: ind * (1 - q * .72), farve: q ? '#8b8f9a' : '#fff', max: B, vægt: 900 }); });
    }, slut() { v.moerk = 0; andre.forEach(p => { v.husFor(p.id).slukket = true; }); } };

  const vinder = { id: 'vinder', sek: Infinity, tekst: vindere.length ? `${og(vindere.map(p => p.name))} vinder med ${topPoint} point` : 'Ikke ét ord gik af',
    start() {
      v.ur = urMaal = 1440; const n = vindere.length, x = midt(); this.næste = 9; if (!n) return;
      const l = n > 3 ? ['Delt sejr'] : vindere.map(p => p.name), y = { 1: [150], 2: [80, 182], 3: [62, 134, 206] }[l.length];
      this.ord = l.map((s, i) => v.ord(s, { type: 'stjerne', måde: 'smæld', x, y: y[i], maks: { 1: 200, 2: 106, 3: 76 }[l.length], hold: Infinity })); v.flag = new Set(vindere.map(p => p.id));
      const huse = vindere.map(p => v.husFor(p.id)), midter = i => { const h = huse[i % huse.length]; return [h.x + h.w / 2, h.spids]; };
      this.ord.forEach(v.tænd); v.ryst = ro.matches ? 0 : 9; v.blink(.9, x, 190, 'stjerne'); lyd.brag(1); lyd.kras(.8, 0, .3); v.brist(x, 170, 420, 1150, ['stjerne', 'kanon', 'glo'], 2.8, 2.6); v.brist(x, 170, 160, 640, ['raket'], 2);
      for (let i = 0; i < 20; i++) efter(.7 + i * .27 + (i > 14 ? -.05 * (i - 14) : 0), () => { const [hx, hy] = midter(i), s = Math.sin(i * .9), tx = Math.max(90, Math.min(v.W - 90, hx + s * 470)), ty = 90 + (i * 53) % 130, f = ['raket', 'stjerne', 'kold', 'groen', 'kanon'][i % 5]; lyd.fløjt(.55, pan(tx)); v.raket(hx, hy, tx, ty, .6, f, (a, b) => { v.brist(a, b, 120, 500, [f, f, 'glo'], 1.8); v.blink(.38, a, b, f); lyd.brag(.1, pan(a)); if (i % 3 === 0) lyd.kras(.35, pan(a), .15); }); });
      efter(6.9, () => { for (const k of [.12, .4, .68]) v.brist(v.W * k, 110, 260, 800, ['stjerne', 'glo'], 2.9, 2.4); v.blink(.8, x, 120, 'stjerne'); v.ryst = ro.matches ? 0 : 6; lyd.brag(.8); lyd.kras(.9, 0, .4); });
    },
    frame() { if (vindere.length && t > this.næste) { this.næste = t + 3.4; const x = 120 + Math.random() * (v.W - 240); lyd.fløjt(.7, pan(x)); v.raket(x, v.bund - 150, x + 20, 90 + Math.random() * 60, .8, 'glo', (a, b) => { v.brist(a, b, 90, 420, ['stjerne', 'glo'], 1.9); v.blink(.3, a, b, 'stjerne'); lyd.brag(0, pan(a)); }); } },
    over(o) {
      const B = v.tårnX - 140; if (!vindere.length) { const a = blød(t / .3); o.tekst('Ikke ét ord gik af', midt(), 200, 118, { op: a, max: B, vægt: 900 }); o.tekst('Hele gaden er mørk. Kongen vandt.', midt(), 258, 34, { op: a, font: 'Tekst', vægt: 650 }); return; }
      const w = this.ord.at(-1); o.tekst(vindere.length > 3 ? `${vindere.length} gæster med ${topPoint} point` : `${topPoint} point${vindere.length > 1 ? ' til hver' : ' og aftenens bedste ord'}`, midt(), w.y + w.s * .42 + 44, 40, { op: blød((t - .8) / .3), font: 'Tekst', vægt: 750, max: B });
    }, slut() { this.ord?.forEach(v.slip); } };

  // ---------- Program ----------
  const st = k => ramt.filter(x => type(x) === k), pr = (n, a, b) => n <= a ? 1 : n <= b ? 2 : 3, budget = (n, sek, loft, gulv) => Math.max(gulv, Math.min(sek, loft / Math.max(1, n)));
  scener.push({ id: 'lunte', sek: 2.5, tekst: 'Lunten er tændt', start() { v.lunteTid = 0; lyd.sprut(-.6, .22); efter(1, () => lyd.sprut(0, .22)); efter(1.9, () => lyd.sprut(.4, .24)); }, frame() { v.lunteTid = t / 2.4; }, slut() { v.lunteTid = null; } });
  if (!ramt.length) scener.push(kort('Pfff', 'Lunten virkede. Resten gjorde ikke.', 3.4));
  { const s = st('stjerne'), l = del(s, pr(s.length, 4, 8)); if (l.length) scener.push(kort('Først stjernekasterne', 'To eller tre point stykket. Kan holdes i hånden.'), ...l.map(x => salve(x, budget(l.length, x.length > 1 ? 2.8 : 2.4, 10, 2.2)))); }
  { const s = st('raket'), l = del(s, pr(s.length, 3, 6)); if (l.length) scener.push(kort('Så raketterne', () => fører() || 'Nu begynder det at give noget.'), ...l.map(x => salve(x, budget(l.length, x.length > 1 ? 4 : 3.7, 12, 3.3)))); }
  { const k = st('kanon'), n = Math.max(0, k.length - 3); if (k.length) scener.push(kort(k.length === 1 ? 'Så er der ét kanonslag' : 'Så er det kanonslagene', `${k.length > 1 ? 'Fra 15 point og op' : `${BY_ID.get(k[0]).point} point`}. Tag hunden ind.`, 2.5), ...del(k.slice(0, n), 3).map(x => salve(x, 4.4)), ...k.slice(n).map((x, i, a) => kanon(x, a.length > 1 && i < a.length - 1 ? 5 : 6.8))); else if (ramt.length) scener.push(kort('Ingen kanonslag gik af', 'Hunden siger tak.', 2.2)); }
  if (vindere.length && players.length > 1) scener.push(midnat); scener.push(vinder);
  const iv = scener.indexOf(vinder), skud = scener.filter(s => s.ids).length, rækkefølge = scener.flatMap(s => s.ids ?? []); let brugt = 0;

  function skift(til) {
    S?.slut?.(); kø = []; nr = til; S = scener[nr]; t = 0; if (S.ids) urMaal = 1380 + 55 * ++brugt / skud; if (S.id === 'midnat') urMaal = 1440; S.start?.(); meld?.({ scene: S.id, tekst: S.tekst });
  }
  // Springes en scene over, før gnisterne nåede ned, tælles dens point med alligevel.
  const facit = (p, id) => rækkefølge.slice(0, rækkefølge.indexOf(id) + 1).filter(x => p.picks?.includes(x)).length;
  const gør = () => S?.ids?.forEach(id => { const p = hvem(id)[0]; if (v.husFor(p.id).lyst.length < facit(p, id)) gem(id, false); });
  const api = {
    get scene() { return S?.id ?? 'klar'; }, get tid() { return t; }, get koerer() { return koerer; }, scener, vindere, længde: scener.slice(0, iv).reduce((a, s) => a + s.sek, 0),
    klar() { S = null; nr = -1; kø = []; brugt = 0; koerer = false; v.ryd(); v.flag = new Set(); for (const p of players) { pts.set(p.id, 0); Object.assign(v.husFor(p.id), { lyst: [], over: null, hop: 0 }); } const d = new Date(); urMaal = v.ur = (d.getHours() * 60 + d.getMinutes()) % 1380; meld?.({ scene: 'klar', tekst: '' }); },
    go() { koerer = true; urMaal = 1380; for (const p of players) v.husFor(p.id).over = 0; skift(0); },
    pause() { koerer = !koerer; koerer ? lyd.fortsaet() : lyd.pause(); },
    næste() { if (S && S.sek !== Infinity) { gør(); skift(nr + 1); } },
    slut() { if (!S || nr >= iv) return; if (!koerer) api.pause(); gør(); S.slut?.(); while (++nr < iv) { S = scener[nr]; gør(); } S = null; v.ryd(); v.lunteTid = null; for (const p of andre) v.husFor(p.id).slukket = true; skift(iv); },
    skridt(d) { if (koerer) { t += d; const nu = kø.filter(k => k.ved <= t); kø = kø.filter(k => k.ved > t); nu.forEach(k => k.f()); S.frame?.(d); if (t >= S.sek) skift(nr + 1); v.ur += (urMaal - v.ur) * (1 - Math.exp(-d * 1.6)); v.skridt(d); } else if (!S) v.skridt(d); },
    over(o) {
      S?.over?.(o); if (v.navne || !S || !['kort', 'ord', 'kanon'].includes(S.id)) return; // Er husene for smalle til navne, står de tre forreste på gaden.
      const l = players.map(p => [pts.get(p.id), p.name]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 3); if (l.length) o.tekst('Forrest ligger ' + og(l.map(([p, n]) => `${n} med ${p}`)), v.W / 2, v.bund + 52, 34, { font: 'Tekst', vægt: 700, max: v.W - 128 });
    },
  };
  return api;
}
