import { MARKETS } from '../public/markets.js';
// Hele ord i præcis de former, der står i listen. Bindestreg tæller som en del af ordet, så "NATO-landene" er ikke "NATO".
const clean = t => String(t).normalize('NFC').replace(/\u00ad/g, '').replace(/[\u2010\u2011]/g, '-').replace(/\s+/g, ' ');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function count(text) {
  const t = clean(text);
  return MARKETS.map(m => {
    const re = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...m.forms].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}-])`, 'giu');
    const found = [...t.matchAll(re)], at = found[0]?.index;
    return { id: m.id, n: found.length, hit: m.side === 'over' ? found.length > m.line : m.side === 'under' ? found.length < m.line : found.length > 0,
      ctx: found.length ? t.slice(Math.max(0, at - 35), at + found[0][0].length + 35) : '' };
  });
}
