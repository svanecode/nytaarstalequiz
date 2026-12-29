import { ORD, TYPER, BY_ID, UDVALGT } from './ord.js';
import { $, esc, nr, store, api, stil, nu, countdown, stilling, taber, tale, plads, bland } from './common.js';
import { himmel, papir } from './telefonhimmel.js';
import { kasse } from './kasse.js';
const ro = matchMedia('(prefers-reduced-motion: reduce)'), sov = ms => new Promise(r => setTimeout(r, ro.matches ? 0 : ms)), TRIN = Object.keys(TYPER);
const oven = $('#top'), under = $('#under'), box = kasse($('#kasse')), sky = himmel($('#himmel')), blaes = papir($('#papir'));
const OM = { stjerne: 'Dem undgår han næppe.', raket: 'Det kunne han godt finde på.', kanon: 'Det siger han aldrig. Medmindre.' };
const invited = new URLSearchParams(location.search).get('b')?.toUpperCase().slice(0, 5) ?? '';
const moved = /^#t=([0-9a-f]{48})$/.exec(location.hash);
if (moved) { store.set('fyr', moved[1]); history.replaceState(null, '', location.pathname); }
let me = null, status = null, bord = null, side = '', trin = 0, alle = false, term = '', qr = '', set = null, visFinale = false, besked = '', nej = '', tilbud = null, tabt = false;

// Resultatet venter lige så længe som fyrværkeriet, så ingen ser det før kongens sidste ord.
const fase = () => status.final && (nu() >= status.final.at + delay() * 1000 || store.get('aabnet') === status.final.at) ? 'final' : nu() >= status.lock ? 'live' : 'foer';
const af = id => BY_ID.get(id), har = t => me.picks.filter(id => af(id).type === t), ting = () => TRIN.flatMap(har).map(id => ({ id, type: af(id).type }));
/** Hvor langt er talen, set fra denne telefon? Studiet fortæller, hvornår kongen begyndte og sluttede. */
const talen = () => { const t = status.sendt, n = nu() - delay() * 1000; return t?.slut && t.slut <= n ? 'slut' : t && t.start <= n || synlige().length ? 'taler' : nu() - status.lock > 360000 ? 'stille' : 'venter'; };
const TALEN = { venter: ['Klar til talen', 'Vi venter på, at kongen begynder.'], taler: ['Kongen taler', 'Hør efter.'], slut: ['Talen er slut', 'Vi tæller op efter den skrevne tale. Læg ikke telefonen væk.'], stille: ['Kongen taler', 'Vi kan ikke høre talen lige nu. Dine ord bliver talt op bagefter.'] };
const fuld = () => TRIN.every(t => har(t).length === TYPER[t].antal), ej = n => n + (/[sxz]$/i.test(n) ? '’' : 's');
const mig = () => ({ id: me.id, name: me.name, picks: me.picks });
const gaester = () => bord?.aaben ? bord.players : [mig()];
const fejl = m => { if (me && side === 'pak') { nej = esc(m); return bund(); } const f = $('.fejl'); if (f) f.textContent = m; };
// Forsinkelsen gælder hele bordet, medmindre gæsten ser talen et andet sted. Den, der spiller alene, har altid sin egen.
let egen = store.get('forsink'); const delay = () => egen ?? (me?.code ? bord?.delay ?? 0 : 0);
const saet = (el, html) => { if (el.html !== html) { el.html = html; el.innerHTML = html; } }; // Rører kun siden, når noget er nyt, så animationer og fokus får lov at leve.
const ikon = t => box.tegn(t).replace(/viewBox="[^"]+"/, `viewBox="${{ stjerne: '-13 0 40 66', raket: '-8 0 50 92', kanon: '-8 0 62 88' }[t]}"`);
const tryk = '<svg class="tryk" viewBox="0 0 240 40" role="img" aria-label="Nytårstalequiz"><text x="0" y="31" textLength="240" lengthAdjust="spacingAndGlyphs">Nytårstalequiz</text></svg>';
const maerke = '<p class="maerke">Nytårstalequiz<span id="ur"></span></p>';
const fod = () => `<footer><p>En selskabsleg uden forbindelse til Kongehuset. Vi gemmer navn og ord, og navnet ses kun af dem med jeres bordkode. Alt slettes 1. februar 2027.${status.kontakt ? ` Kontakt: ${esc(status.kontakt)}.` : ''}</p>${me ? '<p><button class="link" data-a="flyt">Skift til en anden telefon</button> <button class="link" data-a="slet">Slet mig</button></p>' : ''}</footer>`;

/* Forsiden */
const PRYD = TRIN.flatMap(t => Array.from({ length: TYPER[t].antal }, (_, i) => ({ id: t + i, type: t })));
// Tre rigtige varer med pris. De forklarer point hurtigere end en regel.
const PRISER = `<ul class="priser">${[['Grønland', 'stjerne'], ['Tasmanien', 'raket'], ['Svinemælk', 'kanon']].map(([n, t]) => `<li><i class="vare ${t}"><span>${n}</span></i><b>${TYPER[t].point}<small>point</small></b></li>`).join('')}</ul>`;
function forside() {
  box.aabn(); box.fyld(PRYD); saet(under, fod());
  if (fase() !== 'foer') { saet(oven, `<p class="maerke">Nytårstalequiz</p><div class="forside"><h1>${status.final ? 'Røgen har lagt sig' : 'Kongen er på'}</h1><p class="stor">Kassen er lukket for i år. Har du pakket på en anden telefon, så åbn siden dér.</p></div>`); return saet(box.front, '<a class="knap" href="/tv?demo">Se en øvefinale</a>'); }
  const inv = invited && bord, form = inv ? 'ind' : side;
  saet(oven, `${maerke}<div class="forside">${inv ? `<p>Du er inviteret til</p><h1 class="navn">${esc(bord.name)}</h1>` : '<h1>Hvad siger kongen?</h1>'}<p class="stor">Pak ti ord inden kl. 18 nytårsaften. Siger kongen dit ord, går det af på din mobil.</p>${!inv && form ? '' : PRISER}<p class="stor hook"><b>Flest point vinder. Flest fusere holder tale.</b></p>${inv || form ? '' : '<p class="storskaerm">Stor skærm i stuen? <a href="/tv">Vis gaden på den</a>, eller <a href="/tv?demo">se en øvefinale</a>.</p>'}</div>`);
  const b = `<p class="fejl" role="alert">${esc(besked)}</p>`;
  saet(box.front, ['ind', 'kode', 'start', 'alene'].includes(form)
    ? `<form data-f="${form}">${form === 'kode' ? `<label>Bordkode<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required value="${esc(invited)}"></label>` : ''}<label>Dit navn<input name="name" maxlength="24" autocomplete="given-name" required></label>${b}<button class="knap">${form === 'start' ? 'Start selskabet' : 'Pak min kasse'}</button>${inv ? '' : '<button type="button" class="link" data-a="hjem">Tilbage</button>'}</form>`
    : `<div class="stak">${b}<button class="knap" data-a="start">Start et selskab</button><button class="knap let" data-a="kode">Jeg har en kode</button><div class="bund"><button class="link" data-a="alene">Spil alene</button><span>Gratis. Ingen konto.</span></div></div>`);
}

