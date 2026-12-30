import { ORD } from './ord.js';
// Hele ord i præcis de former, der står i listen. Bindestreg tæller som en del af ordet, så "NATO-landene" er ikke "NATO".
const clean = t => String(t).normalize('NFC').replace(/\u00ad/g, '').replace(/[\u2010\u2011]/g, '-').replace(/\s+/g, ' ');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = ORD.map(m => [m.id, new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...m.forms].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}-])`, 'giu')]);
/** Ord fundet i teksten, i den rækkefølge de bliver sagt. Et ord inde i et længere navn tæller ikke: »Novo Nordisk« er ikke »nordisk«. */
export function find(text) {
  const t = clean(text), alle = RE.flatMap(([id, re]) => [...t.matchAll(re)].map(m => ({ id, at: m.index, til: m.index + m[0].length }))), lange = alle.filter(m => /\s/.test(t.slice(m.at, m.til))), set = new Set();
  return alle.sort((a, b) => a.at - b.at).filter(m => !set.has(m.id) && !lange.some(l => l.at <= m.at && l.til >= m.til && l.til - l.at > m.til - m.at) && set.add(m.id))
    .map(m => ({ id: m.id, at: m.at, ctx: t.slice(Math.max(0, m.at - 35), m.til + 35) }));
}
