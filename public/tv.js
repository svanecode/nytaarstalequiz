// Den fælles skærm er et tilvalg. Før talen er den en invitation, de sidste ti minutter viser den, hvad hver gæst satser på, under talen siger kongen ordene, og bagefter kører den finalen.
import { ORD, BY_ID } from './ord.js';
import { $, esc, api, talt, stil, nu, countdown, snart, stilling, foerer } from './common.js';
import { taler, sig } from './konge.js';
import { papir } from './papir.js';
import { finale, forloeb } from './finale.js';
import { lyd } from './lyd.js';
import { skift } from './sprog.js';
const side = $('#side'), styr = $('#styr'), query = new URLSearchParams(location.search), demo = query.has('demo'), blaes = papir($('#papir')), af = id => BY_ID.get(id); if (!demo) talt('skaerm');
let code = query.get('b')?.toUpperCase(), bord, status, qr = '', show = null, kendt = null, meldt = false, set = null, klare = null, html = '', sagt = '';
const tegn = h => { if (h !== html) { html = h; side.innerHTML = h; ur(); } };
const siger = (ord, type = 'stjerne', o) => { if (sagt === ord) return; sagt = ord; return sig($('.taler'), ord, type, { bliv: true, ...o }); };
const knapper = l => { styr.innerHTML = l.map(([a, t]) => `<button data-a="${a}">${t}</button>`).join(''); }, koerer = () => knapper([['pause', show.koerer ? 'Pause' : 'Fortsæt'], ['slut', 'Til vinderen']]);
const adresse = () => esc(location.host.replace(/^www\./, ''));

/* Før talen */
function lobby() {
  if (!styr.innerHTML) styr.innerHTML = skift;
  const ps = bord.players, k = ps.length <= 8 ? 2 : ps.length <= 18 ? 3 : 4;
  tegn(`<h1>${esc(bord.name)}</h1><p>Vælg ti ord, du tror, kongen siger. Han går på om <b id="ur"></b></p><div class="ind"><div class="qr">${qr}</div><div><p>Scan, eller åbn</p><b class="adresse">${adresse()}</b><p>og tast koden</p><b class="kode">${esc(bord.code)}</b></div></div><ul class="gaester" style="--k:${k}">${ps.map(p => `<li><span>${esc(p.name)}</span>${p.n === 10 ? '<b>Klar</b>' : `<i>${p.n ? `${p.n} af 10` : 'vælger'}</i>`}</li>`).join('')}</ul>`);
  const nye = ps.filter(p => p.n === 10 && klare && !klare.has(p.id)); klare = new Set(ps.filter(p => p.n === 10).map(p => p.id));
  if (nye.length) siger(nye.length > 1 ? `${nye.length} er klar` : `${nye[0].name} er klar`); else if (!sagt) siger('Velkommen');
}
/** De sidste ti minutter: det ene ord, hver gæst satser på. Kongen tager dem på skift, og rækken lyser. */
let tur = 0;
function satser() {
  const navn = new Map(bord.players.map(p => [p.id, p.name])), l = bord.satser, n = l.length, nu = tur++ % n, mangler = bord.players.filter(p => p.n < 10).length;
  tegn(`<h1>Bordet satser på</h1><p>De andre ord er hemmelige, til kongen går på om <b id="ur"></b></p><ol class="satser ${n > 18 ? 'tre' : n > 8 ? 'to' : ''}">${l.map((s, i) => `<li class="${i === nu ? 'nu' : ''}"><span>${esc(navn.get(s.gaest))}</span><b class="gaet ${af(s.id).type}">${esc(af(s.id).name)}${af(s.id).en ? `<small class="en">${esc(af(s.id).en)}</small>` : ''}</b><i>${af(s.id).point}</i></li>`).join('')}</ol><div class="med"><div class="qr">${qr}</div><p><b>Du kan nå at være med.</b> Scan, eller åbn ${adresse()} og tast <b class="kode">${esc(bord.code)}</b>${mangler ? `<br>${mangler === 1 ? 'Én mangler' : `${mangler} mangler`} stadig ord.` : ''}<br>Skift selv til kongen kl. 18, og kom tilbage efter talen. Finalen kører her.</p></div>`);
  pas($('.satser'), n > 18 ? 1.6 : n > 8 ? 1.9 : 2.7); siger(af(l[nu].id).name, af(l[nu].id).type);
}
/** Gør skriften mindre, til det hele kan være der. */
const pas = (el, rem) => { for (let f = rem; f > 1.2; f -= .1) { el.style.fontSize = f + 'rem'; if (side.scrollHeight <= side.clientHeight) break; } };

