// Gæstens ti ord er en kupon. Det dyreste står øverst og er det, gæsten satser på.
import { ORD, BY_ID, ANTAL } from './ord.js';
import { bland } from './common.js';

/** Det ord, gæsten satser på: det dyreste på kuponen. Ord om krig, sygdom og døde springes over, hvis der er andre. Ved lige mange point gælder det, der blev valgt først. */
export function satser(picks) {
  const l = picks.filter(id => BY_ID.has(id)), k = l.filter(id => !BY_ID.get(id).alvor), dyrest = (a, b) => BY_ID.get(b).point > BY_ID.get(a).point ? b : a; return l.length ? (k.length ? k : l).reduce(dyrest) : null;
}
/** Ét ord fra hver gæst, der er klar, de billigste først. Resten er hemmeligt til kl. 18. */
export const satsninger = gaester => gaester.filter(g => g.picks.length === ANTAL).map(g => ({ gaest: g.id, id: satser(g.picks) })).filter(s => s.id).sort((a, b) => BY_ID.get(a.id).point - BY_ID.get(b.id).point);
/** Vælger resten for gæsten: fire sikre, fire midt imellem og to vilde. */
export function resten(picks) {
  const ud = [...picks], tag = (t, n) => { for (const m of bland(ORD.filter(m => m.type === t && !ud.includes(m.id)))) if (ud.length < ANTAL && ud.filter(id => BY_ID.get(id).type === t).length < n) ud.push(m.id); };
  tag('stjerne', 4); tag('raket', 4); tag('kanon', 2); tag('stjerne', ANTAL); return ud;
}
