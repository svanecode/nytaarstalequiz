// Finalen på den fælles skærm. Først tælles bordets ord op, men de dyreste holdes tilbage. Så kommer vinderens kupon uden navn, ord for ord, og til sidst siger han navnet.
import { BY_ID } from './ord.js';
import { stilling } from './common.js';
const af = id => BY_ID.get(id), klem = (a, v, b) => Math.min(b, Math.max(a, v)), og = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} og ${l.at(-1)}`;

/** Forløbet som en liste af trin. Hvert trin er hele tilstanden på det sted, så man kan springe frit uden at tælle forkert. */
export function forloeb(players, hits) {
  const h = new Set(hits), hvem = id => players.filter(p => p.picks?.includes(id)), ramt = hits.filter(id => BY_ID.has(id) && hvem(id).length).sort((a, b) => af(a).point - af(b).point), rang = stilling(players, h), top = rang[0]?.point ?? 0, vindere = top ? rang.filter(p => p.point === top) : [];
  const trin = [], gemt = players.length < 2 ? ramt.length : ramt.length > 6 ? 3 : ramt.length > 2 ? 1 : 0, frem = ramt.slice(0, ramt.length - gemt), samlet = Math.max(0, frem.length - 16), takt = klem(1300, 26000 / Math.max(1, Math.min(frem.length, 17)), 2800);
  if (samlet) trin.push({ slags: 'ord', ms: 2600, ord: `${samlet} ord på én gang`, type: 'stjerne', point: 0, hvem: 'De billigste først', rang: stilling(players, frem.slice(0, samlet)) });
  frem.slice(samlet).forEach((id, i) => { const n = hvem(id).map(p => p.name); trin.push({ slags: 'ord', ms: takt, tempo: klem(1, 2600 / takt, 2), ord: af(id).name, type: af(id).type, point: af(id).point, hvem: `${af(id).point} point til ${n.length === players.length && n.length > 2 ? 'alle' : n.length > 4 ? `${n.slice(0, 3).join(', ')} og ${n.length - 3} til` : og(n)}`, rang: stilling(players, frem.slice(0, samlet + i + 1)) }); });
  if (vindere.length) {
    if (players.length > 1) trin.push({ slags: 'mellem', ms: 4200, gemt, delt: vindere.length > 1 ? vindere.length : 0 });
    const v = vindere[0], linjer = v.picks.map(af).filter(Boolean).sort((a, b) => a.point - b.point).map(m => ({ id: m.id, ord: m.name, type: m.type, point: h.has(m.id) ? m.point : 0 })); let sum = 0;
    if (vindere.length < 2) linjer.forEach((s, i) => { sum += s.point; trin.push({ slags: 'kupon', ms: s.point ? 2400 : 1300, linjer: linjer.slice(0, i + 1), sum, ny: s }); });
    trin.push({ slags: 'og', ms: 2600, flere: vindere.length > 1 });
    if (vindere.length > 1) trin.push({ slags: 'delt', ms: 5500, vindere, top }); // Ingen kupon vises alene, når flere har vundet.
  }
  trin.push({ slags: 'vinder', ms: 0, vindere, top, rang }); return trin;
}

/** Kører trinene i takt. vis(trin) tegner. Pause husker, hvor langt trinet var. */
export function finale(trin, vis) {
  let nr = -1, ur = null, start = 0, rest = 0; const sidste = trin.length - 1;
  const vent = ms => { start = performance.now(); rest = ms; ur = setTimeout(() => til(nr + 1), ms); };
  const til = i => { clearTimeout(ur); ur = null; nr = Math.min(i, sidste); vis(trin[nr]); if (nr < sidste) vent(trin[nr].ms); };
  return {
    get koerer() { return ur !== null; }, get faerdig() { return nr === sidste; },
    start() { til(0); }, naeste() { if (nr < sidste) til(nr + 1); }, slut() { til(sidste); },
    pause() { if (ur !== null) { clearTimeout(ur); ur = null; rest = Math.max(200, rest - performance.now() + start); } else if (nr < sidste) vent(rest); },
    stop() { clearTimeout(ur); ur = null; nr = sidste; },
  };
}
