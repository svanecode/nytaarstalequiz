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
/** Flest fusere holder talen, men aldrig en vinder. Ved lighed: færrest point, så sidst ankommet. */
export function taber(rang) {
  const top = rang[0]?.point;
  return rang.filter(p => p.point < top).sort((a, b) => a.ramt.length - b.ramt.length || a.point - b.point || b.id - a.id)[0] ?? null;
}
// Taberens nytårstale, bygget af ordene, der aldrig gik af. Ordene står i citation, så grammatikken holder.
export function tale(p) {
  const w = (p.picks ?? []).filter(id => !p.ramt.includes(id)).sort((a, b) => point(b) - point(a)).map(id => `»${BY_ID.get(id).name}«`);
  if (!w.length) return `Kære alle. Jeg pakkede ikke min kasse og står her alligevel. Det siger mere om mig end om kongen. Gud bevare ${p.name}.`;
  return [
    `Kære alle. Året går på hæld, og jeg står her, fordi jeg troede på ${w[0]}.`,
    w[1] && `Mange advarede mig. Men jeg så mod horisonten, og dér så jeg ${w[1]}.`,
    w[2] && `Vi må som folk turde tale om ${w[2]}. Kongen turde ikke.`,
    w[3] && `En særlig hilsen går i aften til ${w[3]}, hvor end I befinder jer i verden.`,
    w[4] && `Lad os derfor række hånden ud mod hinanden, og mod ${w[4]}.`,
    `Mit fyrværkeri blev til ${w.length} ${w.length === 1 ? 'fuser' : 'fusere'}. Gud bevare ${p.name}.`,
  ].filter(Boolean).join(' ');
}
