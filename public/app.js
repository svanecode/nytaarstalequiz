import { ORD, TYPER, BY_ID, UDVALGT } from './ord.js';
import { $, esc, nr, store, api, stil, nu, countdown, stilling, taber, tale } from './common.js';
import { himmel } from './himmel.js';
const main = $('#main'), bund = $('#bund'), skyd = himmel($('#himmel')), TRIN = Object.keys(TYPER);
const invited = new URLSearchParams(location.search).get('b')?.toUpperCase().slice(0, 5) ?? '';
const moved = /^#t=([0-9a-f]{48})$/.exec(location.hash);
if (moved) { store.set('fyr', moved[1]); history.replaceState(null, '', location.pathname); }
let me = null, status = null, bord = null, side = '', trin = 0, alle = false, term = '', qr = '', set = null, visFinale = false, besked = '', gemt = true;

const fase = () => status.final ? 'final' : nu() >= status.lock ? 'live' : 'foer';
const af = id => BY_ID.get(id), har = t => me.picks.filter(id => af(id).type === t);
const fuld = () => TRIN.every(t => har(t).length === TYPER[t].antal);
const mig = () => ({ id: me.id, name: me.name, picks: me.picks });
const gaester = () => bord?.aaben ? bord.players : [mig()];
const fejl = m => { const f = $('.fejl'); if (f) f.textContent = m; };
const ikon = t => `<i class="ik ${t}" aria-hidden="true"></i>`;
const fod = () => `<footer><p>En selskabsleg uden forbindelse til Kongehuset. Vi gemmer navn og ord, og navnet ses kun af dem med jeres bordkode. Alt slettes 1. februar 2027.${status.kontakt ? ` Kontakt: ${esc(status.kontakt)}.` : ''}</p>${me ? '<p><button class="link" data-a="flyt">Skift til en anden telefon</button> <button class="link" data-a="slet">Slet mig</button></p>' : ''}</footer>`;
function tegn(html, bar = '') {
  const y = scrollY; main.innerHTML = html; bund.innerHTML = bar ? `<div class="wrap">${bar}</div>` : ''; bund.hidden = !bar; scrollTo(0, y);
}