/* Pakning */
const vare = m => { const p = me.picks.includes(m.id), fyldt = har(m.type).length >= TYPER[m.type].antal, former = alle && m.forms.length > 1; return `<button class="vare ${m.type}" data-id="${m.id}" aria-pressed="${p}" ${fyldt && !p ? 'aria-disabled="true"' : ''}><span>${esc(m.name)}${former ? `<small>${esc(m.forms.join(', '))}</small>` : ''}</span></button>`; };
function hylde() {
  const t = TRIN[trin], s = term.toLowerCase().trim(), ram = m => m.name.toLowerCase().includes(s) || m.forms.some(f => f.includes(s));
  const l = alle ? ORD.filter(m => m.type === t && (!s || ram(m))) : [...new Set([...UDVALGT[t], ...har(t)])].map(af); if (l.length) return l.map(vare).join('');
  const andet = ORD.find(ram); return `<p>${andet ? `»${esc(andet.name)}« hører til under ${TYPER[andet.type].flere}.` : 'Det ord fører vi ikke. Prøv et andet.'}</p>`;
}
function pak() {
  const t = TRIN[trin], x = TYPER[t];
  box.aabn(); saet(under, ''); saet(oven, `${maerke}${me.code ? `<div class="indbyd"><span>${esc(bord?.name ?? 'Jeres bord')} <b>${esc(me.code)}</b></span><button class="link" data-a="del">Inviter</button></div>` : ''}<nav class="faner" aria-label="Kassens tre rum">${TRIN.map((y, i) => `<button data-a="fane" data-n="${i}" ${i === trin ? 'aria-current="step"' : ''} aria-label="${TYPER[y].flere}, ${har(y).length} af ${TYPER[y].antal} pakket">${ikon(y)}${har(y).length} af ${TYPER[y].antal}</button>`).join('')}</nav>
    <div class="tilbud"><div><h1>${x.antal} ${x.flere}</h1><p>${OM[t]}</p></div><p class="splat"><b>${x.point}</b>point</p></div>${alle ? '<input id="q" type="search" placeholder="Søg efter et ord" aria-label="Søg efter et ord">' : ''}<div class="hylde">${hylde()}</div><button class="link" data-a="alle">${alle ? 'Vis kun udvalget' : `Se alle ${x.flere}`}</button>${fuld() ? '' : '<button class="link hojre" data-a="hele">Pak hele kassen for mig</button>'}<p class="svag">Kun hele ord tæller, i de former der står under »Se alle«.</p>`);
  if (alle) $('#q').value = term; bund();
}
function bund() {
  const t = TRIN[trin], mangler = TYPER[t].antal - har(t).length, naeste = TRIN.findIndex(y => har(y).length < TYPER[y].antal);
  saet(box.front, `<p role="status" class="${nej ? 'nej' : ''}">${nej || (mangler ? `Læg ${mangler}${har(t).length ? ' til' : ''} i kassen` : naeste < 0 ? 'Der er ikke plads til mere' : 'Det rum er fuldt')}</p>${mangler ? '<button class="knap let" data-a="tilf">Pak for mig</button>' : naeste < 0 ? '<button class="knap" data-a="luk">Luk kassen</button>' : `<button class="knap" data-a="videre" data-n="${naeste}">Videre til ${TYPER[TRIN[naeste]].flere}</button>`}`);
  box.fyld(ting()); nej = '';
}
function opdater() { oven.html = null; const y = oven.scrollTop; for (const b of oven.querySelectorAll('.vare')) { const m = af(b.dataset.id), p = me.picks.includes(m.id); b.setAttribute('aria-pressed', p); har(m.type).length >= TYPER[m.type].antal && !p ? b.setAttribute('aria-disabled', 'true') : b.removeAttribute('aria-disabled'); } oven.querySelectorAll('.faner button').forEach((b, i) => { b.lastChild.textContent = `${har(TRIN[i]).length} af ${TYPER[TRIN[i]].antal}`; b.setAttribute('aria-label', `${TYPER[TRIN[i]].flere}, ${har(TRIN[i]).length} af ${TYPER[TRIN[i]].antal} pakket`); }); bund(); oven.scrollTop = y; }
function kast(id, fra) { // Varen rejser sig fra hylden og falder ned i kassen
  const e = box.ting(id); if (!e || ro.matches || !fra) return; const s = $('#scene').getBoundingClientRect(), til = e.getBoundingClientRect(), b = e.offsetWidth, h = e.offsetHeight, x1 = til.left + til.width / 2 - s.left - b / 2, y1 = til.top - s.top, x0 = fra.left + fra.width / 2 - s.left - b / 2, y0 = fra.top + fra.height / 2 - s.top - h / 2, top0 = Math.min(y0 - 40, y1 - 90);
  const f = document.createElement('i'); f.className = 'flyv'; f.style.width = b + 'px'; f.innerHTML = box.tegn(af(id).type); $('#scene').append(f); e.classList.add('flyver');
  const v = getComputedStyle(e).getPropertyValue('--v');
  f.animate([{ transform: `translate(${x0}px,${y0}px) rotate(90deg)`, easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${(x0 + x1) / 2}px,${top0}px) rotate(20deg)`, offset: .5, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x1}px,${y1}px) rotate(${v})` }], 430).onfinish = () => { f.remove(); e.classList.remove('flyver'); box.bump(af(id).type === 'kanon' ? 8 : 4); navigator.vibrate?.(af(id).type === 'kanon' ? 30 : 12); };
}

