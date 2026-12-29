import { BY_ID, TYPER } from './ord.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nr = n => Math.round(n).toLocaleString('da-DK');
const mem = {};
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat browsing */ } },
};
const FAELLES = /^(status|bord\?|qr\?)/; // Svar, der er ens for alle, sendes uden nøgle, så de kan mellemlagres.
export async function api(path, body) {
  let res, data; const token = store.get('fyr'), stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
  try {
    res = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', signal: stop.signal, headers: { ...(token && !FAELLES.test(path) && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
    data = await res.json();
  } catch { throw Object.assign(new Error('Ingen forbindelse. Prøv igen om lidt.'), { status: 0 }); } finally { clearTimeout(t); }
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Noget gik galt. Prøv igen.'), { status: res.status });
  return data;
}
// Mellemlagrede svar kan have et gammelt klokkeslæt. Det nyeste, vi har set, er altid det mest rigtige.
let skew = -Infinity;
export const stil = serverNow => { skew = Math.max(skew, serverNow - Date.now()); };
export const nu = () => Date.now() + (Number.isFinite(skew) ? skew : 0);
export const countdown = ms => {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = x => String(x).padStart(2, '0');
  return d ? `${d} d. ${h} t.` : `${h ? h + ':' : ''}${p(m)}:${p(s % 60)}`;
};
export const point = id => TYPER[BY_ID.get(id).type].point;
/** Point og træffere pr. gæst. Bedste først. */
export function stilling(players, hits) {
  const h = new Set(hits);
  return players.map(p => { const ramt = (p.picks ?? []).filter(id => h.has(id)); return { ...p, ramt, point: ramt.reduce((a, id) => a + point(id), 0) }; })
    .sort((a, b) => b.point - a.point || b.ramt.length - a.ramt.length || a.id - b.id);
}
/** Lige point giver samme plads: 1, 1, 3. */
export const plads = (rang, p) => rang.filter(x => x.point > p.point).length + 1;
/** Fisher-Yates, så alle ord har samme chance. */
export const bland = (l, r = Math.random) => { const ud = [...l]; for (let i = ud.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ud[i], ud[j]] = [ud[j], ud[i]]; } return ud; };
const TAL = ['', '', 'To', 'Tre', 'Fire', 'Fem', 'Seks', 'Syv', 'Otte', 'Ni', 'Ti'];
/** Aftenens to bedste fejlskud: det, flest troede på, og det, kun én turde. Bygger kun på bordets egne valg. */
export function fejlskud(players, hits) {
  const h = new Set(hits), n = new Map(); for (const p of players) for (const id of p.picks ?? []) if (!h.has(id)) n.set(id, [...n.get(id) ?? [], p.name]);
  const l = [...n].sort((a, b) => b[1].length - a[1].length || point(b[0]) - point(a[0])), f = l[0]?.[1].length > 1 ? l[0] : null, e = l.find(([id, x]) => x.length === 1 && point(id) === 10);
  return [f && `${TAL[f[1].length] ?? f[1].length} ventede på ${BY_ID.get(f[0]).name}. Det gjorde kongen ikke.`, e && players.length > 1 && `Kun ${e[1][0]} troede på ${BY_ID.get(e[0]).name}.`].filter(Boolean);
}
/** Flest fusere holder talen, men aldrig en vinder eller en tom kasse. Er der fulde kasser, vælges blandt dem, så talen har noget at tale om. Ved lighed: færrest point, så sidst ankommet. */
export function taber(rang) {
  const top = rang[0]?.point, fus = p => (p.picks?.length ?? 0) - p.ramt.length;
  const l = rang.filter(p => p.point < top && fus(p) > 0), fulde = l.filter(p => p.picks.length === 10);
  return (fulde.length ? fulde : l).sort((a, b) => fus(b) - fus(a) || a.point - b.point || b.id - a.id)[0] ?? null;
}
// Taberens nytårstale, bygget af ordene, der aldrig gik af. Ordene står i citation, så grammatikken holder.
export function tale(p) {
  const w = (p.picks ?? []).filter(id => !p.ramt.includes(id)).sort((a, b) => point(b) - point(a)).map(id => `»${BY_ID.get(id).name}«`);
  return [
    `Kære alle. Året går på hæld, og jeg står her, fordi jeg troede på ${w[0]}.`,
    w[1] && `Mange advarede mig. Men jeg så mod horisonten, og dér så jeg ${w[1]}.`,
    w[2] && `Vi må som folk turde tale om ${w[2]}. Kongen turde ikke.`,
    w[3] && `En særlig hilsen går i aften til ${w[3]}, hvor end I befinder jer i verden.`,
    w[4] && `Lad os derfor række hånden ud mod hinanden, og mod ${w[4]}.`,
    `Mit fyrværkeri blev til ${w.length} ${w.length === 1 ? 'fuser' : 'fusere'}. Gud bevare ${p.name}.`,
  ].filter(Boolean).join(' ');
}