/* Før talen */
function forside() {
  if (fase() !== 'foer') return tegn(`<h1>${status.final ? 'Røgen har lagt sig' : 'Kongen er på'}</h1><p class="stor">Kassen er lukket for i år. Har du pakket på en anden telefon, så åbn siden dér.</p><a class="knap" href="/tv?demo">Se en øvefinale</a>${fod()}`);
  const navn = '<label>Dit navn<input name="name" maxlength="24" autocomplete="given-name" required></label>';
  if (invited && bord) return tegn(`<p class="over">Du er inviteret</p><h1>${esc(bord.name)}</h1><p class="stor">Pak ti ord som fyrværkeri. Siger kongen dit ord i nytårstalen, ryger det til vejrs.</p><form data-f="ind">${navn}<p class="fejl" role="alert">${esc(besked)}</p><button class="knap">Pak min kasse</button></form>${fod()}`);
  tegn(`<h1>Hvad siger kongen?</h1><p class="stor">Pak ti ord som fyrværkeri. Siger kongen dit ord i nytårstalen, ryger det til vejrs.</p>${side === 'kode' || side === 'start' || side === 'alene'
    ? `<form data-f="${side}">${side === 'kode' ? `<label>Bordkode<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required value="${esc(invited)}"></label>` : ''}${navn}<p class="fejl" role="alert">${esc(besked)}</p><button class="knap">${side === 'start' ? 'Start selskabet' : 'Pak min kasse'}</button></form><button class="link" data-a="hjem">Tilbage</button>`
    : `<p class="fejl" role="alert">${esc(besked)}</p><button class="knap" data-a="start">Start et selskab</button><button class="knap let" data-a="kode">Jeg har en kode</button><button class="link midt" data-a="alene">Spil alene</button>`}${fod()}`);
}
function ordknapper(t) {
  const s = term.toLowerCase().trim(), mine = har(t), fri = mine.length < TYPER[t].antal;
  const liste = s ? ORD.filter(m => m.type === t && (m.name.toLowerCase().includes(s) || m.forms.some(f => f.includes(s)))) : alle ? ORD.filter(m => m.type === t) : [...new Set([...UDVALGT[t], ...mine])].map(af);
  if (!liste.length) { const andet = ORD.find(m => m.name.toLowerCase().includes(s) || m.forms.some(f => f.includes(s))); return `<p>${andet ? `»${esc(andet.name)}« hører til under ${TYPER[andet.type].flere}.` : 'Det ord har vi ikke. Prøv et andet.'}</p>`; }
  return liste.map(m => `<button class="ord ${t}" data-id="${m.id}" aria-pressed="${mine.includes(m.id)}" ${!fri && !mine.includes(m.id) ? 'aria-disabled="true"' : ''}>${esc(m.name)}${alle && m.forms.length > 1 ? `<small>${esc(m.forms.join(', '))}</small>` : ''}</button>`).join('');
}
function pak() {
  const t = TRIN[trin], x = TYPER[t], n = har(t).length;
  tegn(`<p class="over">${trin + 1} af 3</p><h1>${ikon(t)}Vælg ${x.antal} ${x.flere}</h1><p class="stor">${x.om} ${x.point} point, når de går af.</p>
    ${alle ? `<label>Søg i alle ${x.flere}<input type="search" id="q" value="${esc(term)}"></label>` : ''}<div class="ordene" id="ord">${ordknapper(t)}</div>
    <button class="link" data-a="alle">${alle ? 'Vis kun de udvalgte' : 'Find flere ord'}</button><p class="svag">Kun hele ord tæller, i de former der står under »Find flere ord«.</p>`,
  `<div class="lunte" aria-label="${n} af ${x.antal} valgt">${Array.from({ length: x.antal }, (_, i) => `<i class="ik ${t} ${i < n ? '' : 'tom'}"></i>`).join('')}</div>${n < x.antal ? '<button class="knap let smal" data-a="tilf">Vælg for mig</button>' : `<button class="knap smal" data-a="videre">${trin < 2 ? 'Næste' : 'Luk kassen'}</button>`}`);
}
const kasse = (hits = null) => `<ul class="kasse">${TRIN.flatMap(t => har(t)).map(id => `<li class="${af(id).type} ${hits ? hits.has(id) ? 'af' : 'fuser' : ''}">${ikon(af(id).type)}<span>${esc(af(id).name)}</span>${hits?.has(id) ? `<b>+${TYPER[af(id).type].point}</b>` : ''}</li>`).join('')}</ul>`;
function klar() {
  const ps = bord?.players ?? [], mangler = ps.filter(p => p.id !== me.id && p.n < 10).length;
  tegn(`<p class="over">Kongen går på om</p><p class="ur" id="ur">${countdown(status.lock - nu())}</p>
    ${fuld() ? '<h1>Din kasse er pakket</h1>' : `<h1>Du mangler ${10 - me.picks.length} ord</h1>`}${kasse()}<button class="${fuld() ? 'link' : 'knap'}" data-a="pak">${fuld() ? 'Byt noget ud' : 'Pak færdig'}</button>
    ${me.code ? `<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><button class="knap" data-a="del">Inviter gæster</button><div class="invit"><div class="qr">${qr}</div><p>Eller brug koden<b class="kode">${esc(me.code)}</b></p></div>
      <ul class="gaester">${ps.map(p => { const n = p.id === me.id ? me.picks.length : p.n; return `<li>${esc(p.name)}<span>${n === 10 ? 'Klar' : n ? `Mangler ${10 - n}` : 'Pakker'}</span></li>`; }).join('')}</ul>${ps.length > 1 && !mangler && fuld() ? '<p><b>Alle er klar.</b></p>' : ''}
      <h2>Til den, der styrer tv'et</h2><p>Under talen skal tv'et vise kongen. Bagefter kører I finalen på tv-siden.</p><a class="knap let" href="/tv?b=${me.code}" target="_blank" rel="noopener">Åbn tv-siden</a></section>`
    : `<section><h2>Er I flere?</h2><button class="knap" data-a="nytbord">Start et selskab</button><form data-f="saet"><label>Eller sæt dig ved et bord<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Kode" required></label><p class="fejl" role="alert"></p><button class="knap let">Sæt mig ved bordet</button></form></section>`}${fod()}`);
  if (me.code && !qr) api('qr?b=' + me.code).then(x => { qr = x.svg; if ($('.qr')) $('.qr').innerHTML = qr; }).catch(() => {});
}

/* Under talen */
const synlige = () => status.live.filter(x => x.at + (bord?.delay ?? 0) * 1000 <= nu() && BY_ID.has(x.id));
function live() {
  const syn = synlige(), h = new Set(syn.map(x => x.id)), rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0];
  const linjer = syn.slice().reverse().map(x => ({ x, hvem: gaester().filter(p => p.picks?.includes(x.id)) })).filter(l => l.hvem.length).slice(0, 6);
  tegn(`<div class="tavle"><p class="over">Kongen taler</p><p class="ur">${jeg.point}</p><p>point, og ${jeg.ramt.length} af ${me.picks.length} er gået af</p></div>${me.picks.length ? kasse(h).replaceAll('fuser', 'venter') : '<p>Du nåede ikke at pakke en kasse. Hold øje med de andres.</p>'}
    ${me.code ? `<section><h2>Over bordet</h2>${linjer.length ? `<ul class="log">${linjer.map(l => `<li class="${af(l.x.id).type}">${ikon(af(l.x.id).type)}<span><b>${esc(af(l.x.id).name)}</b> ${esc(l.hvem.slice(0, 4).map(p => p.id === me.id ? 'dig' : p.name).join(', '))}${l.hvem.length > 4 ? ` og ${l.hvem.length - 4} til` : ''}</span></li>`).join('')}</ul>` : '<p>Stille endnu. Hør efter.</p>'}
      <ol class="rang">${rang.slice(0, 40).map(p => `<li class="${p.id === me.id ? 'mig' : ''}"><span>${esc(p.name)}</span><b>${p.point}</b></li>`).join('')}</ol>
      <h2>Kommer fyrværkeriet før kongen?</h2><p>Så er jeres tv bagud. Forsink hele bordet, til det passer.</p><div class="skru"><button data-a="minus" aria-label="Mindre forsinkelse">−</button><b>${bord?.delay ?? 0} sek.</b><button data-a="plus" aria-label="Mere forsinkelse">+</button></div><p class="fejl" role="alert"></p></section>` : ''}
    <p class="svag">Ordene bliver hørt automatisk, så pointene er foreløbige. Den skrevne tale afgør til sidst.</p>`);
}
function skaal(id, hvem) {
  const s = $('#skaal'); s.innerHTML = `<div><p class="skaal">SKÅL!</p><p>Kongen sagde »${esc(af(id).name)}«</p><p><b>${esc(hvem.map(p => p.id === me.id ? 'Du' : p.name).join(' og '))}</b> får 10 point</p></div>`; s.hidden = false;
  clearTimeout(skaal.t); skaal.t = setTimeout(() => { s.hidden = true; }, 6000); s.onclick = () => { s.hidden = true; };
}
function hoer() { // Fyrer det af, der er blevet synligt siden sidst.
  const syn = synlige(), foerste = set === null, nye = syn.filter(x => !set?.has(x.id)); set = new Set(syn.map(x => x.id));
  if (nye.length || hoer.n !== syn.length) { hoer.n = syn.length; if (side === 'live') live(); }
  let d = 0;
  for (const x of nye) {
    if (foerste && nu() - x.at - (bord?.delay ?? 0) * 1000 > 20000) continue; // Genindlæst side skal ikke skyde det hele af igen.
    const t = af(x.id).type, hvem = gaester().filter(p => p.picks?.includes(x.id)), min = me.picks.includes(x.id); if (!hvem.length) continue;
    setTimeout(() => { for (let i = 0; i < (min ? t === 'kanon' ? 4 : 2 : 1); i++) setTimeout(skyd, i * 260, t); if (min) try { navigator.vibrate?.(t === 'kanon' ? [200, 80, 200, 80, 500] : t === 'raket' ? [120, 60, 220] : 90); } catch { /* findes ikke */ } if (t === 'kanon') skaal(x.id, hvem); }, d); d += 500;
  }
}