/* Ventetid */
const liste = (h = new Set(), slut = false) => `<ul class="liste">${ting().map(({ id, type }) => `<li data-ord="${id}" class="${h.has(id) ? 'af' : slut ? 'fuser' : ''}">${ikon(type)}<span>${esc(af(id).name)}</span>${h.has(id) ? `<b>+${TYPER[type].point}</b>` : ''}</li>`).join('')}</ul>`;
const HUSE = 'M0 188V132H18V122H26V132H44L58 114L72 132V140H96V118H104V108H110V118H150V136H168L186 116L204 136V128H226';
const by = `<svg class="by" viewBox="0 0 375 188" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#070b1e" d="${HUSE}V188ZM226 188V120H262V46H256V38H262V30L280 0L298 30V38H304V46H298V120H318V136H330L346 118L362 136H375V188Z"/><path fill="#8fb0ff" d="M10 146h6v8h-6zM50 142h7v8h-7zM84 150h6v8h-6zM118 128h6v8h-6zM134 146h6v8h-6zM182 142h7v8h-7zM212 144h6v8h-6zM238 134h6v8h-6zM308 146h6v8h-6zM343 140h7v8h-7z"/><circle cx="280" cy="64" r="13" fill="#fff4d6"/><g id="visere" stroke="#16181d" stroke-linecap="round"><path d="M280 64V58" stroke-width="3.500" transform="rotate(0 280 64)"/><path d="M280 64V53" stroke-width="1.800" transform="rotate(0 280 64)"/></g></svg>`;
function urskive() { const g = $('#visere'); if (!g) return; const m = 18 * 60 - (status.lock - nu()) / 60e3; g.children[0].setAttribute('transform', `rotate(${(m / 2) % 360} 280 64)`); g.children[1].setAttribute('transform', `rotate(${(m * 6) % 360} 280 64)`); }
const etiket = (indhold, h2, r) => `<div class="etiket">${h2 ? `<header><h2>${h2}</h2><span>${r}</span></header>` : ''}${indhold}</div>`;
function klar() {
  const kendte = bord?.players ?? [], ps = kendte.some(p => p.id === me.id) ? kendte : [...kendte, { id: me.id, name: me.name, n: me.picks.length }], mangler = ps.filter(p => p.id !== me.id && p.n < 10).length, f = fuld();
  box.fyld(ting()); f ? box.luk() : box.aabn();
  saet(oven, `<div class="himmel" style="height:100%">${by}<p class="nedtael">Kongen går på om<b id="ur"></b></p>${f ? '<svg class="lunte" viewBox="0 46 375 270" preserveAspectRatio="none" aria-hidden="true"><path id="lunten" fill="none" stroke="#4fae62" stroke-width="5" stroke-linecap="round" d="M188 316C188 268 132 292 112 262C90 228 40 262 36 222C32 188 92 190 120 206C160 228 214 214 214 176"/><g id="glod" stroke="#fff3c0" stroke-width="2" stroke-linecap="round"></g></svg>' : ''}</div>`);
  saet(box.front, `${f ? '<div class="tapen"></div>' : ''}${etiket(me.picks.length ? liste() : '<p>Kassen er tom endnu.</p>', esc(ej(me.name)) + ' kasse', f ? gemtOrd() : `Mangler ${10 - me.picks.length} ord`)}${f ? `<p class="advarsel"><svg viewBox="0 0 44 40" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><path d="M12 32V6M4 14L12 5L20 14M32 32V6M24 14L32 5L40 14M2 38H42"/></svg>Må først åbnes, når kongen taler. Opbevares uden for svigerfars rækkevidde.</p>` : ''}${tryk}`);
  const byt = f ? '<button class="link" data-a="pak">Byt noget ud</button>' : '<button class="knap bred" data-a="pak">Pak færdig</button>';
  const flytning = tilbud ? `<section class="tilflyt"><h2>Du er inviteret til ${esc(tilbud.name)}</h2><p>${me.code ? `Du sidder ved ${esc(bord?.name ?? 'et andet bord')}. ` : ''}Dine ord følger med, hvis du flytter.</p><p class="fejl" role="alert"></p><button class="knap bred" data-a="skiftbord">Flyt derhen</button><button class="knap let bred" data-a="bliv">Bliv, hvor jeg er</button></section>` : '';
  saet(under, `${flytning}${me.code ? `${f ? '<button class="knap bred" data-a="del">Inviter gæster</button>' : ''}${byt}${f ? '' : '<button class="knap let bred" data-a="del">Inviter gæster</button>'}<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><div class="qrk"><div class="qr">${qr}</div><span>Skan, eller sig koden højt<b class="kode">${esc(me.code)}</b></span></div>
      <ul class="rk">${ps.map(p => { const n = p.id === me.id ? me.picks.length : p.n; return `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${n === 10 ? p.id === me.id && !sikret() ? 'Gemmer' : 'Pakket' : n ? `Mangler ${10 - n} ord` : 'Pakker'}</span></li>`; }).join('')}</ul>${ps.length > 1 && !mangler && f && sikret() ? '<p style="margin-top:12px"><b>Alle er klar.</b></p>' : ''}</section>`
    : `${byt}<section><h2>Er I flere?</h2><button class="knap bred" data-a="nytbord">Start et selskab</button><form data-f="saet"><label>Eller sæt dig ved et bord<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Kode" required></label><p class="fejl" role="alert"></p><button class="knap let bred">Sæt mig ved bordet</button></form></section>`}
    <section><h2>Sådan gør du kl. 18</h2><ol class="saadan"><li>Se eller hør talen, som I plejer. I behøver ikke være samme sted.</li><li>Læg telefonen foran dig med siden åben. Den siger ikke en lyd.</li><li>Siger kongen et af dine ord, går det af helt af sig selv.</li></ol></section>
    ${me.code ? `<section><h2>Har I en fælles skærm?</h2>${bord?.skaerm ? '<p>Den er koblet på. Finalen kører dér efter talen, og bagefter kommer resultatet her.</p><button class="link" data-a="udenskaerm">Vi bruger den ikke alligevel</button>' : `<p>Så åbn <b>${esc(location.host)}/tv</b> på den, og tast koden. Finalen kører dér efter talen. Ellers klarer telefonerne det hele selv.</p>`}</section>` : ''}${fod()}`);
  if (me.code && !qr) api('qr?b=' + me.code).then(x => { qr = x.svg; if ($('.qr')) $('.qr').innerHTML = qr; }).catch(() => {});
  lunte(); urskive();
}
function lunte() { const p = $('#lunten'); if (!p) return; const L = p.getTotalLength(), d = Math.min(1, Math.max(0, (status.lock - nu()) / 36e5 * 2.2)); p.style.strokeDasharray = `${L * d} ${L}`; const q = p.getPointAtLength(L * d); $('#glod').innerHTML = `<circle cx="${q.x}" cy="${q.y}" r="4" fill="#fff" stroke="none"/><path d="${Array.from({ length: ro.matches ? 0 : 9 }, () => { const a = Math.random() * 6.28, r = 7 + Math.random() * 13; return `M${q.x + Math.cos(a) * 5} ${q.y + Math.sin(a) * 5}L${q.x + Math.cos(a) * r} ${q.y + Math.sin(a) * r}`; }).join('')}"/>`; }

/* Under talen. vist er de ord, der er gået af på skærmen. set er dem, der er sat i kø. */
const synlige = () => status.live.filter(x => x.at + delay() * 1000 <= nu() && BY_ID.has(x.id));
const vist = new Set(), koe = []; let gang = false, sidst = '', lukSkaal = null;
const point = () => stilling([mig()], vist)[0].point;
function live() {
  box.aabn(); box.fyld(ting(), vist);
  saet(oven, `<div class="himmel" style="height:100%">${by}<div class="stand"><p><span id="talen"></span><br><span class="sidst" id="sidst"></span></p><div><b id="pt"></b>point</div></div></div>`);
  saet(box.front, etiket(me.picks.length ? liste(vist) : '<p>Du nåede ikke at pakke en kasse. Hold øje med de andres.</p>') + tryk);
  const hvor = talen(); $('#talen').textContent = TALEN[hvor][0]; $('#sidst').textContent = hvor === 'slut' ? TALEN.slut[1] : sidst || TALEN[hvor][1]; $('#pt').textContent = point(); urskive(); bordet();
}
function bordet() {
  const flere = me.code && gaester().length > 1;
  saet(under, `${tabt ? '<section><p><b>Din sidste ændring nåede ikke frem inden kl. 18.</b> Det er kassen her på skærmen, der tæller.</p></section>' : ''}${me.code ? `<section><h2>Stillingen ved bordet</h2><p class="svag">Foreløbige point. Den skrevne tale afgør.</p><ol class="rk">${stilling(gaester(), vist).slice(0, 40).map(p => `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${p.point}</span></li>`).join('')}</ol></section>` : ''}
    <section><h2>Kommer fyrværkeriet før kongen?</h2><p>Så er jeres billede bagud. ${flere && egen === null ? 'Forsink hele bordet, til det passer.' : 'Forsink din telefon, til det passer.'}</p><div class="skru"><button data-a="minus" aria-label="Mindre forsinkelse">−</button><b>${delay()} sek.</b><button data-a="plus" aria-label="Mere forsinkelse">+</button></div>${flere ? `<button class="link" data-a="egen">${egen === null ? 'Jeg ser talen et andet sted end de andre' : 'Følg bordets forsinkelse igen'}</button>` : ''}<p class="fejl" role="alert"></p></section>${me.code ? '' : '<section><p class="svag">Pointene er foreløbige. Den skrevne tale afgør.</p></section>'}`);
}
function hoer() { // Sætter det i kø, der er blevet synligt siden sidst.
  const syn = synlige(), foerste = set === null, nye = syn.filter(x => !set?.has(x.id)), nuv = new Set(syn.map(x => x.id)); let ret = false;
  for (const id of vist) if (!nuv.has(id)) { vist.delete(id); ret = true; if (me.picks.includes(id)) sidst = `Vi hørte forkert. ${af(id).name} er taget af igen.`; } // Studiet har fortrudt et ord.
  set = nuv;
  for (const x of nye) {
    const hvem = gaester().filter(p => p.picks?.includes(x.id));
    if (!hvem.length || foerste && nu() - x.at - delay() * 1000 > 20000) { vist.add(x.id); ret = true; } else koe.push([x.id, hvem]); // Genindlæst side skal ikke skyde det hele af igen.
  }
  if (ret && side === 'live') live(); if (koe.length && !gang) afvikl();
}
async function afvikl() { gang = true; try { while (koe.length && side === 'live') { sky.tempo = koe.length > 2 ? 1.8 : 1; const [id, hvem] = koe.shift(); if (set.has(id)) await fyr(id, hvem); } } finally { gang = false; } }
async function fyr(id, hvem) {
  const m = af(id), e = box.ting(id), c = $('#himmel').getBoundingClientRect(), mit = hvem.some(p => p.id === me.id), andre = hvem.filter(p => p.id !== me.id).map(p => p.name); let x = c.width / 2, y = c.height * .6;
  const navne = andre.length > 3 ? `${andre.slice(0, 2).join(', ')} og ${andre.length - 2} til` : andre.join(' og ');
  if (e && mit) {
    const r = e.getBoundingClientRect(); x = r.left + r.width / 2 - c.left; y = r.top - c.top + 6;
    if (!ro.matches && !document.hidden) { const ms = m.type === 'kanon' ? 460 : 260; e.animate([{ transform: 'rotate(var(--v))' }, { transform: 'rotate(-9deg) translateY(-7px)' }, { transform: 'rotate(8deg) translateY(-10px)' }, { transform: 'rotate(-5deg) translateY(-14px)' }], { duration: ms }); await sov(ms); }
  }
  if (side !== 'live') return; vist.add(id); const foer = $('#pt').textContent;
  sidst = mit ? `Han sagde ${m.name}.` : `${m.name}, sagde han. Det var ${ej(navne)}.`; live(); $('#hoer').textContent = `Kongen sagde ${m.name}. ${TYPER[m.type].point} point til ${mit ? 'dig' : navne}.`;
  const pt = $('#pt'); if (pt.textContent !== foer) { pt.classList.remove('op'); void pt.offsetWidth; pt.classList.add('op'); }
  if (m.type === 'kanon') { box.bump(16); await skaal(m, mit, navne, x + c.left, y + c.top); } else if (mit) { box.bump(m.type === 'raket' ? 9 : 4); if (m.type === 'stjerne') navigator.vibrate?.(90); await sky.skyd(m.type, m.name, x, y); } else { sky.fjern(); await sov(700); }
}
const skaal = (m, mit, navne, x, y) => skilt(['SK', 'ÅL'], `Kongen sagde »${m.name}«`, mit ? `${navne ? `Du og ${navne}` : 'Du'} får 10 point. Op at stå, og hold telefonen i vejret. Sofaen er tilladt.` : `${navne} får 10 point. Du skal op at stå alligevel.`, { x, y, sek: 6.5 });
/** Hele telefonen som ét skilt. Hver linje fylder bredden, og højden strækkes, så linjerne fylder resten, som bogtryk på en plakat. */
function skilt(linjer, h2, p, { x = innerWidth / 2, y = innerHeight * .7, sek = 0, stil = '', papir = true } = {}) {
  const s = $('#skaal'), b = $('.bogstaver', s), W = innerWidth, k = $('.besked', s); s.className = stil; b.setAttribute('aria-label', linjer.join(' '));
  k.innerHTML = `<h2>${esc(h2)}</h2><p>${esc(p)}</p>${sek ? '' : '<button class="knap videreknap">Videre</button>'}`; s.hidden = false;
  const g = document.createElement('canvas').getContext('2d'); g.font = '950 200px Smal'; const n = linjer.length, H = innerHeight - k.offsetHeight - 24 - 12 * (n - 1), R = linjer.map(l => { const q = g.measureText(l); return { l, x: q.actualBoundingBoxLeft, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, a: q.actualBoundingBoxAscent }; }).map(q => ({ ...q, sx: Math.min((W - 24) / q.w, 3.4) }));
  const fuld = R.reduce((a, q) => a + q.a * q.sx * 1.45, 0), f = Math.min(1, H / fuld); let oy = 12 + Math.max(0, H - fuld * f) / 2, nr = 0;
  b.innerHTML = `<svg aria-hidden="true">${R.map(q => { const sy = q.sx * 1.45 * f, y0 = oy += q.a * sy; oy += 12; return `<g transform="translate(${(W - q.w * q.sx) / 2 + q.x * q.sx} ${y0}) scale(${q.sx} ${sy})">${[...q.l].map((c, j, l) => `<text x="${g.measureText(l.slice(0, j).join('')).width}" style="--n:${n === 2 && l.length === 2 ? nr++ : (nr++) * .4}">${esc(c)}</text>`).join('')}</g>`; }).join('')}</svg>`;
  if (!ro.matches) s.classList.add('ryst'); if (papir) { blaes(x, Math.min(y, innerHeight * .75), 160); setTimeout(() => s.hidden || blaes(W / 2, innerHeight * .5, 60), 800); } navigator.vibrate?.([200, 80, 200, 80, 500]);
  return new Promise(r => { let t; const luk = () => { clearTimeout(t); s.hidden = true; s.onclick = lukSkaal = null; r(); }; if (sek) t = setTimeout(luk, sek * 1000); lukSkaal = luk; setTimeout(() => { if (lukSkaal === luk) { s.onclick = luk; $('.videreknap', s)?.focus({ preventScroll: true }); } }, 900); });
}

/* Efter talen */
let iGang = false;
const paaSkaerm = () => me.code && bord?.skaerm && !visFinale, aabnet = f => store.get('aabnet') === f.at || me.code && bord?.skaerm && bord.shown === f.at;
function slut() {
  if (iGang) return; koe.length = 0; lukSkaal?.(); const f = status.final, h = new Set(f.hits); box.aabn();
  if (!aabnet(f)) { // Er der en fælles skærm, venter telefonen på den. Ellers åbner gæsterne selv, helst på samme tid.
    const s = paaSkaerm(); box.fyld(ting());
    saet(oven, `<div class="himmel" style="height:100%">${by}<div class="slut">${s ? '<h1>Se på skærmen</h1><p>Talen er talt op. Nu kører I finalen sammen, og resultatet kommer her bagefter.</p>' : `<h1>Kongen har talt</h1><p>${gaester().length > 1 ? 'Tæl ned fra tre, og tryk på samme tid.' : 'Din kasse skal gøres op.'}</p>`}</div></div>`);
    saet(box.front, `<div class="stak">${s ? '<button class="knap let" data-a="spring">Vi har ingen skærm, vis det her</button>' : `<button class="knap" data-a="aabn">Åbn resultatet</button>${gaester().length > 1 ? '<button class="link" data-a="skaerm">Vi kører finalen på en fælles skærm</button>' : ''}`}<p class="fejl" role="alert"></p></div>${tryk}`);
    saet(under, s ? `<section><p>Ikke i gang endnu? Åbn <b>${esc(location.host)}/tv</b> på skærmen, og tast koden <b>${esc(me.code)}</b>.</p></section>` : ''); return urskive();
  }
  const rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], sidste = rang.length > 1 && taber(rang), over = f.hist.filter(([p]) => p > jeg.point).reduce((a, [, n]) => a + n, 0), i = f.hist.reduce((a, [, n]) => a + n, 0), fus = me.picks.length - jeg.ramt.length;
  box.fyld(ting(), h);
  saet(oven, `<div class="himmel" style="height:100%">${by}<div class="slut"><p>${esc(me.name)}, du fik</p><b class="tal">${jeg.point}</b><p>point</p>${me.picks.length ? `<p class="land">Nr. ${nr(over + 1)} af ${nr(i)} i hele landet</p>` : ''}</div></div>`);
  saet(box.front, etiket(me.picks.length ? liste(h, true) : '<p>Du nåede ikke at pakke en kasse.</p>', esc(ej(me.name)) + ' kasse', `${fus} ${fus === 1 ? 'fuser' : 'fusere'}`) + tryk);
  saet(under, `${me.code ? `<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><ol class="rk">${rang.map(p => `<li class="${p.id === me.id ? 'mig' : ''}"><i>${plads(rang, p)}.</i><em>${esc(p.name)}</em><span>${p.point}</span></li>`).join('')}</ol></section>${sidste ? `<section><h2>${esc(sidste.name)} holder talen</h2><p class="tale">${esc(tale(sidste))}</p></section>` : ''}` : ''}${fod()}`); urskive();
}
/** Finalen på telefonen: kassen gøres op ord for ord, vinderen bliver et skilt, og den med flest fusere får talen i hånden. */
async function gennemgang() {
  if (iGang) return; const f = status.final, h = new Set(f.hits), rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], top = rang[0].point, vindere = top ? rang.filter(p => p.point === top) : [], sidste = rang.length > 1 && taber(rang), videre = () => side === 'final' && status.final?.at === f.at;
  iGang = true;
  try {
    box.fyld(ting()); saet(under, ''); saet(oven, `<div class="himmel" style="height:100%">${by}<div class="slut"><p>Kassen gøres op</p><b class="tal" id="pt">0</b><p>point</p></div></div>`); saet(box.front, etiket(me.picks.length ? liste() : '<p>Du nåede ikke at pakke en kasse.</p>') + tryk); urskive(); box.front.html = null; scrollTo(0, 0); await sov(700); let sum = 0; const takt = 5400 / Math.max(1, me.picks.length); // Alle telefoner er lige længe om det, så ingen kasse røber vinderen.
    for (const { id, type } of ting()) {
      if (!videre()) return; const li = $(`[data-ord="${id}"]`), e = box.ting(id);
      if (h.has(id)) { li.classList.add('af'); li.insertAdjacentHTML('beforeend', `<b>+${TYPER[type].point}</b>`); e.classList.add('brugt'); $('#pt').textContent = sum += TYPER[type].point; box.bump(type === 'kanon' ? 14 : 6); sky.fjern(); navigator.vibrate?.(type === 'kanon' ? 200 : 60); } else li.classList.add('fuser'); await sov(takt);
    }
    if (!me.picks.length) await sov(takt); await sov(900); if (!videre()) return;
    if (rang.length > 1) {
      const n = vindere.map(p => p.name), jegVandt = vindere.some(p => p.id === me.id), alene = n.length === 1, navn = alene ? n[0].toUpperCase().split(' ') : [];
      if (!n.length) await skilt(['PFFF'], 'Ikke ét ord gik af', 'Kongen vandt. Skål alligevel.', { stil: 'fuserskilt', papir: false });
      else if (jegVandt) await skilt(alene ? ['DU', 'VANDT'] : ['DELT', 'SEJR'], `${top} point${alene ? ' og aftenens bedste kasse' : ', side om side'}`, alene ? 'Hold telefonen i vejret, til nogen klapper.' : `${n.join(' og ')} vandt. Hold telefonerne i vejret.`, { stil: 'vinderskilt' });
      else await skilt(alene ? [...navn.length > 2 ? [navn.slice(0, -1).join(' '), navn.at(-1)] : navn, 'VANDT'] : ['DELT', 'SEJR'], alene ? `${n[0]} fik ${top} point` : `${n.join(' og ')} fik ${top} point`, `Du fik ${jeg.point}. Klap pænt.`, { stil: 'vinderskilt', papir: false });
      if (!videre()) return; if (sidste && sidste.id === me.id) { $('#oplaes').innerHTML = `<h1>Du holder talen</h1><p class="svag">Flest fusere. Rejs dig, slå på glasset, og læs højt.</p><p class="tale">${esc(tale(sidste))}</p><button class="knap" data-a="oplaest">Skål og tak</button>`; $('#oplaes').hidden = false; }
    }
    store.set('aabnet', f.at);
  } finally { iGang = false; } if (side === 'final') vis(true);
}

function vis(op) {
  if (!status) return; if (!status.final) $('#oplaes').hidden = true; const foer = document.body.dataset.side;
  if (me) { const f = fase(); side = f === 'foer' ? side === 'pak' ? 'pak' : 'klar' : f; }
  const nyt = me ? side : 'forside'; document.body.dataset.side = nyt; $('[name=theme-color]').content = nyt === 'pak' || nyt === 'forside' ? '#ffd21f' : '#0a1230';
  ({ forside, pak, klar, live, final: slut })[nyt](); tik(); if (nyt === 'live' && foer !== nyt) box.bump(10); if (op) scrollTo(0, 0);
}
/* Kassen ligger på telefonen, til serveren har kvitteret for netop den udgave. Først da står der gemt. */
let udgave = 0, kvit = 0, gemFejl = false; const sikret = () => kvit === udgave, gemtOrd = () => sikret() ? 'Gemt, 10 ord' : gemFejl ? 'Ikke gemt endnu' : 'Gemmer …';
async function gem() { // Én ad gangen, og altid den nyeste kasse.
  udgave++; store.set('kladde', { id: me.id, picks: me.picks }); if (gem.i) return; gem.i = true;
  while (me && !sikret()) { const n = udgave; try { await api('kasse', { picks: me.picks }); kvit = n; gemFejl = false; if (sikret()) store.set('kladde', null); } catch (e) {
    if (e.status === 0 || e.status >= 500) { gemFejl = true; fejl(e.message); net(); if (side === 'klar') klar(); await new Promise(r => setTimeout(r, 3000)); }
    else if (e.status === 401) { glem(); besked = e.message; vis(true); }
    else { try { me = await api('me'); kvit = udgave; gemFejl = false; store.set('kladde', null); tabt = nu() >= status.lock; } catch { await new Promise(r => setTimeout(r, 3000)); } await hentStatus().catch(() => {}); vis(); } } }
  gem.i = false; net(); if (me && side === 'klar') klar();
}
function glem() { store.set('fyr', null); store.set('kladde', null); me = null; side = ''; kvit = udgave; gemFejl = false; }
/** Siger til, når forbindelsen er væk, så stilhed ikke ligner en kedelig tale. */
let mistet = 0, spurgt = 0;
function net() {
  const vaek = !!me && !!status && (mistet >= 2 || gemFejl || navigator.onLine === false || spurgt && Date.now() - spurgt > 8000), n = $('#net'); if (n.hidden === !vaek) return; n.hidden = !vaek;
  n.textContent = !vaek ? '' : sikret() ? 'Ingen forbindelse. Vi prøver igen. Din kasse er gemt.' : 'Ingen forbindelse. Kassen ligger på telefonen og bliver sendt, så snart der er net.';
}
addEventListener('offline', net); addEventListener('online', () => { net(); if (status) runde(); });
addEventListener('pagehide', () => { if (!sikret() && me) fetch('/api/kasse', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + store.get('fyr'), 'Content-Type': 'application/json' }, body: JSON.stringify({ picks: me.picks }) }).catch(() => {}); });
async function kopier(u, el, ok) { try { await navigator.clipboard.writeText(u); el.textContent = ok; } catch { prompt('Kopiér linket', u); } }
async function forsink(d) {
  const s = Math.min(120, Math.max(0, delay() + d)); if (egen !== null || !me.code) { store.set('forsink', egen = s); return live(); }
  const foer = bord.delay; bord.delay = s; live(); try { await api('forsink', { sek: s }); } catch (e) { bord.delay = foer; live(); fejl(e.message); }
}

const klik = {
  start() { side = 'start'; besked = ''; vis(true); }, kode() { side = 'kode'; besked = ''; vis(true); }, alene() { side = 'alene'; besked = ''; vis(true); }, hjem() { side = ''; besked = ''; vis(true); },
  alle() { alle = !alle; term = ''; pak(); tik(); }, pak() { side = 'pak'; trin = Math.max(0, TRIN.findIndex(t => har(t).length < TYPER[t].antal)); alle = false; term = ''; vis(true); },
  fane(el) { trin = +el.dataset.n; alle = false; term = ''; pak(); tik(); oven.scrollTop = 0; }, videre(el) { klik.fane(el); },
  async tilf(_, t = TRIN[trin]) { const fri = bland(UDVALGT[t].filter(id => !me.picks.includes(id))); for (const id of fri) { if (side !== 'pak' || har(t).length >= TYPER[t].antal) break; laeg(id); await sov(110); } },
  async hele() { if (klik.hele.i) return; klik.hele.i = true; try { for (let i = 0; i < TRIN.length && side === 'pak'; i++) { if (har(TRIN[i]).length >= TYPER[TRIN[i]].antal) continue; trin = i; alle = false; term = ''; pak(); tik(); oven.scrollTop = 0; await klik.tilf(null, TRIN[i]); await sov(350); } } finally { klik.hele.i = false; } },
  async skiftbord(el) { el.disabled = true; try { me = { ...await api('bord', { code: tilbud.code }), picks: me.picks }; tilbud = null; bord = null; qr = ''; await hentBord(); vis(true); } catch (e) { fejl(e.message); el.disabled = false; } }, bliv() { tilbud = null; vis(true); },
  async luk() { box.luk(); await sov(80); side = 'klar'; vis(true); setTimeout(() => navigator.vibrate?.(25), 1100); hentBord().then(() => side === 'klar' && klar()).catch(() => {}); },
  async del(el) { const u = `${location.origin}/?b=${me.code}`; if (navigator.share) try { return await navigator.share({ title: 'Nytårstalequiz', text: `Hvad siger kongen i nytårstalen? Pak dine ti ord inden kl. 18 nytårsaften. Vi sidder ved bord ${me.code}.`, url: u }); } catch (e) { if (e.name === 'AbortError') return; } await kopier(u, el, 'Linket er kopieret'); },
  async nytbord() { try { me = { ...await api('bord', { ny: true }), picks: me.picks }; await hentBord(); vis(); } catch (e) { fejl(e.message); } },
  flyt(el) { return kopier(`${location.origin}/#t=${store.get('fyr')}`, el, 'Kopieret. Åbn linket på den nye telefon, og del det ikke'); },
  async slet() { if (!confirm('Slet dit navn og din kasse?')) return; try { await api('slet', {}); glem(); bord = null; qr = ''; tilbud = null; besked = 'Du er slettet.'; vis(true); } catch (e) { alert(e.message); } },
  minus() { return forsink(-5); }, plus() { return forsink(5); }, spring() { visFinale = true; vis(true); }, aabn() { return gennemgang(); }, oplaest() { $('#oplaes').hidden = true; },
  egen() { store.set('forsink', egen = egen === null ? delay() : null); live(); },
  async skaerm() { try { await api('skaerm', { code: me.code, paa: true }); bord.skaerm = true; visFinale = false; vis(true); } catch (e) { fejl(e.message); } },
  async udenskaerm() { try { await api('skaerm', { code: me.code, paa: false }); bord.skaerm = false; vis(); } catch (e) { fejl(e.message); } },
};
function laeg(id) { const fra = $(`.vare[data-id="${id}"]`)?.getBoundingClientRect(); me.picks.push(id); gem(); opdater(); kast(id, fra); }
document.body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'), v = e.target.closest('.vare'); if (a) return klik[a.dataset.a]?.(a); if (!v || side !== 'pak') return;
  const id = v.dataset.id, t = af(id).type;
  if (me.picks.includes(id)) { me.picks = me.picks.filter(x => x !== id); gem(); opdater(); } else if (har(t).length < TYPER[t].antal) laeg(id); else { nej = `Der er kun plads til ${TYPER[t].antal}. Tag et op først`; bund(); box.bump(3); }
});
document.body.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; $('.hylde').innerHTML = hylde(); oven.html = null; } });

