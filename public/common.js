import { BY_ID } from './markets.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nr = n => Math.round(n).toLocaleString('da-DK');
export const od = n => n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mem = {};
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat browsing */ } },
};
export async function api(path, body, token = store.get('token')) {
  let res, data; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
  try {
    res = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', signal: stop.signal, headers: { ...(token && path !== 'status' && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
    data = await res.json();
  } catch { throw Object.assign(new Error('Ingen forbindelse. Prøv igen om lidt.'), { status: 0 }); } finally { clearTimeout(t); }
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Noget gik galt. Prøv igen.'), { status: res.status });
  return data;
}
export const countdown = ms => {
  if (ms <= 0) return 'Lukket';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = x => String(x).padStart(2, '0');
  return d ? `Lukker om ${d} d. ${h} t.` : `Lukker om ${h ? h + ':' : ''}${p(m)}:${p(s % 60)}`;
};
export const gain = (id, stake) => Math.round(stake * BY_ID.get(id).odds);
export const rank = ps => [...ps].sort((a, b) => b.score - a.score || b.hits - a.hits || a.id - b.id);
// Taberens nytårstale, bygget af de ord, kongen ikke sagde. Ordene står i citation, så grammatikken holder.
export function speech(p, hits) {
  const w = Object.entries(p.bets).filter(([id]) => !hits.includes(id) && BY_ID.has(id)).sort((a, b) => b[1] - a[1]).map(([id]) => `»${BY_ID.get(id).name}«`);
  if (!w.length) return `Kære alle. Jeg satsede ingenting og tabte alligevel. Det siger mere om mig end om kongen. Gud bevare ${p.name}.`;
  const l = [
    `Kære alle. Året går på hæld, og jeg står her, fordi jeg troede på ${w[0]}.`,
    w[1] && `Mange advarede mig. Men jeg så mod horisonten, og dér så jeg ${w[1]}.`,
    w[2] && `Vi må som folk turde tale om ${w[2]}. Kongen turde ikke.`,
    w[3] && `En særlig hilsen går i aften til ${w[3]}, hvor end I befinder jer i verden.`,
    w[4] && `Lad os derfor række hånden ud mod hinanden, og mod ${w[4]}.`,
    `Mine ${nr(Object.values(p.bets).reduce((a, b) => a + b, 0))} daler ser jeg aldrig igen. Gud bevare ${p.name}.`,
  ];
  return l.filter(Boolean).join(' ');
}