/* Efter talen */
function slut() {
  $('#skaal').hidden = true;
  const f = status.final;
  if (me.code && !visFinale && bord?.shown !== f.at) return tegn(`<h1>Se på tv'et</h1><p class="stor">Talen er talt op. Nu kører I finalen sammen, og resultatet kommer her bagefter.</p><a class="knap" href="/tv?b=${me.code}">Kør finalen på denne telefon</a><button class="link midt" data-a="spring">Spring finalen over</button>`);
  const rang = stilling(gaester(), f.hits), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], f.hits)[0], sidst = rang.length > 1 && taber(rang), over = f.hist.filter(([p]) => p > jeg.point).reduce((a, [, n]) => a + n, 0), i = f.hist.reduce((a, [, n]) => a + n, 0);
  tegn(`<div class="tavle"><p class="over">${esc(me.name)}</p><p class="ur">${jeg.point}</p><p>point. ${jeg.ramt.length} gik af, og ${me.picks.length - jeg.ramt.length} var fusere.</p>${me.picks.length ? `<p><b>Nr. ${nr(over + 1)} af ${nr(i)} i hele landet</b></p>` : ''}</div>
    ${me.code ? `<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><ol class="rang">${rang.map(p => `<li class="${p.id === me.id ? 'mig' : ''}"><span>${esc(p.name)}</span><b>${p.point}</b></li>`).join('')}</ol>${sidst ? `<h2>${esc(sidst.name)} holder talen</h2><p class="tale">${esc(tale(sidst))}</p>` : ''}<a class="knap let" href="/tv?b=${me.code}">Se finalen igen</a></section>` : ''}
    <section><h2>Din kasse</h2>${kasse(new Set(f.hits))}</section>${fod()}`);
}