document.body.addEventListener('submit', async e => {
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
      spurgt = Date.now(); await hentStatus(); spurgt = 0; mistet = 0; f = fase();
      if (me?.code && (Date.now() - bordAt > (f === 'live' ? 20000 : f === 'final' ? 8000 : 18000) || !bord || f !== 'foer' && !bord.aaben)) { bordAt = Date.now(); await hentBord(); }
      if (f !== sidsteFase) { sidsteFase = f; if (f === 'live') vaagen(); vis(true); }
      else if (me && side === 'live') { if (!skriver()) live(); } else if (me && side !== 'pak' && !skriver()) vis();
    }
  } catch { mistet++; } spurgt = 0; net();
  // Hurtigt, mens kongen taler. Er der gået fire minutter uden nye ord, er han nok færdig, og så spørger vi sjældnere.
  const stille = f === 'live' && !status.final && nu() - Math.max(status.lock + 1200000 * !status.live.length, ...status.live.map(x => x.at)) > 240000 && !(status.sendt?.slut && nu() - status.sendt.slut < 1200000), slut = status?.sendt?.slut && !status.final;
  timer = setTimeout(runde, f === 'live' ? stille ? 12000 + Math.random() * 6000 : slut ? 5000 + Math.random() * 2000 : 2500 + Math.random() * 1000 : f === 'final' ? me?.code && bord?.skaerm && !bord.shown ? 9000 + Math.random() * 3000 : 60000 : 18000 + Math.random() * 6000);
}
let laas; async function vaagen() { try { if (me && fase() === 'live' && !document.hidden && (!laas || laas.released)) laas = await navigator.wakeLock?.request('screen'); } catch { /* ikke muligt */ } }
addEventListener('visibilitychange', () => { if (!document.hidden && status) { runde(); vaagen(); } });
addEventListener('pointerdown', vaagen);
function tik() { const u = $('#ur'); if (!u) return; const t = countdown(status.lock - nu()); if (u.textContent !== t) u.textContent = t; }
setInterval(() => { if (side === 'klar' && !document.hidden) lunte(); }, 110); setInterval(() => side === 'klar' && urskive(), 10000);
setInterval(() => {
  if (!status) return; const f = fase(); tik();
  if (sidsteFase === 'foer' && f === 'live') { sidsteFase = f; vaagen(); vis(true); clearTimeout(timer); timer = setTimeout(runde, Math.random() * 4000); } // Spredt, så alle ikke spørger i samme sekund.
  if (me && f === 'live') hoer(); if (sidsteFase === 'live' && f === 'final') { sidsteFase = f; vis(true); clearTimeout(timer); timer = setTimeout(runde, Math.random() * 1500); } net();
}, 500);
(async function start() {
  try {
    document.fonts.load('900 20px Smal').catch(() => {});
    await hentStatus();
    if (store.get('fyr')) try {
      me = await api('me'); const k = store.get('kladde'); // Ord, der ikke nåede serveren, før siden blev lukket.
      if (k && k.id === me.id && fase() === 'foer') { me.picks = k.picks.filter(id => BY_ID.has(id)); gem(); } else if (k) { tabt = k.id === me.id && k.picks.join() !== me.picks.join(); store.set('kladde', null); }
    } catch (e) { if (e.status !== 401) throw e; glem(); }
    if (!me && /^[A-Z]{5}$/.test(invited)) try { bord = await api('bord?b=' + invited); } catch (e) { if (e.status === 0) throw e; besked = 'Bordet i linket findes ikke. Tjek koden, eller start et selskab.'; }
    if (me && !me.code && invited && fase() === 'foer') try { me = await api('bord', { code: invited }); } catch { /* kan gøres i hånden */ }
    if (me?.code && /^[A-Z]{5}$/.test(invited) && invited !== me.code && fase() === 'foer') try { tilbud = await api('bord?b=' + invited); } catch { /* bordet findes ikke, så bliv */ }
    if (me && invited) history.replaceState(null, '', location.pathname);
    await hentBord(); bordAt = Date.now(); sidsteFase = fase(); if (me && !me.picks.length && !tilbud) side = 'pak'; vis(true); if (tilbud) scrollTo(0, under.offsetTop); vaagen(); timer = setTimeout(runde, 3000);
  } catch (e) { saet(oven, `${maerke}<div class="forside"><h1>Hov</h1><p class="stor">${esc(e.message)}</p></div>`); saet(box.front, '<button class="knap">Prøv igen</button>'); $('.knap').onclick = () => location.reload(); }
})();
