// Den fælles skærm er et tilvalg. Før talen er den en invitation, under talen en gade der lyser op, og bagefter kører den finalen.
import { ORD, TYPER, BY_ID, UDVALGT } from './ord.js';
import { $, esc, api, stil, nu, countdown, stilling, tale } from './common.js';
import { gade, ro } from './gade.js';
import { finale } from './finale.js';
import { lyd } from './lyd.js';
const main = $('#main'), styr = $('#styr'), query = new URLSearchParams(location.search), demo = query.has('demo'), v = gade($('#gade'));
let code = query.get('b')?.toUpperCase(), bord, status, qr = '', show = null, braendt = false, kendt = null, meldt = false, set = null, html = '';
const tegnMain = h => { if (h !== html) { html = h; main.innerHTML = h; } };
const knapper = l => { styr.innerHTML = l.map(([a, t]) => `<button data-a="${a}">${t}</button>`).join(''); }, koerer = () => knapper([['pause', show.koerer ? 'Pause' : 'Fortsæt'], ['slut', 'Til vinderen']]);

/* Før og under talen: hvert hus er en gæst, og vinduerne er gæstens ord. */
function huse() {
  const nye = bord.players.filter(p => !huse.kendte?.has(p.id)); if (huse.n !== bord.players.map(p => p.id).join()) { huse.n = bord.players.map(p => p.id).join(); v.sætHuse(bord.players); }
  for (const p of nye) Object.assign(v.husFor(p.id), { vokset: ro.matches || !huse.kendte ? 1 : 0, lyst: [] }); huse.kendte = new Set(bord.players.map(p => p.id));
}
function lobby() {
  huse(); tegnMain(`<div class="lobby"><div class="qr">${qr}</div><div><h1>Nytårstalequiz</h1><p>Scan, eller skriv i telefonens browser</p><p class="adresse">${esc(location.host.replace(/^www\./, ''))}</p><p class="tast">og tast koden <b class="kode">${esc(bord.code)}</b></p><p>Kongen går på om <b id="ur"></b></p></div></div>`);
  for (const p of bord.players) {
    const h = v.husFor(p.id), foer = h.antal ?? 0; h.over = h.w < 48 ? null : p.n === 10 ? 'klar' : p.n; if (p.n === h.antal) continue; h.antal = p.n; h.lyst = Array(p.n).fill('stjerne');
    if (p.n === 10 && foer < 10 && !ro.matches) { h.hop = 1; h.hopFarve = '#ffd76a'; v.raket(h.x + h.w / 2, h.spids, h.x + h.w / 2, h.spids - 110, .6, 'stjerne', (x, y) => { v.brist(x, y, 46, 190, ['stjerne', 'glo'], 1.1); v.blink(.3, x, y, 'stjerne'); }); }
  }
}
function live() {
  huse(); const hvem = id => bord.players.filter(p => p.picks?.includes(id)), syn = status.live.filter(x => x.at + bord.delay * 1000 <= nu() && BY_ID.has(x.id)), sidst = syn.filter(x => hvem(x.id).length).at(-1), ids = new Set(syn.map(x => x.id)), rang = stilling(bord.players, ids), n = nu() - bord.delay * 1000, slut = status.sendt?.slut && status.sendt.slut <= n, begyndt = syn.length || status.sendt?.start <= n;
  tegnMain(`<div class="live"><h1>${sidst && !slut ? esc(BY_ID.get(sidst.id).name) : slut ? 'Kongen er færdig' : begyndt ? 'Kongen taler' : 'Klar til talen'}</h1><p>${slut ? 'Vi tæller op efter den skrevne tale. Om lidt kører finalen her.' : sidst ? `sagde han. ${esc(hvem(sidst.id).slice(0, 5).map(p => p.name).join(', '))} har lys i vinduet.` : 'Skift til talen. Fyrværkeriet er på telefonerne, og finalen kører her bagefter.'}</p></div>`);
  for (const p of rang) { const h = v.husFor(p.id); h.antal = null; h.lyst = p.ramt.map(id => BY_ID.get(id).type); h.over = h.w < 48 ? null : p.point; } v.flag = new Set(rang[0]?.point ? rang.filter(p => p.point === rang[0].point).slice(0, 4).map(p => p.id) : []);
  if (set && !ro.matches) for (const x of syn) if (!set.has(x.id)) for (const p of hvem(x.id).slice(0, 5)) { const h = v.husFor(p.id), t = BY_ID.get(x.id).type; v.raket(h.x + h.w / 2, h.spids, h.x + h.w / 2, 260, .8, t, (a, b) => { v.brist(a, b, 120, 420, [t, 'glo'], 1.6); v.blink(.3, a, b, t); }); } set = ids;
}

