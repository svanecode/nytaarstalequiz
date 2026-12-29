import { MARKETS, BY_ID } from './markets.js';
import { $, esc, nr, od, api, countdown, gain, rank, speech } from './common.js';
const main = $('#main'), styr = $('#styr'), query = new URLSearchParams(location.search), code = query.get('b'), demo = query.has('demo');
let t, step = -1, order = [], timer, running = false, skew = 0, qr = '', seen = null;
const board = (score, up = []) => `<h2>Stillingen</h2><ol class="rang">${rank(t.players.map(p => ({ ...p, score: score[p.id] ?? 0, hits: 0 }))).slice(0, 14).map((p, i) => `<li class="${up.includes(p.id) ? 'op' : ''}"><span>${i + 1}</span><span>${esc(p.name)}</span><b>${nr(p.score)}</b></li>`).join('')}</ol>`;
const buttons = html => { if (styr.innerHTML !== html) styr.innerHTML = html; };
function lobby() {
  const n = t.players.length;
  main.innerHTML = `<div class="scene"><p class="logo">Hofbookmakeren</p>${t.locked ? '<div><h2>Spillet er lukket</h2><p>Hør efter. Afsløringen starter her, når den skrevne tale er lagt ind.</p></div>' : `<div class="tilmeld"><div class="qr">${qr}</div><div><p style="margin:0">Scan, eller gå til ${esc(location.host)} og skriv</p><p class="kode">${esc(t.code)}</p><p id="ur" style="margin:0;font-weight:700"></p></div></div>`}</div>
    <aside><h2>${esc(t.name)}</h2><ul class="pladser ${n < 12 ? 'een' : ''}">${t.players.map(p => `<li>${esc(p.name)}${t.locked ? '' : p.staked >= 1000 ? ', klar' : p.staked ? `, ${nr(p.staked)} sat` : ''}</li>`).join('')}</ul></aside>`; buttons('');
}
function prepare() {
  const hits = t.result.hits, by = {};
  for (const p of t.players) for (const [id, s] of Object.entries(p.bets)) if (BY_ID.has(id)) (by[id] ??= []).push({ p, s });
  const all = Object.entries(by).map(([id, who]) => ({ id, who, hit: hits.includes(id), sum: who.reduce((a, w) => a + w.s, 0) }));
  // Højst 40 ord på skærmen, så afsløringen varer et par minutter. Alle ord med gevinst er altid med.
  const miss = all.filter(x => !x.hit).sort((a, b) => b.sum - a.sum).slice(0, Math.max(8, 40 - all.filter(x => x.hit).length));
  order = [...all.filter(x => x.hit), ...miss].sort((a, b) => BY_ID.get(a.id).odds - BY_ID.get(b.id).odds);
}
const scoreAt = n => { const s = {}; for (const x of order.slice(0, n)) if (x.hit) for (const w of x.who) s[w.p.id] = (s[w.p.id] ?? 0) + gain(x.id, w.s); return s; };
function show() {
  if (step < 0) { main.innerHTML = `<div class="scene"><p class="logo">Kongen har talt</p><p style="margin:0">${order.length} ord skal afsløres. De sikre først, de dumme til sidst.</p></div><aside>${board({})}</aside>`; buttons('<button data-a="go">Start afsløringen</button>'); return; }
  if (step >= order.length) {
    const end = rank(t.players), last = end.length > 1 && end.at(-1), win = end.filter(p => p.score === end[0]?.score);
    main.innerHTML = `<div class="scene"><div><p class="stort ${win.map(p => p.name).join(' og ').length > 14 ? 'langt' : ''}">${esc(win.map(p => p.name).join(' og '))}</p><p style="margin:.6em 0 0;font-weight:700">vinder med ${nr(end[0]?.score ?? 0)} daler</p></div>${last ? `<div><h2>${esc(last.name)} rejser sig og læser op</h2><p class="tale">${esc(speech(last, t.result.hits))}</p></div>` : ''}</div><aside>${board(Object.fromEntries(t.players.map(p => [p.id, p.score])))}</aside>`; buttons('<button data-a="om">Vis igen</button>'); return;
  }
  const x = order[step], m = BY_ID.get(x.id), won = x.hit ? x.who.map(w => w.p.id) : [];
  main.innerHTML = `<div class="scene"><div><p style="margin:0">Odds ${od(m.odds)}</p><p class="stort ${m.name.length > 12 ? 'langt' : ''}">${esc(m.name)}</p></div><p class="dom" aria-live="polite">&nbsp;</p><p class="hvem">${x.who.slice(0, 8).map(w => `${esc(w.p.name)} (${w.s})`).join(', ')}${x.who.length > 8 ? ` og ${x.who.length - 8} mere` : ''}</p></div><aside>${board(scoreAt(step))}</aside>`;
  buttons(`<button data-a="pause">${running ? 'Pause' : 'Fortsæt'}</button><button data-a="slut">Til resultatet</button>`);
  const at = step; setTimeout(() => { if (at !== step) return; const d = $('.dom'); d.textContent = m.side ? (x.hit ? 'Ja' : 'Nej') : x.hit ? 'Sagt' : 'Ikke sagt'; d.classList.add(x.hit ? 'ja' : 'nej'); $('aside').innerHTML = board(scoreAt(step + 1), won); }, demo && query.has('hurtig') ? 40 : 1300);
}
const next = () => { clearTimeout(timer); step++; if (step >= order.length) running = false; show(); if (running) timer = setTimeout(next, demo && query.has('hurtig') ? 120 : BY_ID.get(order[step].id).odds > 8 ? 4500 : 3400); };
styr.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'go') { running = true; next(); } if (a === 'pause') { running = !running; clearTimeout(timer); if (running) next(); else show(); } if (a === 'slut') { clearTimeout(timer); running = false; step = order.length; show(); } if (a === 'om') { step = -1; show(); } };
addEventListener('keydown', e => { if (e.key === ' ' && t?.result) { e.preventDefault(); ($('[data-a=go]') ?? $('[data-a=pause]'))?.click(); } });
function fake() { // Øvekørsel: tilfældige kuponer mod ordene fra talen i 2025.
  let s = 7; const r = n => (s = s * 16807 % 2147483647) % n;
  const players = ['Andreas', 'Johanne', 'Onkel Kaj', 'Svigermor', 'Naboen', 'Kisser'].map((name, i) => { const bets = {}; for (let sum = 0; sum < 1000;) { const m = MARKETS[r(MARKETS.length)]; if (bets[m.id] || m.side) continue; const v = Math.min(1000 - sum, [50, 100, 150][r(3)]); bets[m.id] = v; sum += v; } return { id: i + 1, name, bets }; });
  const hits = MARKETS.filter(m => m.said?.includes('2025')).map(m => m.id);
  for (const p of players) { const w = Object.entries(p.bets).filter(([id]) => hits.includes(id)); p.score = w.reduce((a, [id, v]) => a + gain(id, v), 0); p.hits = w.length; }
  return { code: 'OEVER', name: 'Øvekørsel med talen fra 2025', locked: true, result: { hits, at: 1 }, players };
}
async function poll() {
  try {
    const x = await api('table?b=' + code); skew = Math.abs(x.now - Date.now()) > 60000 ? x.now - Date.now() : 0; t = x;
    if (!qr && !t.locked) qr = (await api('qr?b=' + code)).svg;
    if (t.result) { if (seen !== t.result.at) { seen = t.result.at; clearTimeout(timer); running = false; step = -1; prepare(); show(); } } else { seen = null; clearTimeout(timer); running = false; lobby(); }
  } catch (e) { if (!t) main.innerHTML = `<div class="scene"><p class="logo">Hofbookmakeren</p><p>${esc(e.message)} Åbn tv-siden fra Bordet på din telefon.</p></div>`; }
  setTimeout(poll, 8000);
}
setInterval(() => { if ($('#ur')) $('#ur').textContent = countdown(t.lock - Date.now() - skew); }, 1000);
if (demo) { t = fake(); prepare(); show(); } else poll();