function vis(top) {
  if (!status) return;
  if (!me) { document.body.dataset.side = 'forside'; forside(); }
  else {
    const f = fase(); side = f === 'foer' ? side === 'pak' ? 'pak' : 'klar' : f;
    document.body.dataset.side = side; ({ pak, klar, live, final: slut })[side]();
  }
  if (top) scrollTo(0, 0);
}
async function gem() { // Én ad gangen, og altid den nyeste kasse.
  gemt = false; if (gem.i) return; gem.i = true;
  while (!gemt && me) { gemt = true; try { await api('kasse', { picks: me.picks }); } catch (e) {
    if (e.status === 0 || e.status >= 500) { gemt = false; fejl(e.message); await new Promise(r => setTimeout(r, 3000)); }
    else if (e.status === 401) { store.set('fyr', null); me = null; side = ''; besked = e.message; vis(true); }
    else { try { me = await api('me'); } catch { /* næste runde */ } await hentStatus().catch(() => {}); vis(); } } }
  gem.i = false;
}
addEventListener('pagehide', () => { if (!gemt && me) fetch('/api/kasse', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + store.get('fyr'), 'Content-Type': 'application/json' }, body: JSON.stringify({ picks: me.picks }) }); });
async function kopier(u, el, ok) { try { await navigator.clipboard.writeText(u); el.textContent = ok; } catch { prompt('Kopiér linket', u); } }
async function forsink(d) { const s = Math.min(120, Math.max(0, (bord.delay ?? 0) + d)), foer = bord.delay; bord.delay = s; live(); try { await api('forsink', { sek: s }); } catch (e) { bord.delay = foer; live(); fejl(e.message); } }

const klik = {
  start() { side = 'start'; besked = ''; vis(true); }, kode() { side = 'kode'; besked = ''; vis(true); }, alene() { side = 'alene'; besked = ''; vis(true); }, hjem() { side = ''; besked = ''; vis(true); },
  alle() { alle = !alle; term = ''; pak(); }, pak() { side = 'pak'; trin = Math.max(0, TRIN.findIndex(t => har(t).length < TYPER[t].antal)); alle = false; term = ''; vis(true); },
  tilf() { const t = TRIN[trin], fri = UDVALGT[t].filter(id => !me.picks.includes(id)); while (har(t).length < TYPER[t].antal) me.picks.push(fri.splice(Math.floor(Math.random() * fri.length), 1)[0]); gem(); pak(); },
  videre() { alle = false; term = ''; if (trin < 2) { trin++; vis(true); } else { side = 'klar'; vis(true); skyd('raket'); hentBord().then(() => side === 'klar' && klar()).catch(() => {}); } },
  async del(el) { const u = `${location.origin}/?b=${me.code}`; if (navigator.share) try { return await navigator.share({ title: 'Kongens fyrværkeri', text: 'Hvad siger kongen i nytårstalen? Pak din kasse inden kl. 18.00.', url: u }); } catch (e) { if (e.name === 'AbortError') return; } await kopier(u, el, 'Linket er kopieret'); },
  async nytbord() { try { me = { ...await api('bord', { ny: true }), picks: me.picks }; await hentBord(); klar(); } catch (e) { fejl(e.message); } },
  flyt(el) { return kopier(`${location.origin}/#t=${store.get('fyr')}`, el, 'Kopieret. Åbn linket på den nye telefon, og del det ikke'); },
  async slet() { if (!confirm('Slet dit navn og din kasse?')) return; try { await api('slet', {}); store.set('fyr', null); me = null; bord = null; side = ''; besked = 'Du er slettet.'; vis(true); } catch (e) { alert(e.message); } },
  minus() { return forsink(-5); }, plus() { return forsink(5); }, spring() { visFinale = true; vis(true); },
};
document.body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'), o = e.target.closest('.ord');
  if (a) return klik[a.dataset.a]?.(a);
  if (!o) return;
  const id = o.dataset.id, t = TRIN[trin];
  if (me.picks.includes(id)) me.picks = me.picks.filter(x => x !== id); else if (har(t).length < TYPER[t].antal) me.picks.push(id); else { $('.lunte')?.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); return; }
  gem(); pak(); $(`[data-id="${id}"]`)?.focus({ preventScroll: true });
});
main.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; $('#ord').innerHTML = ordknapper(TRIN[trin]); } });
main.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, b = $('button', f); b.disabled = true;
  try {
    if (k === 'saet') me = { ...await api('bord', { code: f.code.value }), picks: me.picks };
    else { const r = await api('join', { name: f.name.value, code: k === 'ind' ? invited : k === 'kode' ? f.code.value : undefined, party: k === 'start' }); store.set('fyr', r.token); me = r.me; side = 'pak'; trin = 0; }
    besked = ''; await hentBord().catch(() => {}); vis(true);
  } catch (x) { fejl(x.message); b.disabled = false; }
});