/* Finalen */
const slags = () => status.final.hits.filter(id => bord.players.some(p => p.picks?.includes(id))).length;
const vist = () => { if (demo) return; const s = () => api('vist', { code }); s().catch(() => setTimeout(() => s().catch(() => {}), 3000)); };
function meld({ scene, tekst }) {
  $('#hoer').textContent = tekst ?? ''; html = null;
  if (scene === 'klar') { const n = slags(); braendt = false; main.innerHTML = `<div class="start"><h1>Kongen har talt</h1><p>${n ? `${n === 1 ? 'Ét stykke' : n + ' slags'} fyrværkeri gik af. Skru op for lyden.` : 'Skru op for lyden, og håb.'}</p>${demo ? '<p>Øvefinale med talen fra 2025 og ét kanonslag oveni.</p>' : ''}<button class="lunte" data-a="go">Tænd lunten</button></div>`; knapper([]); }
  else if (scene === 'lunte') koerer();
  else if (scene === 'vinder') { vist(); knapper([['om', 'Vis igen']]); main.innerHTML = show.syndebuk ? '<div class="videre"><button class="lunte" data-a="tale">Hvem holder talen?</button></div>' : ''; }
  else if (scene === 'tale') { main.innerHTML = `<div class="taler" style="--s:37"><h1>${esc(show.syndebuk.name)} har ordet</h1><p>${esc(tale(show.syndebuk))}</p></div>`; for (let s = 36, e = $('.taler'); s > 20 && e.offsetHeight > (v.bund - 250) * innerWidth / v.W; s--) e.style.setProperty('--s', s); knapper([['om', 'Vis igen']]); }
  else main.innerHTML = '';
}
function forbered() { v.sætHuse(bord.players); for (const h of v.huse) { h.vokset = 1; h.slukket = false; } show = finale(v, bord.players, status.final.hits, meld); show.klar(); }
function afbryd() { if (!show) return; if (show.koerer) show.pause(); show = null; v.ryd(); v.moerk = 0; v.lygte = null; v.gry = 0; v.kam = 0; v.udenTal = false; v.lunteTid = null; v.flag = new Set(); huse.n = null; huse.kendte = null; knapper([]); html = null; set = null; lyd.fortsaet(); }
const klik = { go() { if (braendt) return; lyd.start(); braendt = true; $('.start').classList.add('brandt'); show.go(); }, pause() { show.pause(); koerer(); }, slut() { show.slut(); }, tale() { show.tale(); knapper([]); }, om() { v.gry = 0; for (const h of v.huse) h.slukket = false; show.klar(); } };
document.addEventListener('click', e => { const k = e.target.closest('[data-a]'); if (k) { klik[k.dataset.a](); k.blur(); } });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); ($('[data-a=pause]') ?? $('[data-a=go]') ?? $('[data-a=tale]') ?? $('[data-a=om]'))?.click(); } if (e.key === 'ArrowRight' && show?.koerer) { e.preventDefault(); show.næste(); } });
let vent; const vaagn = () => { document.body.classList.remove('stille'); clearTimeout(vent); vent = setTimeout(() => document.body.classList.add('stille'), 3500); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, vaagn); vaagn();

// Lunten løber fra knappen, gennem himlen og ned bag tagene.
function lunte(o) {
  const b = $('.lunte[data-a=go]'), p = v.lunteTid ?? 0; if (b) { const k = b.getBoundingClientRect(), u = innerWidth / v.W; v.lunteFra = [k.right / u, (k.top - v.top() + k.height / 2) / u]; } if (p >= 1 || !v.lunteFra) return;
  const [x, y] = v.lunteFra, X = v.tårnX - 96, Y = v.bund - 120, P = [[x, y], [x + 150, y + 62], [x + 330, y - 6], [(x + X) / 2 + 40, y + 50], [(x + X) / 2 + 110, y - 180], [X - 90, y + 80], [X - 20, y - 130], [X, Y]], g = o.g, n = 120;
  const pkt = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * (P.length - 1), j = Math.min(P.length - 2, a | 0), t = a - j, h = k => P[Math.max(0, Math.min(P.length - 1, k))]; return [0, 1].map(d => { const [a, b, c, e] = [h(j - 1)[d], h(j)[d], h(j + 1)[d], h(j + 2)[d]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3); }); }), fra = Math.min(n, p * n | 0);
  g.lineCap = 'butt'; g.lineJoin = 'round'; for (const [w, f, st] of [[7, '#5a4c38', []], [5, '#c9b48c', [5, 4]]]) { g.setLineDash(st); g.lineWidth = w; g.strokeStyle = f; g.beginPath(); for (let i = fra; i <= n; i++) g.lineTo(...pkt[i]); g.stroke(); } g.setLineDash([]);
  if (p > 0 && show.koerer && !ro.matches) for (let i = 0; i < 6; i++) v.gnist(...pkt[fra]);
}

