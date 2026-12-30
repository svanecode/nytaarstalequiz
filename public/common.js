import { BY_ID } from './ord.js';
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
/** Tæller, at en side blev åbnet. Uden navn, nøgle eller cookie, og slet ikke, hvis browseren har bedt om fred. */
export const talt = side => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  let fra = new URLSearchParams(location.search).get('fra') ?? ''; try { fra ||= document.referrer && new URL(document.referrer).host; } catch { /* ukendt */ } if (fra === location.host) fra = '';
  setTimeout(() => fetch('/api/besoeg', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ side, fra }) }).catch(() => {}), 1500);
};
// Mellemlagrede svar kan have et gammelt klokkeslæt. Det nyeste, vi har set, er altid det mest rigtige.
let skew = -Infinity;
export const stil = serverNow => { skew = Math.max(skew, serverNow - Date.now()); };
export const nu = () => Date.now() + (Number.isFinite(skew) ? skew : 0);
/** Resultatet er lovet et minut efter kongens sidste ord. Sekunder tilbage, aldrig under nul. */
export const MINUT = 60000, tilbage = (slut, n) => Math.max(0, Math.min(60, Math.ceil((slut + MINUT - n) / 1000)));
export const snart = (slut, n) => { const s = tilbage(slut, n); return s ? `om ${s} ${s === 1 ? 'sekund' : 'sekunder'}` : 'hvert øjeblik'; };
export const countdown = ms => {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = x => String(x).padStart(2, '0');
  return d ? `${d} d. ${h} t.` : `${h ? h + ':' : ''}${p(m)}:${p(s % 60)}`;
};
export const point = id => BY_ID.get(id).point;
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
/** Hvem fører lige nu? */
export function foerer(rang, mig) {
  const m = rang[0]?.point; if (!m) return ''; const l = rang.filter(p => p.point === m), n = l.map(p => p.id === mig ? 'du' : p.name).sort((a, b) => (b === 'du') - (a === 'du')), t = n.length > 3 ? `${n.length} deler føringen` : `${n.length > 1 ? `${n.slice(0, -1).join(', ')} og ${n.at(-1)}` : n[0]} fører`;
  const jeg = mig === undefined ? null : rang.find(p => p.id === mig), to = rang.find(p => p.point < m), efter = !jeg ? '' : jeg.point < m ? `. Du er ${m - jeg.point} efter` : l.length === 1 && to ? `. ${to.name} er ${m - to.point} efter` : '';
  return `${t[0].toUpperCase()}${t.slice(1)} med ${m}${efter}`;
}