/* Stillingen: rækkerne bliver stående i siden og flytter sig, når nogen overhaler. */
function tavle(rang) {
  const t = $('.tavle'); if (!t) return; const top = rang[0]?.point ?? 0, vis = rang.slice(0, 10); t.style.setProperty('--n', Math.max(vis.length, 7));
  for (const li of [...t.children]) if (!vis.some(p => p.id === +li.dataset.id)) li.remove();
  vis.forEach((p, i) => { let li = $(`[data-id="${p.id}"]`, t); if (!li) { li = document.createElement('li'); li.dataset.id = p.id; li.innerHTML = `<span>${esc(p.name)}</span><b></b>`; t.append(li); } li.style.setProperty('--i', i); li.style.setProperty('--w', top ? p.point / top : 0); li.classList.toggle('foerst', top > 0 && p.point === top); li.lastChild.textContent = p.point; });
}
const ramme = (h1, p, efter = '') => { if (!$('.tavle') || $('.tavle').dataset.h !== h1) { side.innerHTML = `<h1></h1><p class="hvem"></p><ol class="tavle"></ol><div class="sagt"></div>`; $('.tavle').dataset.h = h1; html = null; } $('h1').textContent = h1; $('.hvem').textContent = p; $('.sagt').innerHTML = efter; };

/* Under talen */
const koe = []; let gang = false;
async function afvikl() { gang = true; while (koe.length && !show) { const id = koe.shift(); if (set.has(id)) { siger(af(id).name, af(id).type); await new Promise(r => setTimeout(r, koe.length > 1 ? 1400 : 2600)); } } gang = false; }
const finalen = () => `Vi tjekker ordene. Finalen er klar her ${snart(status.sendt.slut, nu() - bord.delay * 1000)}.`;
function live() {
  const n = nu() - bord.delay * 1000, hvem = id => bord.players.filter(p => p.picks?.includes(id)), syn = status.live.filter(x => x.at <= n && BY_ID.has(x.id)), ids = new Set(syn.map(x => x.id)), slut = status.sendt?.slut && status.sendt.slut <= n, begyndt = syn.length || status.sendt?.start <= n;
  if (!begyndt) { tegn('<div class="midt stor"><h1>Klar til talen</h1><p>Skift nu til den kanal, hvor I ser kongen. Ordene kommer på telefonerne, mens han siger dem. Skift tilbage hertil efter talen, så kører finalen her.</p></div>'); siger('Godaften'); set = ids; return; }
  const rang = stilling(bord.players, ids), sidst = syn.at(-1), har = sidst ? hvem(sidst.id).map(p => p.name) : [];
  ramme(slut ? 'Talen er slut' : 'Kongen taler', slut ? finalen() : foerer(rang) || (sidst && !har.length ? `Han sagde »${af(sidst.id).name}«. Det havde ingen.` : 'Hør efter.'), [...syn].reverse().slice(0, 14).map(x => `<i class="${hvem(x.id).length ? `gaet ${af(x.id).type}` : ''}">${esc(af(x.id).name)}</i>`).join('')); tavle(rang);
  if (set) for (const x of syn) if (!set.has(x.id) && hvem(x.id).length) koe.push(x.id); set = ids; if (koe.length && !gang) afvikl();
}