function oeve() { // Øvefinale: tilfældige kasser mod ordene fra talen i 2025, plus ét kanonslag for skålens skyld.
  let s = 11; const r = n => (s = s * 16807 % 2147483647) % n;
  const players = ['Andreas', 'Johanne', 'Onkel Kaj', 'Svigermor', 'Naboen', 'Mormor'].map((name, i) => ({ id: i + 1, name, picks: Object.entries(TYPER).flatMap(([t, x]) => { const l = [...UDVALGT[t]]; return Array.from({ length: x.antal }, () => l.splice(r(l.length), 1)[0]); }) }));
  bord = { code: 'OEVER', delay: 0, players }; const k = players[2].picks.find(id => BY_ID.get(id).type === 'kanon');
  status = { live: [], final: { hits: [...ORD.filter(m => m.said.includes('2025')).map(m => m.id), k], at: 1, hist: [] } }; forbered();
}
function kodefelt(besked = '') { code = null; tegnMain(`<h1>Nytårstalequiz</h1><p>Tast jeres bordkode, så kører finalen her på skærmen efter talen.</p><form class="kodeform"><label>Bordkode<input name="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label><button class="lunte">Vis selskabet</button></form><p class="fejl" role="alert">${esc(besked)}</p>`); }
main.addEventListener('submit', e => { e.preventDefault(); code = e.target.code.value.toUpperCase().trim(); history.replaceState(null, '', '/tv?b=' + encodeURIComponent(code)); runde(); });
async function runde() {
  if (!code) return;
  try {
    const [s, b] = await Promise.all([api('status'), api('bord?b=' + code)]); stil(s.now); status = s; bord = b;
    if (!meldt && !s.final && innerWidth >= 800) { meldt = true; api('skaerm', { code, paa: true }).catch(() => { meldt = false; }); } // Telefonerne venter kun på en skærm, der er åbnet. En telefon, der kigger forbi, tæller ikke.
    if (s.final && (kendt === s.final.at || nu() >= s.final.at + b.delay * 1000)) { if (b.aaben && kendt !== s.final.at) { kendt = s.final.at; afbryd(); forbered(); } }
    else { kendt = null; afbryd(); if (nu() >= s.lock) { if (b.aaben) live(); } else { if (!qr) qr = (await api('qr?b=' + code)).svg; lobby(); ur(); } }
  } catch (e) { if (!bord) { if (e.status === 400 || e.status === 404) return kodefelt(e.message); tegnMain(`<h1>Nytårstalequiz</h1><p>${esc(e.message)}</p>`); } }
  setTimeout(runde, status && nu() >= status.lock && !show ? 3000 : 7000);
}
const ur = () => { const u = $('#ur'); if (u) { const t = countdown(status.lock - nu()); if (u.textContent !== t) u.textContent = t; } if (!show) { const k = new Date(); v.ur = k.getHours() * 60 + k.getMinutes() + k.getSeconds() / 60; } }; setInterval(ur, 500);

// Showet følger den rigtige tid. Er maskinen for langsom, skrues opløsning og gnister ned, aldrig tempoet. Det sker helst i en rolig scene, for ommalingen koster et billede eller to.
let sidst = 0, snit = 16, nr = 0;
function billede(ts) {
  const ms = sidst ? ts - sidst : 16, d = Math.min(.1, ms / 1000); sidst = ts;
  if (++nr > 60 && ms < 250) { snit = snit * .96 + ms * .04; if (snit > 34 || snit > 21 && ['kort', 'klar', 'fusere', 'tale'].includes(show?.scene ?? 'klar')) { v.ned(); snit = 16; nr = -40; } }
  if (show) { show.skridt(d); v.tegn(o => { if (show.scene === 'klar' || show.scene === 'lunte') lunte(o); show.over(o); }); } else { v.skridt(d); v.tegn(); }
  requestAnimationFrame(billede);
}
await Promise.all(['850 40px Smal', '900 40px Smal', '750 40px Tekst'].map(f => document.fonts.load(f, 'æøå'))).catch(() => {}); v.fit(); v.sætHuse([]); ur();
if (demo) oeve(); else if (code) runde(); else kodefelt(); requestAnimationFrame(billede);