async function hentStatus() { const s = await api('status'); stil(s.now); status = s; }
async function hentBord() { if (me?.code) bord = await api('bord?b=' + me.code); }
const skriver = () => /INPUT/.test(document.activeElement?.tagName ?? '');
let sidsteFase = null, bordAt = 0, timer;
async function runde() {
  clearTimeout(timer); let f = sidsteFase;
  try {
    if (!document.hidden) {
      await hentStatus(); f = fase();
      if (me?.code && (Date.now() - bordAt > (f === 'live' ? 20000 : 9000) || !bord || f !== 'foer' && !bord.aaben)) { bordAt = Date.now(); await hentBord(); }
      if (f !== sidsteFase) { sidsteFase = f; if (f === 'live') vaagen(); vis(true); }
      else if (me && side === 'live') { if (!skriver()) live(); } else if (me && side !== 'pak' && !skriver()) vis();
    }
  } catch { /* næste runde */ }
  timer = setTimeout(runde, f === 'live' ? 2500 + Math.random() * 1000 : 10000 + Math.random() * 2000);
}
let laas; async function vaagen() { try { if (me && fase() === 'live' && !document.hidden && (!laas || laas.released)) laas = await navigator.wakeLock?.request('screen'); } catch { /* ikke muligt */ } }
addEventListener('visibilitychange', () => { if (!document.hidden && status) { runde(); vaagen(); } });
addEventListener('pointerdown', vaagen);
setInterval(() => {
  if (!status) return; const f = fase(), u = $('#ur'); if (u && f === 'foer') u.textContent = countdown(status.lock - nu());
  $('#tid').textContent = f === 'foer' && document.body.dataset.side === 'pak' ? countdown(status.lock - nu()) : '';
  if (sidsteFase === 'foer' && f === 'live') { sidsteFase = f; vaagen(); vis(true); clearTimeout(timer); timer = setTimeout(runde, Math.random() * 4000); } // Spredt, så alle ikke spørger i samme sekund.
  if (me && f === 'live') hoer();
}, 500);
(async function start() {
  try {
    await hentStatus();
    if (store.get('fyr')) try { me = await api('me'); } catch (e) { if (e.status !== 401) throw e; store.set('fyr', null); }
    if (!me && /^[A-Z]{5}$/.test(invited)) try { bord = await api('bord?b=' + invited); } catch (e) { if (e.status === 0) throw e; besked = 'Bordet i linket findes ikke. Tjek koden, eller start et selskab.'; }
    if (me && !me.code && invited && fase() === 'foer') try { me = await api('bord', { code: invited }); } catch { /* kan gøres i hånden */ }
    await hentBord(); bordAt = Date.now(); sidsteFase = fase(); if (me && !me.picks.length) side = 'pak'; vis(true); vaagen(); timer = setTimeout(runde, 3000);
  } catch (e) { main.innerHTML = `<p class="fejl">${esc(e.message)}</p><button class="knap">Prøv igen</button>`; $('.knap').onclick = () => location.reload(); }
})();