/* Finalen */
const vist = () => { if (demo) return; const f = status.final.at, s = () => { if (show && kendt === f) api('vist', { code }).catch(() => setTimeout(s, 3000)); }; s(); };
const og = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} og ${l.at(-1)}`;
function klar() { styr.innerHTML = demo ? skift : ''; html = null; tegn(`<div class="midt stor"><h1>Kongen har talt</h1><p>Saml alle foran skærmen, og skru op for lyden.</p>${demo ? '<p class="svag">Øvefinale med talen fra 2025 og opdigtede gæster.</p>' : ''}<button class="knap" data-a="go">Kør finalen</button></div>`); siger('Er I klar?'); }
const TRIN = {
  ord(t) { ramme('Bordet tælles op', t.hvem); tavle(t.rang); lyd.ord(t.point); siger(t.ord, t.type, { tempo: t.tempo }); },
  delt(t) { html = null; const tre = p => [...p.ramt].map(af).sort((a, b) => b.point - a.point).slice(0, 3).map(m => `<b class="gaet ${m.type}">${esc(m.name)}</b>`).join(' '); side.innerHTML = `<div class="sum"><h1>Delt sejr</h1><b>${t.top}</b></div><ol class="delt">${t.vindere.slice(0, 5).map(p => `<li><span>${esc(p.name)}</span><p>${tre(p)}</p></li>`).join('')}</ol>${t.vindere.length > 5 ? `<p class="bundlinje">Og ${t.vindere.length - 5} til.</p>` : ''}`; pas($('.delt'), 2.7); lyd.ord(30); siger(t.vindere.length > 3 ? `${t.vindere.length} vindere` : og(t.vindere.map(p => p.name))); },
  mellem(t) { html = null; tegn(`<div class="midt stor"><h1>${t.gemt ? `${t.gemt === 1 ? 'Det dyreste ord' : 'De tre dyreste ord'} mangler` : 'Så er det nu'}</h1><p>${t.delt ? `${['', '', 'To', 'Tre', 'Fire', 'Fem'][t.delt] ?? t.delt} kuponer deler førstepladsen.` : 'Her kommer vinderens kupon. Kongen siger først navnet til sidst.'}</p></div>`); siger('Vinderen'); lyd.hvirvel(1.2); },
  kupon(t) { html = null; side.innerHTML = `<div class="sum"><h1>Vinderens kupon</h1><b>${t.sum}</b></div><ol class="vkupon">${t.linjer.map((s, i) => `<li class="${s.point ? '' : 'fuser'}" ${i < t.linjer.length - 1 ? 'style="animation:none"' : ''}><b class="gaet ${s.type}">${esc(s.ord)}</b><b class="p">${s.point ? `+${s.point}` : ''}</b></li>`).join('')}</ol>`; pas($('.vkupon'), 2.5); if (t.ny.point) { lyd.ord(t.ny.point); siger(af(t.ny.id).name, t.ny.type, { tempo: 1.3 }); } else lyd.fuser(); },
  og(t) { html = null; tegn(`<div class="midt stor"><h1>${t.flere ? 'Og vinderne er' : 'Og vinderen er'}</h1></div>`); sagt = ''; sig($('.taler'), '', 'stjerne', { tempo: 9 }); lyd.hvirvel(2.5); },
  vinder(t) {
    const n = t.vindere.map(p => p.name), alene = t.rang.length < 2, r = $('.taler').getBoundingClientRect();
    ramme(n.length ? `${n.length > 3 ? `${n.length} deler sejren` : `${og(n)} ${alene ? `fik ${t.top} point` : 'vandt'}`}` : 'Kongen vandt', n.length ? alene ? 'Skål, og godt nytår.' : `med ${t.top} point. Klap, skål, og godt nytår.` : 'Ikke ét ord blev sagt. Skål alligevel.'); tavle(t.rang);
    siger(n.length > 3 ? `${n.length} vindere` : n.length ? og(n) : 'Godt nytår'); if (n.length) { lyd.sejr(); for (const [ms, x] of [[250, .5], [900, .2], [1500, .8]]) setTimeout(() => show?.faerdig && blaes(r.left + r.width * x, r.top + r.height * .75, 180), ms); }
    vist(); knapper([['om', 'Vis igen']]);
  },
};
function vis(t) { $('#hoer').textContent = t.hvem && t.ord ? `${t.ord}. ${t.hvem}` : ''; TRIN[t.slags](t); if (t.slags !== 'vinder') queueMicrotask(koerer); else $('#hoer').textContent = $('h1').textContent; }
function forbered() { show = finale(forloeb(bord.players, status.final.hits), vis); klar(); }
function afbryd() { if (!show) return; show.stop(); show = null; knapper([]); html = null; side.innerHTML = ''; set = null; sagt = ''; lyd.fortsaet(); }
const klik = { go() { lyd.start(); show.start(); }, pause() { show.pause(); show.koerer ? lyd.fortsaet() : lyd.pause(); koerer(); }, slut() { lyd.fortsaet(); show.slut(); }, om() { klar(); } };
document.addEventListener('click', e => { const k = e.target.closest('[data-a]'); if (k) { klik[k.dataset.a](); k.blur(); } });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); ($('[data-a=pause]') ?? $('[data-a=go]') ?? $('[data-a=om]'))?.click(); } if (e.key === 'ArrowRight' && show?.koerer) { e.preventDefault(); show.naeste(); } });
let vent; const vaagn = () => { document.body.classList.remove('stille'); clearTimeout(vent); vent = setTimeout(() => document.body.classList.add('stille'), 3500); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, vaagn); vaagn();
let laas; const vaagen = async () => { try { if (!document.hidden && (!laas || laas.released)) laas = await navigator.wakeLock?.request('screen'); } catch { /* ikke muligt */ } }; for (const e of ['visibilitychange', 'pointerdown']) addEventListener(e, vaagen);

function oeve() { // Øvefinale: tilfældige ord mod talen fra 2025. Onkel Kaj får ét vildt ord foræret, så der er noget at råbe af.
  let s = 11; const r = n => (s = s * 16807 % 2147483647) % n;
  const players = ['Andreas', 'Johanne', 'Onkel Kaj', 'Svigermor', 'Naboen', 'Mormor'].map((name, i) => ({ id: i + 1, name, picks: Object.entries({ stjerne: 4, raket: 4, kanon: 2 }).flatMap(([t, n]) => { const l = ORD.filter(m => m.type === t).map(m => m.id); return Array.from({ length: n }, () => l.splice(r(l.length), 1)[0]); }) }));
  bord = { code: 'OEVER', delay: 0, players }; const k = players[2].picks.find(id => af(id).type === 'kanon');
  status = { live: [], final: { hits: [...ORD.filter(m => m.said.includes('2025')).map(m => m.id), k], at: 1, hist: [] } }; forbered();
}
function kodefelt(besked = '') { code = null; styr.innerHTML = skift; tegn(`<div class="midt"><h1>Vis spillet på den store skærm</h1><p>Tast jeres bordkode. Så kører finalen her, når kongen har talt.</p><form><label>Bordkode<input name="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label><button class="knap">Vis selskabet</button></form><p class="fejl" role="alert">${esc(besked)}</p></div>`); siger('Godaften'); }
side.addEventListener('submit', e => { e.preventDefault(); code = e.target.code.value.toUpperCase().trim(); history.replaceState(null, '', '/tv?b=' + encodeURIComponent(code)); runde(); });
async function runde() {
  if (!code) return;
  try {
    const [s, b] = await Promise.all([api('status'), api('bord?b=' + code)]); stil(s.now); status = s; bord = b;
    if (!meldt && !s.final && innerWidth >= 800) { meldt = true; api('skaerm', { code, paa: true }).catch(() => { meldt = false; }); } // Telefonerne venter kun på en skærm, der er åbnet. En telefon, der kigger forbi, tæller ikke.
    if (s.final && (kendt === s.final.at || nu() >= s.final.at + b.delay * 1000)) { if (b.aaben && kendt !== s.final.at) { kendt = s.final.at; afbryd(); forbered(); } }
    else { kendt = null; afbryd(); if (nu() >= s.lock) { if (b.aaben) live(); } else { if (!qr) qr = (await api('qr?b=' + code)).svg; if (b.satser?.length > 1) satser(); else lobby(); } }
  } catch (e) { if (!bord) { if (e.status === 400 || e.status === 404) return kodefelt(e.message); tegn(`<div class="midt"><h1>Nytårstalequiz</h1><p>${esc(e.message)}</p></div>`); } }
  setTimeout(runde, status && nu() >= status.lock && !show ? 3000 : 7000);
}
function ur() { if (!show && status?.sendt?.slut && bord && $('.tavle')?.dataset.h === 'Talen er slut') { const r = finalen(); if ($('.hvem').textContent !== r) $('.hvem').textContent = r; } const u = $('#ur'); if (u && status) { const t = countdown(status.lock - nu()); if (u.textContent !== t) u.textContent = t; } } setInterval(ur, 500);

$('#kongen').innerHTML = taler.replace('class="taler"', 'class="taler" data-stor="1"'); vaagen();
if (demo) oeve(); else if (code) runde(); else kodefelt();
