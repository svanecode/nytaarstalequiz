import { ORD } from './ord.js';
// Hele ord i præcis de former, der står i listen. Bindestreg tæller som en del af ordet, så "NATO-landene" er ikke "NATO".
const clean = t => String(t).normalize('NFC').replace(/\u00ad/g, '').replace(/[\u2010\u2011]/g, '-').replace(/\s+/g, ' ');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = ORD.map(m => [m.id, new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...m.forms].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}-])`, 'iu')]);
/** Ord fundet i teksten, i den rækkefølge de bliver sagt. */
export function find(text) {
  const t = clean(text), out = [];
  for (const [id, re] of RE) { const m = re.exec(t); if (m) out.push({ id, at: m.index, ctx: t.slice(Math.max(0, m.index - 35), m.index + m[0].length + 35) }); }
  return out.sort((a, b) => a.at - b.at);
}
