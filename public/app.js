import { LISTE, AARET, TYPER, BY_ID, ANTAL, OPLAES } from './ord.js';
import { resten, satser } from './kupon.js';
import { $, esc, nr, store, api, talt, stil, nu, countdown, snart, stilling, foerer, plads } from './common.js';
import { papir } from './papir.js';
import { taler, sig } from './konge.js';
import { t, skift, engelsk } from './sprog.js';
const ro = matchMedia('(prefers-reduced-motion: reduce)'), sov = ms => new Promise(r => setTimeout(r, ro.matches ? 0 : ms));
const oven = $('#top'), under = $('#under'), front = $('#front'), blaes = papir($('#papir'));
const invited = new URLSearchParams(location.search).get('b')?.toUpperCase().slice(0, 5) ?? '';
const moved = /^#t=([0-9a-f]{48})$/.exec(location.hash);
// Har telefonen allerede en gæst, spørger vi. Ellers kunne et fremmed link tage ens ord.
if (moved) { const har = store.get('fyr'); if (!har || har === moved[1] || confirm(t('Linket skifter telefonen til en anden gæst, og så kan du ikke længere se dine egne ord her. Vil du det?'))) store.set('fyr', moved[1]); history.replaceState(null, '', location.pathname); }
talt(store.get('fyr') ? 'spiller' : invited ? 'invitation' : 'forside');
let me = null, status = null, bord = null, side = '', term = '', qr = '', set = null, visFinale = false, besked = '', tilbud = null, tabt = false;

// Resultatet venter lige så længe som ordene, så ingen ser det før kongens sidste ord.
const fase = () => status.final && (nu() >= status.final.at + delay() * 1000 || store.get('aabnet') === status.final.at) ? 'final' : nu() >= status.lock ? 'live' : 'foer';
const af = id => BY_ID.get(id), ting = () => me.picks.map(af).sort((a, b) => a.point - b.point);
/** Hvor langt er talen, set fra denne telefon? Studiet fortæller, hvornår kongen begyndte og sluttede. */
const talen = () => { const t = status.sendt, n = nu() - delay() * 1000; return t?.slut && t.slut <= n ? 'slut' : t && t.start <= n || synlige().length ? 'taler' : nu() - status.lock > 360000 ? 'stille' : 'venter'; };
const TALEN = { venter: ['Klar til talen', 'Vi venter på, at kongen begynder.'], taler: ['Kongen taler', 'Hør efter.'], slut: ['Talen er slut'], stille: ['Kongen taler', 'Vi kan ikke høre talen lige nu. Dine ord bliver talt op bagefter.'] };
const fuld = () => me.picks.length === ANTAL, ej = n => n + (/[sxz]$/i.test(n) ? '’' : 's');
const mig = () => ({ id: me.id, name: me.name, picks: me.picks });
const gaester = () => bord?.aaben ? bord.players : [mig()];
const fejl = m => { const f = $('.fejl'); if (f) f.textContent = m; };
// Forsinkelsen gælder hele bordet, medmindre gæsten ser talen et andet sted. Den, der spiller alene, har altid sin egen.
let egen = store.get('forsink'); const delay = () => egen ?? (me?.code ? bord?.delay ?? 0 : 0);
const saet = (el, html) => { if (el.html !== html) { el.html = html; el.innerHTML = html; } }; // Rører kun siden, når noget er nyt, så animationer og fokus får lov at leve.
const maerkat = m => `<i class="pris ${m.type}">${m.point}</i>`;
const maerke = `<p class="maerke">Nytårstalequiz${skift}<span id="ur"></span></p>`;
const fod = () => `<footer><p>Et gratis hobbyprojekt. Kongehuset har ikke noget med det at gøre.</p>${fase() === 'foer' ? `<details><summary>Sådan tæller vi point</summary><p>Et ord giver kun point én gang, også selv om kongen siger det ti gange. I må gerne vælge det samme ord.</p><p>Bøjninger tæller med. Det gør ord, der bare minder om det, ikke. Er du i tvivl, så søg på ordet i listen. Der står, hvad der tæller.</p><p>Du kan bytte ord helt frem til kl. 18. Når du ikke at vælge ti, spiller du bare med dem, du har.</p><p>En computer læser DR’s undertekster og lytter til talen, og værten lytter med og retter, hvis den hører forkert. Det afgør spillet, så resultatet kommer lige efter talen. Har flere lige mange point, deler de sejren.</p></details><br>` : ''}<details><summary>Dine oplysninger</summary><p>Jeg gemmer dit kaldenavn, dine ord og dit bord, for ellers kan spillet ikke køre. Loven kalder det legitim interesse. De andre ved bordet kan se dit navn. Fra kl. 17.50 ser de også det ord, du satser på, og fra kl. 18 resten. Alle andre i landet ser kun tal.</p><p>Jeg tæller også, hvor mange der åbner siden, hvornår de gør det, hvilken side de kommer fra, cirka hvilken by de er i, og om de sidder med en telefon eller en computer. Det er kun tællere uden navn og IP-adresse, så jeg kan ikke se, om to besøg er fra dig. Din telefon husker dig, så du kan finde tilbage til dine ord. Der er ingen cookies, og jeg følger dig ikke andre steder.</p><p>Taster nogen en forkert studiekode, gemmes en kodet udgave af IP-adressen. Data ligger hos Supabase i Frankfurt, og siden kører hos Vercel. De kan behandle tekniske data uden for EU.</p><p>Det hele bliver slettet 1. februar 2027, og beskeder til mig 1. marts. Vil du slettes før, så tryk på »Slet mig«.</p><p>Jeg hedder Andreas Svane. Jeg har lavet spillet og er ansvarlig for dine data. <a href="/kontakt">Skriv til mig</a>, hvis du vil se eller have rettet noget, eller hvis du ikke vil have, at jeg bruger det. Du kan også klage til Datatilsynet.</p></details><p><a class="link" href="/kontakt">Kontakt</a></p>${me ? '<p><button class="link" data-a="flyt">Skift til en anden telefon</button> <button class="link" data-a="slet">Slet mig</button></p>' : ''}</footer>`;

/* Forsiden */
// Tre rigtige ord med pris. Et tryk lader kongen sige ordet, og så er spillet forklaret.
const PROEV = [['groenland', 'nok'], ['tasmanien', 'måske'], ['flaeskesteg', 'næppe']];
const tag = e => { const f = $('.taler', e); if (!f || f.klar) return null; f.klar = true; return f; };
// Mest valgt i 2026, talt op om aftenen den 31. december. Gæsternes ord slettes 1. februar, så tallene står her. Skal væk inden næste tale.
const VALGT = [['gud-bevare-danmark', 199], ['ai', 127], ['agf', 117], ['groenland', 110], ['menneskeskabt', 105]];
/** Forsiden efter talen, til den, der ikke selv spillede med. Resten af tallene kommer fra det gemte resultat. */
function efter() {
  const { hits, hist } = status.final, sagt = hits.map(af).filter(Boolean).sort((a, b) => b.point - a.point || a.name.localeCompare(b.name, 'da')), vild = sagt[0], n = hist.reduce((s, x) => s + x[1], 0);
  saet(oven, `${maerke}<div class="forside slutside"><div class="hoved"><h1><span>Kongen har talt.</span> <span>Vi ses næste nytår.</span></h1></div>${taler}<div class="proev facit">${[['stjerne', n, 'gættede med'], ['raket', hits.length, 'ord gav point'], ['kanon', hist[0]?.[0] ?? 0, 'flest point']].map(([k, x, y]) => `<p class="${k}"><b>${nr(x)}</b><span>${y}</span></p>`).join('')}</div><div class="tekst"><p>Hver gæst valgte ti ord, før kongen talte. Jo skørere ord, jo flere point.</p>${vild ? `<p><b>${vild.name} var det vildeste ord, han sagde. Det gav ${vild.point} point.</b></p>` : ''}</div></div>`);
  saet(front, '<a class="knap" href="/tv?demo">Se en øvefinale</a><p class="bund">Spillede du med? Åbn siden på den telefon, du valgte ord på.</p>');
  saet(under, `<section class="efter"><div><h2>Flest valgte</h2><ol>${VALGT.map(([id, n]) => `<li>${maerkat(af(id))}<b>${af(id).name}</b><span>${n} gæster</span><em>${hits.includes(id) ? 'Sagt' : 'Ikke sagt'}</em></li>`).join('')}</ol></div><div><h2>Ordene, der gav point</h2><p class="sagte">${sagt.map(m => `<span>${maerkat(m)}${m.name}</span>`).join('')}</p></div></section>${fod()}`);
  const f = tag(oven); if (f && vild) sig(f, vild.name, vild.type, { bliv: true });
}
function forside() {
  saet(under, fod());
  if (fase() === 'final') return efter();
  if (fase() !== 'foer') { saet(oven, `${maerke}<div class="forside"><div class="hoved"><h1>${status.final ? 'Kongen har talt' : 'Kongen er på'}</h1></div>${taler}<div class="tekst"><p>Der er lukket for nye ord. Kig med hos sidemanden. Har du valgt ord på en anden telefon, så åbn siden dér.</p></div></div>`); return saet(front, '<a class="knap" href="/tv?demo">Se en øvefinale</a>'); }
  const inv = invited && bord, form = inv ? 'ind' : side;
  saet(oven, `${maerke}<div class="forside ${form ? 'udfyld' : ''}"><div class="hoved">${inv ? `<p>Du er inviteret til</p><h1 class="navn">${esc(bord.name)}</h1>` : '<h1><span>Gæt kongens ord,</span> <span>før han <em>siger dem.<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9C48 3 118 2 197 6C150 6 96 8 62 12"/></svg></em></span></h1>'}</div>${taler}<div class="proev" role="group" aria-label="Prøv et ord">${PROEV.map(([id, hvor], i) => `<button class="${af(id).type}" data-a="proev" data-n="${i}"><b>${af(id).name}</b><span>${hvor}, ${af(id).point} point</span></button>`).join('')}</div><div class="tekst"><p>Vælg ti ord, du tror, han siger i nytårstalen kl.&nbsp;18. Jo skørere ordet er, jo flere point.</p><p><b>Pointene tikker ind på telefonen, mens han taler.</b></p>${inv || form ? '' : '<p class="storskaerm">Stor skærm i stuen? <a href="/tv">Vis spillet på den</a>, eller <a href="/tv?demo">se en øvefinale</a>.</p>'}</div></div>`);
  const b = `<p class="fejl" role="alert">${esc(besked)}</p>`;
  saet(front, ['ind', 'kode', 'start', 'alene'].includes(form)
    ? `<form data-f="${form}">${inv ? '<p class="kort">Gæt ti ord fra kongens nytårstale inden kl. 18. Vi tæller pointene for jer.</p>' : ''}${form === 'kode' ? `<label>Bordkode<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required value="${esc(invited)}"></label>` : ''}<label>Dit navn eller kaldenavn<input name="name" maxlength="24" autocomplete="given-name" required></label>${b}${form === 'alene' ? '<p>Du spiller mod alle andre i landet. De kan ikke se dit navn.</p>' : ''}<button class="knap">${form === 'start' ? 'Start selskabet' : 'Vælg mine ord'}</button>${inv ? '' : '<button type="button" class="link" data-a="hjem">Tilbage</button>'}</form>`
    : `${b}<div class="valg"><button class="knap" data-a="start">Start et selskab</button><button class="knap let" data-a="kode">Jeg har en kode</button></div><button class="knap let alene" data-a="alene">Spil alene mod Danmark</button><p class="bund">Det er gratis, og du skal ikke oprette noget.</p>`);
  const f = tag(oven); if (f) sig(f, 'Grønland', 'stjerne', { bliv: true });
}

/* Ordvalget: én lang liste, frit valg af ti. Kongen siger ordet, og linjen under ham siger, hvad det giver */
let byt = null, sidstValgt = null; const gloss = m => m.en ? `<small class="en">${esc(m.en)}</small>` : ''; // Kun i den engelske udgave.
const stykke = (m, former, minde) => `<button class="stykke ${m.type}" data-id="${m.id}" aria-pressed="${me.picks.includes(m.id)}" aria-label="${esc(m.name)}, ${m.point} point"><b>${delt(m.name)}</b>${gloss(m)}${minde ? `<i>${m.point}</i><small>${minde}</small>` : former ? `<i>${m.point}</i><small>Tæller som ${esc(m.forms.join(', '))}</small>` : m.said.length ? `<small>Sagt i ${m.said.length > 1 ? '24 og 25' : m.said[0]}</small>` : ''}</button>`;
function fund() {
  const s = term.toLowerCase().trim(); if (!s) return `<section class="aaret"><h2><b>Året 2026</b><span>Skub til siden</span></h2><div class="hylde">${AARET.map(([id, minde]) => stykke(af(id), false, minde)).join('')}</div></section>` + LISTE.map(({ point, type, ord }) => `<section data-point="${point}"><h2 class="${type}"><b>${point} point</b><span>${TYPER[type]}</span></h2><div class="ordene">${ord.map(m => stykke(m)).join('')}</div></section>`).join('');
  const l = LISTE.flatMap(x => x.ord).filter(m => m.name.toLowerCase().includes(s) || m.forms.some(f => f.includes(s)) || m.en?.toLowerCase().includes(s)).sort((a, b) => b.name.toLowerCase().startsWith(s) - a.name.toLowerCase().startsWith(s)).slice(0, 20); return l.length ? `<div class="ordene fundet">${l.map(m => stykke(m, true)).join('')}</div>` : '<p class="tomt">Det ord har vi ikke. Prøv et andet.</p>';
}
const selskab = () => me.code ? `<div class="indbyd"><span>${esc(bord?.name ?? 'Jeres bord')} <b>${esc(me.code)}</b></span><button class="link" data-a="del">Inviter</button></div>` : '', mulige = () => me.picks.reduce((a, id) => a + af(id).point, 0);
function pak() {
  $('[name=theme-color]').content = '#fbf5e5'; saet(under, '');
  saet(oven, `${selskab() || maerke}${taler}<p class="nu" id="nu"></p><div class="stige"><input id="q" type="search" placeholder="Søg" aria-label="Søg efter et ord" autocomplete="off" enterkeyhint="search">${LISTE.map(x => `<button class="${x.type}" data-a="hop" data-n="${x.point}" aria-label="Gå til ${x.point} point">${x.point}</button>`).join('')}</div><div class="fund" id="fund">${fund()}</div>`); maerk();
}
/** Listen bliver stående. Kun mærkerne, kongens sætning og bunden følger med valget. */
function maerk() {
  const n = me.picks.length, s = sidstValgt && af(sidstValgt); for (const b of oven.querySelectorAll('.stykke')) { b.setAttribute('aria-pressed', me.picks.includes(b.dataset.id)); b.classList.toggle('byttes', b.dataset.id === byt); }
  $('#nu').innerHTML = byt ? `Vælg et ord i stedet for ${esc(af(byt).name)}.` : s ? `${esc(s.name)} giver <b class="gaet ${s.type}">${s.point} point</b>, hvis han siger det.` : n ? `Du har ${n} ord. Vælg ${n < ANTAL ? `${ANTAL - n} til.` : 'dem, du tror på.'}` : `Vælg ti ord frit. De sikre giver ${LISTE[0].point} point, de vildeste ${LISTE.at(-1).point}.`;
  saet(front, `<p class="fejl" role="alert"></p><div class="streg" aria-hidden="true">${Array.from({ length: ANTAL }, (_, i) => `<i class="${me.picks[i] ? `paa ${af(me.picks[i]).type}` : ''}"></i>`).join('')}</div><div class="kurv"><p><b>${n} af ${ANTAL}</b><span>${n ? `op til ${mulige()} point` : 'ord valgt'}</span></p>${byt ? '<button class="knap let" data-a="behold">Behold ordet</button>' : n === ANTAL ? '<button class="knap" data-a="luk">Se min kupon</button>' : `<button class="link" data-a="tilf">${n === ANTAL - 1 ? 'Vælg det sidste' : n ? `Vælg de sidste ${ANTAL - n}` : 'Vælg for mig'}</button>${n ? '<button class="knap let" data-a="luk">Se kuponen</button>' : ''}`}</div>`); fejl('');
}
const paaListen = id => $(`[data-point] .stykke[data-id="${id}"]`); // Ordet kan også stå på hylden.
const rulTil = (e, midt) => { const f = $('#fund'); if (e) f.scrollTop = e.offsetTop - (midt ? f.clientHeight / 2 - 30 : 0); };
function vaelg(id) {
  const m = af(id), harDet = me.picks.includes(id), fraSoeg = !!term.trim();
  if (byt && id === byt) return klik.behold(); if (byt && harDet) return fejl(`Du har allerede »${m.name}«.`);
  if (!byt && !harDet && me.picks.length >= ANTAL) return fejl('Du har ti ord. Tag et af, eller tryk på Se min kupon, og byt der.');
  me.picks = byt ? me.picks.map(x => x === byt ? id : x) : harDet ? me.picks.filter(x => x !== id) : [...me.picks, id]; byt = null; sidstValgt = harDet ? null : id; gem();
  if (fraSoeg) { $('#q').blur(); $('#q').value = term = ''; $('#fund').innerHTML = fund(); } maerk(); if (fraSoeg) rulTil(paaListen(id), true);
  if (harDet) return void ($('#hoer').textContent = `${m.name} er taget af.`);
  $('#hoer').textContent = `${$('#nu').textContent} ${m.point} point.`; navigator.vibrate?.(m.type === 'kanon' ? [30, 40, 60] : 12); sig($('.taler', oven), m.name, m.type, { bliv: true });
}
const aaben = () => { pak(); tik(); oven.scrollTop = 0; };

/** De sidste ti minutter før kongen: det ene ord, hver gæst satser på. De andre ni er hemmelige til kl. 18. */
const satsning = () => { const l = me.code && bord?.satser; return l?.length > 1 ? l : null; };
const satsliste = l => { const navn = new Map(bord.players.map(p => [p.id, p.name])); return `<ul class="satser">${l.map(s => `<li class="${s.gaest === me.id ? 'min' : ''}"><span>${s.gaest === me.id ? 'Dig' : esc(navn.get(s.gaest))}</span><b class="gaet ${af(s.id).type}">${esc(af(s.id).name)}${gloss(af(s.id))}</b><i>${af(s.id).point}</i></li>`).join('')}</ul>`; };

/* Ventetid */
/** Lange ord deles, hvor en dansker ville dele dem. */
const delt = n => esc(n).replace(/^(.{3,}?)(skabet|patruljen|jylland|stændighed|rådet|lighed|foldighed|valg|ministeren|plejersker|semitisme|skabt|dygtighed|formørkelse|klokkerne|briller|slæde|maskine|hæfte|dannelse|strømsbroen)$/, '$1&shy;$2');
const liste = (h = new Set(), slut = false, ret = false) => `<ul class="liste">${ting().map(({ id, type, point }) => `<li data-ord="${id}" class="${type} ${id === senest ? 'ny ' : ''}${h.has(id) ? 'af' : slut ? 'fuser' : ''}">${ret ? `<button data-a="ret" data-id="${id}" aria-label="${esc(af(id).name)}, ${point} point. Byt ordet">` : ''}${maerkat({ type, point })}<span>${delt(af(id).name)}${gloss(af(id))}</span>${ret ? '</button>' : ''}</li>`).join('')}</ul>`;
const etiket = (indhold, h2, r) => `<div class="etiket">${h2 ? `<header><h2>${h2}</h2><span>${r}</span></header>` : ''}${indhold}</div>`;
const tvhjaelp = () => !me.code ? '' : `<section class="tv"><h2>Vis spillet på tv’et</h2>${bord?.skaerm ? '<p><b>Skærmen er koblet på.</b> Skift til kongen kl. 18, og skift tilbage til spillet efter talen. Finalen kører dér, og bagefter kommer resultatet her.</p>' : `<p>Åbn <b class="adr">${esc(location.host.replace(/^www\./, ''))}/tv</b> på en computer, der er koblet til tv’et, eller i tv’ets egen browser. Tast koden <b>${esc(me.code)}</b>.</p>`}<dl><dt>Før talen</dt><dd>Koden, og hvem der er klar</dd><dt>Kl. 17.50</dt><dd>Det ord, hver af jer satser på</dd><dt>Under talen</dt><dd>I ser kongen. Har I en ekstra skærm, viser den stillingen</dd><dt>Efter talen</dt><dd>Finalen med vinderen</dd></dl>${bord?.skaerm ? '<button class="link" data-a="udenskaerm">Vi bruger den ikke alligevel</button>' : '<p class="svag">Intet tv? Telefonerne klarer det hele selv.</p>'}</section>`;
function klar() {
  const kendte = bord?.players ?? [], ps = kendte.some(p => p.id === me.id) ? kendte : [...kendte, { id: me.id, name: me.name, n: me.picks.length }], mangler = ps.filter(p => p.id !== me.id && p.n < 10).length, f = fuld();
  const faelles = satsning(), s = satser(me.picks), foer = oven.html;
  if (faelles) saet(oven, `${maerke}<div class="vent"><h1>Bordet satser på</h1><p id="tilstand"></p></div>${satsliste(faelles)}`);
  else saet(oven, `${maerke.replace('<span id="ur"></span>', '')}<div class="vent"><p id="tilstand"></p><b class="nedtael" id="ur"></b></div>${taler}<p class="satser">${s ? `<b>${esc(me.name)} satser på ${esc(af(s).name)}.</b> ${af(s).point} point, hvis kongen siger det.` : 'Du får point for hvert af dine ord, han siger.'}</p>`);
  const usendt = sikret() ? '' : gemFejl ? 'Dine ord er ikke sendt endnu.' : 'Vi gemmer dine ord.'; $('#tilstand').textContent = faelles ? usendt || 'De andre ord er hemmelige til kl. 18.' : `${usendt || (f ? 'Så er du klar.' : 'Du mangler ord.')}${usendt ? '\n' : ' '}Kongen taler om`;
  if (!faelles && oven.html !== foer) sig($('.taler', oven), s ? af(s).name : 'Vælg ti ord', s ? af(s).type : 'stjerne', { bliv: true });
  saet(front, etiket(me.picks.length ? `${liste(undefined, false, true)}<p class="op">Højst ${mulige()} point, hvis han siger det hele. Tryk på et ord for at bytte.</p>` : '<p>Du har ikke valgt nogen ord endnu.</p>', esc(ej(me.name)) + ' kupon', f ? gemtOrd() : `Mangler ${10 - me.picks.length} ord`));
  const byt = f ? '<button class="link" data-a="pak">Tilbage til ordlisten</button>' : '<button class="knap bred" data-a="pak">Vælg resten af ordene</button>';
  const flytning = tilbud ? `<section class="tilflyt"><h2>Du er inviteret til ${esc(tilbud.name)}</h2><p>${me.code ? `Du sidder ved ${esc(bord?.name ?? 'et andet bord')}. ` : ''}Dine ord følger med, hvis du flytter.</p><p class="fejl" role="alert"></p><button class="knap bred" data-a="skiftbord">Flyt derhen</button><button class="knap let bred" data-a="bliv">Bliv, hvor jeg er</button></section>` : '';
  saet(under, `${flytning}${me.code ? `${f ? '<button class="knap bred" data-a="del">Inviter gæster</button><div class="par">' : ''}${byt}${f ? '<button class="link" data-a="tv">Vis det på tv’et</button></div>' : '<button class="knap let bred" data-a="del">Inviter gæster</button>'}<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><div class="qrk"><div class="qr">${qr}</div><span>Skan, eller sig koden højt<b class="kode">${esc(me.code)}</b></span></div>
      <ul class="rk">${ps.map(p => { const n = p.id === me.id ? me.picks.length : p.n; return `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${n === 10 ? p.id === me.id && !sikret() ? 'Gemmer' : 'Klar' : n ? `Mangler ${10 - n} ord` : 'Vælger'}</span></li>`; }).join('')}</ul>${ps.length > 1 && !mangler && f && sikret() ? '<p style="margin-top:12px"><b>Alle er klar.</b></p>' : ''}</section>`
    : `${byt}<section><h2>Dig mod hele Danmark</h2><p>${status.spillere > 1 ? `${nr(status.spillere)} er med indtil nu. ` : ''}Når talen er slut, siger kongen, hvor du ligger i landet.</p></section><section><h2>Er I flere?</h2><button class="knap bred" data-a="nytbord">Start et selskab</button><form data-f="saet"><label>Eller sæt dig ved et bord<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Kode" required></label><p class="fejl" role="alert"></p><button class="knap let bred">Sæt mig ved bordet</button></form></section>`}
    ${tvhjaelp()}<section><h2>Sådan gør du kl. 18</h2><ol class="saadan"><li>Se eller hør talen, som I plejer. I behøver ikke være samme sted.</li>${me.code ? '<li>Kl. 17.50 ser I, hvilket ord hver af jer satser på. Resten er hemmeligt til kl. 18.</li>' : ''}<li>Åbn siden lige før kl. 18, og læg telefonen foran dig. Den siger ikke en lyd.</li><li>Siger kongen et af dine ord, ruller det ud, og du får point af sig selv.</li></ol></section>
    ${fod()}`);
  if (me.code && !qr) api('qr?b=' + me.code).then(x => { qr = x.svg; if ($('.qr')) $('.qr').innerHTML = qr; }).catch(() => {});
}
/* Under talen. vist er de ord, der er gået af på skærmen. set er dem, der er sat i kø. */
const synlige = () => status.live.filter(x => x.at + delay() * 1000 <= nu() && BY_ID.has(x.id));
const vist = new Set(), koe = []; let senest = null, gang = false, sidst = '', lukSkaal = null;
const point = () => stilling([mig()], vist)[0].point;
/** Hele landet, først når talen er afgjort. Serveren sender kun, hvor mange der har hvor mange point. */
const landet = l => l.reduce((a, [, n]) => a + n, 0), overMig = (p, l) => l.reduce((a, [q, n]) => a + (q > p ? n : 0), 0);
/** Uret efter »Gud bevare Danmark«. Det følger telefonens forsinkelse ligesom ordene. */
const resultatet = () => `Vi tjekker ordene. Resultat ${snart(status.sendt.slut, nu() - delay() * 1000)}.`;
function live() {
  saet(oven, `<div class="stand"><p><span id="talen"></span><small id="foerer"></small></p><div><b id="pt"></b><span>point</span></div></div>${taler}<p class="sidst" id="sidst"></p><p class="sagt" id="sagt"></p>`);
  saet(front, etiket(me.picks.length ? liste(vist) : '<p>Du nåede ikke at vælge ord. Hold øje med de andres.</p>'));
  const hvor = talen(); $('#talen').textContent = TALEN[hvor][0]; const r = hvor === 'venter' && !sidst ? rygter() : []; $('#sidst').textContent = hvor === 'slut' ? resultatet() : sidst || (r.length ? r[Math.floor(nu() / 7000) % r.length] : TALEN[hvor][1]); $('#pt').textContent = point(); $('#foerer').textContent = gaester().length > 1 ? foerer(stilling(gaester(), vist), me.id) || (r.length ? TALEN.venter[1] : '') : status.spillere > 1 ? `Du mod ${nr(status.spillere - 1)} ${status.spillere > 2 ? 'andre' : 'anden'}` : '';
  const h = new Set(gaester().flatMap(p => p.picks ?? [])), s = synlige().filter(x => vist.has(x.id)).reverse().slice(0, 12); saet($('#sagt'), s.length ? `<span>Sagt</span>${s.map(({ id }) => `<i class="${me.picks.includes(id) ? af(id).type : h.has(id) ? 'andre' : ''}">${esc(af(id).name)}</i>`).join('')}` : ''); bordet();
}
/** Noget at tale om, mens kongen lader vente på sig: hvem har satset på hvad? De dyreste ord først. */
function rygter() {
  const ps = gaester(), ud = []; if (ps.length < 2) return ud;
  const alle = [...new Set(ps.flatMap(p => p.picks ?? []))].filter(id => BY_ID.has(id)).sort((a, b) => af(b).point - af(a).point);
  for (const id of alle) {
    const hvem = ps.filter(p => p.picks?.includes(id)), mit = hvem.some(p => p.id === me.id), n = af(id).name, t = af(id).point;
    if (hvem.length === 1 && t > 1) ud.push(mit ? `Kun du har »${n}«. Det giver ${t} point.` : `${hvem[0].name} er alene om »${n}«.`);
    else if (hvem.length === ps.length && ps.length > 2) ud.push(`I har alle »${n}«.`);
    else if (hvem.length === 2 && mit) ud.push(`Du og ${hvem.find(p => p.id !== me.id).name} har begge »${n}«.`);
  }
  return ud;
}
function bordet() {
  const flere = me.code && gaester().length > 1;
  saet(under, `${tabt ? '<section><p><b>Din sidste ændring nåede ikke frem inden kl. 18.</b> Det er ordene her på skærmen, der tæller.</p></section>' : me.picks.length && !fuld() ? '<section><p><b>Klokken blev 18, før du var færdig.</b> Du spiller med de ord, du nåede.</p></section>' : ''}${me.code ? `<section><h2>Stillingen ved bordet</h2><p class="svag">Foreløbige point. Resultatet kommer lige efter talen.</p><ol class="rk">${stilling(gaester(), vist).slice(0, 40).map(p => `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${p.point}</span></li>`).join('')}</ol></section>` : ''}
    <section><h2>Kommer ordene før kongen?</h2><p>Så er jeres billede bagud. ${flere && egen === null ? 'Forsink hele bordet, til det passer.' : 'Forsink din telefon, til det passer.'}</p><div class="skru"><button data-a="minus" aria-label="Mindre forsinkelse">−</button><b>${delay()} sek.</b><button data-a="plus" aria-label="Mere forsinkelse">+</button></div>${flere ? `<button class="link" data-a="egen">${egen === null ? 'Jeg ser talen et andet sted end de andre' : 'Følg bordets forsinkelse igen'}</button>` : ''}<p class="fejl" role="alert"></p></section>${me.code ? '' : '<section><p class="svag">Resultatet kommer lige efter talen.</p></section>'}`);
}
function hoer() { // Sætter det i kø, der er blevet synligt siden sidst.
  const syn = synlige(), foerste = set === null, nye = syn.filter(x => !set?.has(x.id)), nuv = new Set(syn.map(x => x.id)); let ret = false;
  for (const id of vist) if (!nuv.has(id)) { vist.delete(id); ret = true; if (status.live.some(x => x.id === id)) sidst = ''; else if (me.picks.includes(id)) sidst = `Vi hørte forkert. ${af(id).name} er taget af igen.`; } // Studiet har fortrudt et ord.
  set = nuv;
  for (const x of nye) {
    const hvem = gaester().filter(p => p.picks?.includes(x.id));
    if (!hvem.length || foerste && nu() - x.at - delay() * 1000 > 20000) { vist.add(x.id); ret = true; if (!hvem.length && !foerste && !gang && !koe.length) sidst = `Kongen sagde »${af(x.id).name}«. ${gaester().length > 1 ? 'Den har ingen af jer.' : 'Den har du ikke.'}`; } else koe.push([x.id, hvem]); // Genindlæst side skal ikke skyde det hele af igen.
  }
  if (ret && side === 'live') live(); if (koe.length && !gang) afvikl();
}
async function afvikl() { gang = true; try { while (koe.length && side === 'live') { const [id, hvem] = koe.shift(); if (set.has(id)) await fyr(id, hvem, koe.length > 1 ? 1.8 : 1); } } finally { gang = false; } }
async function fyr(id, hvem, tempo) {
  const m = af(id), mit = hvem.some(p => p.id === me.id), andre = hvem.filter(p => p.id !== me.id).map(p => p.name), n = m.point;
  const navne = andre.length > 3 ? `${andre.slice(0, 2).join(', ')} og ${andre.length - 2} til` : andre.join(' og ');
  vist.add(senest = id); const foer = $('#pt').textContent;
  sidst = mit ? `${n} point til dig${navne ? `, ${navne}`.replace(/, ([^,]*)$/, andre.length > 1 ? ', $1' : ' og $1') : ''}.` : `${n} point til ${navne}.`; live(); $('#hoer').textContent = `Kongen sagde ${m.name}. ${sidst}`;
  const pt = $('#pt'); if (pt.textContent !== foer) { pt.classList.remove('op'); void pt.offsetWidth; pt.classList.add('op'); }
  if (mit) navigator.vibrate?.(m.type === 'stjerne' || m.alvor ? 90 : [120, 60, 220]);
  await sig($('.taler', oven), m.name, mit ? m.type : 'andre', { tempo: mit ? tempo : tempo * 1.4 }); if (document.hidden) await sov(300);
  if (side === 'live' && m.type === 'kanon' && !m.alvor) await skaal(m, mit, navne);
}
const skaal = (m, mit, navne) => skilt(['SK', 'ÅL'], `Kongen sagde »${m.name}«`, mit ? `${navne ? `Du og ${navne}` : 'Du'} får ${m.point} point. Op at stå, og hold telefonen i vejret. Sofaen er tilladt.` : `${navne} får ${m.point} point. Du skal op at stå alligevel.`, { sek: koe.length ? 2.5 : 4 });
/** Hele telefonen som ét skilt. Hver linje fylder bredden, og højden strækkes, så linjerne fylder resten, som bogtryk på en plakat. */
function skilt(linjer, h2, p, { x = innerWidth / 2, y = innerHeight * .7, sek = 0, stil = '', papir = true } = {}) {
  const s = $('#skaal'), b = $('.bogstaver', s), W = innerWidth, k = $('.besked', s); linjer = linjer.map(t); s.className = stil; b.setAttribute('aria-label', linjer.join(' '));
  k.innerHTML = `<h2>${esc(h2)}</h2><p>${esc(p)}</p>${sek ? '' : '<button class="knap videreknap">Videre</button>'}`; s.hidden = false;
  const g = document.createElement('canvas').getContext('2d'); g.font = '950 200px Smal'; g.fontKerning = 'none'; const n = linjer.length, H = innerHeight - k.offsetHeight - 24 - 12 * (n - 1), R = linjer.map(l => { const q = g.measureText(l); return { l, x: q.actualBoundingBoxLeft, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, a: q.actualBoundingBoxAscent, d: Math.max(0, q.actualBoundingBoxDescent) }; }).map(q => ({ ...q, sx: Math.min((W - 24) / q.w, 3.4) }));
  const fuld = R.reduce((a, q) => a + (q.a + q.d) * q.sx * 1.45, 0), f = Math.min(1, H / fuld); let oy = 12 + Math.max(0, H - fuld * f) / 2, nr = 0;
  b.innerHTML = `<svg aria-hidden="true">${R.map(q => { const sy = q.sx * 1.45 * f, y0 = oy += q.a * sy; oy += q.d * sy + 12; return `<g transform="translate(${(W - q.w * q.sx) / 2 + q.x * q.sx} ${y0}) scale(${q.sx} ${sy})">${[...q.l].map((c, j, l) => `<text x="${g.measureText(l.slice(0, j).join('')).width}" style="--n:${n === 2 && l.length === 2 ? nr++ : (nr++) * .4}">${esc(c)}</text>`).join('')}</g>`; }).join('')}</svg>`;
  if (!ro.matches) s.classList.add('ryst'); if (papir) { blaes(x, Math.min(y, innerHeight * .75), 160); setTimeout(() => s.hidden || blaes(W / 2, innerHeight * .5, 60), 800); } navigator.vibrate?.([200, 80, 200, 80, 500]);
  return new Promise(r => { let t; const luk = () => { clearTimeout(t); s.hidden = true; s.onclick = lukSkaal = null; r(); }; if (sek) t = setTimeout(luk, sek * 1000); lukSkaal = luk; setTimeout(() => { if (lukSkaal === luk) { s.onclick = luk; $('.videreknap', s)?.focus({ preventScroll: true }); } }, 900); });
}

/* Efter talen */
let iGang = false;
const paaSkaerm = () => me.code && bord?.skaerm && !visFinale, aabnet = f => store.get('aabnet') === f.at || me.code && bord?.skaerm && bord.shown === f.at;
/** Det dyreste af vinderens ord, der faldt. Er det kun et enkelt point, er antallet den bedre historie. */
const bedste = p => { const id = [...p.ramt].sort((a, b) => af(b).point - af(a).point)[0], n = af(id).point; return n > 1 ? `»${af(id).name}« gav ${n}.` : `${p.ramt.length} ord blev sagt.`; };
const raab = n => n.length > 3 ? `${n.length} vindere` : n.length > 1 ? `${n.slice(0, -1).join(', ')} og ${n.at(-1)}` : n[0];
function slut() {
  if (iGang) return; koe.length = 0; lukSkaal?.(); const f = status.final, h = new Set(f.hits);
  if (!aabnet(f)) { // Er der en fælles skærm, venter telefonen på den. Ellers åbner gæsterne selv, helst på samme tid.
    const s = paaSkaerm();
    saet(oven, `<div class="slut">${s ? '<h1>Se på skærmen</h1><p>Talen er talt op. Skift fra kongen til spillet på tv’et, og kør finalen sammen. Resultatet kommer her bagefter.</p>' : `<h1>Kongen har talt</h1><p>${gaester().length > 1 ? 'Tæl ned fra tre, og tryk på samme tid. Så ser I vinderen sammen.' : 'Dine ord skal tælles op.'}</p>`}</div>`);
    saet(front, `<div class="stak">${s ? '<button class="knap let" data-a="spring">Vi har ingen skærm, vis det her</button>' : `<button class="knap" data-a="aabn">Åbn resultatet</button>${gaester().length > 1 ? '<button class="link" data-a="skaerm">Vi kører finalen på en fælles skærm</button>' : ''}`}<p class="fejl" role="alert"></p></div>`);
    saet(under, s ? `<section><p>Ikke i gang endnu? Åbn <b>${esc(location.host)}/tv</b> på skærmen, og tast koden <b>${esc(me.code)}</b>.</p></section>` : ''); return;
  }
  const rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], over = f.hist.filter(([p]) => p > jeg.point).reduce((a, [, n]) => a + n, 0), i = f.hist.reduce((a, [, n]) => a + n, 0), fus = me.picks.length - jeg.ramt.length;
  const top = rang[0].point, bedst = rang.length > 1 && top ? rang.filter(p => p.point === top) : [], n = bedst.map(p => p.id === me.id ? 'Du' : p.name).sort((a, b) => (b === 'Du') - (a === 'Du'));
  const foer = oven.html; saet(oven, `<div class="slut">${n.length ? `${taler}<h1>${esc(n.length > 3 ? `${n.length} delte sejren` : n.length > 1 ? `${n.slice(0, -1).join(', ')} og ${n.at(-1)} vandt` : `${n[0]} vandt`)}</h1><p>med ${top} point${n[0] === 'Du' ? '.' : `. Du fik ${jeg.point}.`}</p>` : `<p>${esc(me.name)}, du fik</p><b class="tal">${jeg.point}</b><p>point</p>`}${me.picks.length ? `<p class="land">Nr. ${nr(over + 1)} af ${nr(i)} i hele landet</p>` : ''}</div>`);
  if (n.length && oven.html !== foer) sig($('.taler', oven), raab(bedst.map(p => p.name)), 'stjerne', { bliv: true });
  saet(front, etiket(me.picks.length ? liste(h, true) : '<p>Du nåede ikke at vælge ord.</p>', esc(ej(me.name)) + ' kupon', `${fus} blev ikke sagt`));
  saet(under, `${me.code ? `<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><ol class="rk">${rang.map(p => `<li class="${p.id === me.id ? 'mig' : ''}"><i>${plads(rang, p)}.</i><em>${esc(p.name)}</em><span>${p.point}</span></li>`).join('')}</ol></section>` : ''}<section><h2>Godt nytår</h2><p>Tak, fordi du var med. Skål, og hav en dejlig aften.</p></section>${fod()}`);
}
/** Finalen på telefonen: kassen gøres op ord for ord, og vinderen bliver et skilt. */
async function gennemgang() {
  if (iGang) return; const f = status.final, h = new Set(f.hits), rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], top = rang[0].point, vindere = top ? rang.filter(p => p.point === top) : [], endnu = () => side === 'final' && status.final?.at === f.at;
  iGang = true;
  try {
    saet(under, ''); saet(oven, `<div class="slut"><p>Dine ord tælles op</p><b class="tal" id="pt">0</b><p>point</p></div>`); saet(front, etiket(me.picks.length ? liste() : '<p>Du nåede ikke at vælge ord.</p>')); front.html = null; scrollTo(0, 0); await sov(700); let sum = 0; const takt = 5400 / Math.max(1, me.picks.length); // Alle telefoner er lige længe om det, så ingen kasse røber vinderen.
    for (const { id, type, point } of ting()) {
      if (!endnu()) return; const li = $(`[data-ord="${id}"]`);
      if (h.has(id)) { li.classList.add('af'); $('#pt').textContent = sum += point; navigator.vibrate?.(type === 'kanon' ? 200 : 60); } else li.classList.add('fuser'); await sov(takt);
    }
    if (!me.picks.length) await sov(takt); await sov(900); if (!endnu()) return;
    if (rang.length > 1) {
      if (vindere.length) { // Kongen siger navnet, før telefonen bliver til et skilt.
        saet(oven, `<div class="slut navnet"><h1>Og vinderen er</h1>${taler}</div>`.replace('vinderen er', vindere.length > 1 ? 'vinderne er' : 'vinderen er')); saet(front, ''); scrollTo(0, 0); const vent = ms => new Promise(r => setTimeout(r, ms));
        await vent(1300); if (!endnu()) return; navigator.vibrate?.([120, 60, 220]); await sig($('.taler', oven), raab(vindere.map(p => p.name)), 'stjerne', { bliv: true }); await vent(1900); if (!endnu()) return;
      }
      const n = vindere.map(p => p.name), jegVandt = vindere.some(p => p.id === me.id), alene = n.length === 1, navn = alene ? n[0].toUpperCase().split(' ') : [];
      if (!n.length) await skilt(['PFFF'], 'Ikke ét ord blev sagt', 'Kongen vandt. Skål alligevel.', { stil: 'fuserskilt', papir: false });
      else if (jegVandt) await skilt(alene ? ['DU', 'VANDT'] : ['DELT', 'SEJR'], `${top} point${alene ? '' : ', side om side'}`, alene ? `${bedste(vindere[0])} Hold telefonen i vejret, til nogen klapper.` : `${n.join(' og ')} vandt. Hold telefonerne i vejret.`, { stil: 'vinderskilt' });
      else await skilt(alene ? [...navn.length > 2 ? [navn.slice(0, -1).join(' '), navn.at(-1)] : navn, 'VANDT'] : ['DELT', 'SEJR'], alene ? `${n[0]} fik ${top} point` : `${n.join(' og ')} fik ${top} point`, `${alene ? `${bedste(vindere[0])} ` : ''}Du fik ${jeg.point}. Klap pænt.`, { stil: 'vinderskilt', papir: false });
    }
    else if (landet(f.hist) > 1 && me.picks.length) { // Alene mod hele landet: kongen siger placeringen.
      const i = landet(f.hist), nummer = overMig(jeg.point, f.hist) + 1, slaaet = f.hist.reduce((a, [q, n]) => a + (q < jeg.point ? n : 0), 0), lige = (f.hist.find(([q]) => q === jeg.point)?.[1] ?? 1) - 1, vandt = nummer === 1 && jeg.point > 0, vent = ms => new Promise(r => setTimeout(r, ms));
      saet(oven, `<div class="slut navnet"><h1>${vandt ? 'Og vinderen er' : 'Og du blev'}</h1>${taler}</div>`); saet(front, ''); scrollTo(0, 0); await vent(1300); if (!endnu()) return; navigator.vibrate?.([120, 60, 220]); await sig($('.taler', oven), vandt ? me.name : `Nr. ${nr(nummer)}`, 'stjerne', { bliv: true }); await vent(1900); if (!endnu()) return;
      const slog = i > 20 && slaaet > i / 2 ? `Du klarede dig bedre end ${Math.floor(slaaet / (i - 1) * 100)} % af landet.` : slaaet ? `Du slog ${nr(slaaet)} ${slaaet === 1 ? 'anden' : 'andre'}.` : 'Nogen skal jo holde bunden.';
      if (vandt) await skilt(lige ? ['DELT', 'SEJR'] : ['DU', 'VANDT'], `${jeg.point} point. Flest i hele landet`, lige ? `Du deler sejren med ${nr(lige)}. ${slog}` : `${bedste(jeg)} ${slog}`, { stil: 'vinderskilt' });
      else await skilt([`NR. ${nr(nummer)}`], `${jeg.point} point. ${nr(i)} var med i hele landet`, slog, { stil: 'vinderskilt', papir: slaaet > i / 2 });
    }
    store.set('aabnet', f.at);
  } finally { iGang = false; } if (side === 'final') vis(true);
}

function vis(op) {
  if (!status) return; 
  if (me) { const f = fase(); side = f === 'foer' ? side === 'pak' ? 'pak' : 'klar' : f; }
  const nyt = me ? side : 'forside'; document.body.dataset.side = nyt; if (nyt !== 'pak') { delete document.body.dataset.trin; } if (nyt !== 'pak') $('[name=theme-color]').content = nyt === 'forside' ? '#fbf5e5' : '#1023ae';
  ({ forside, pak, klar, live, final: slut })[nyt](); tik(); if (op) scrollTo(0, 0);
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
  n.textContent = !vaek ? '' : sikret() ? 'Ingen forbindelse. Vi prøver igen. Dine ord er gemt.' : 'Ingen forbindelse. Ordene ligger på telefonen og bliver sendt, så snart der er net.';
}
addEventListener('offline', net); addEventListener('online', () => { net(); if (status) runde(); });
addEventListener('pagehide', () => { if (!sikret() && me) fetch('/api/kasse', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + store.get('fyr'), 'Content-Type': 'application/json' }, body: JSON.stringify({ picks: me.picks }) }).catch(() => {}); });
async function kopier(u, el, ok) { try { await navigator.clipboard.writeText(u); el.textContent = ok; } catch { prompt(t('Kopiér linket'), u); } }
async function forsink(d) {
  const s = Math.min(120, Math.max(0, delay() + d)); if (egen !== null || !me.code) { store.set('forsink', egen = s); return live(); }
  const foer = bord.delay; bord.delay = s; skruet = Date.now(); live(); try { await api('forsink', { sek: s }); } catch (e) { bord.delay = foer; live(); fejl(e.message); }
}

const klik = {
  start() { side = 'start'; besked = ''; vis(true); }, kode() { side = 'kode'; besked = ''; vis(true); }, alene() { side = 'alene'; besked = ''; vis(true); }, hjem() { side = ''; besked = ''; vis(true); },
  proev(el) { const [id, hvor] = PROEV[el.dataset.n], m = af(id); sig($('.taler', oven), m.name, m.type, { bliv: true }); $('#hoer').textContent = `Kongen siger ${m.name}. Det siger han ${hvor}, og det giver ${m.point} point.`; },
  pak() { side = 'pak'; byt = sidstValgt = null; term = ''; vis(true); aaben(); },
  ret(el) { side = 'pak'; byt = el.dataset.id; sidstValgt = null; term = ''; vis(true); aaben(); rulTil(paaListen(byt), true); }, behold() { byt = null; klik.luk(); },
  hop(el) { rulTil($(`[data-point="${el.dataset.n}"]`)); },
  async skiftbord(el) { el.disabled = true; try { me = { ...await api('bord', { code: tilbud.code }), picks: me.picks }; tilbud = null; bord = null; qr = ''; await hentBord(); vis(true); } catch (e) { fejl(e.message); el.disabled = false; } }, bliv() { tilbud = null; vis(true); },
  tilf() { me.picks = resten(me.picks); gem(); klik.luk(); },
  luk() { side = 'klar'; vis(true); navigator.vibrate?.(25); hentBord().then(() => side === 'klar' && klar()).catch(() => {}); },
  async del(el) { const u = `${location.origin}/?b=${me.code}${engelsk ? '&lang=en' : ''}`; if (navigator.share) try { return await navigator.share({ title: t('Nytårstalequiz'), text: t(`Hvad tror du, kongen siger i nytårstalen? Vælg ti ord inden kl. 18 nytårsaften, så ser vi, hvem der kender ham bedst. Vi sidder ved bord ${me.code}.`), url: u }); } catch (e) { if (e.name === 'AbortError') return; } await kopier(u, el, 'Linket er kopieret'); },
  async nytbord() { try { me = { ...await api('bord', { ny: true }), picks: me.picks }; await hentBord(); vis(); } catch (e) { fejl(e.message); } },
  flyt(el) { return kopier(`${location.origin}/#t=${store.get('fyr')}`, el, 'Kopieret. Åbn linket på den nye telefon, og del det ikke'); },
  async slet() { if (!confirm(t('Slet dit navn og dine ord?'))) return; try { await api('slet', {}); glem(); bord = null; qr = ''; tilbud = null; besked = 'Du er slettet.'; vis(true); } catch (e) { alert(t(e.message)); } },
  minus() { return forsink(-5); }, plus() { return forsink(5); }, spring() { visFinale = true; vis(true); }, aabn() { return gennemgang(); },
  tv() { $('.tv').scrollIntoView({ behavior: ro.matches ? 'auto' : 'smooth' }); },
  egen() { store.set('forsink', egen = egen === null ? delay() : null); live(); },
  async skaerm() { try { await api('skaerm', { code: me.code, paa: true }); bord.skaerm = true; visFinale = false; vis(true); } catch (e) { fejl(e.message); } },
  async udenskaerm() { try { await api('skaerm', { code: me.code, paa: false }); bord.skaerm = false; vis(); } catch (e) { fejl(e.message); } },
};
document.body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'), o = e.target.closest('.stykke'); if (a) klik[a.dataset.a]?.(a); else if (o && side === 'pak') vaelg(o.dataset.id);
});
document.body.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; const f = $('#fund'); f.innerHTML = fund(); f.scrollTop = 0; } });

document.body.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, b = $('button', f); b.disabled = true;
  try {
    if (k === 'saet') me = { ...await api('bord', { code: f.code.value }), picks: me.picks };
    else { const r = await api('join', { name: f.name.value, code: k === 'ind' ? invited : k === 'kode' ? f.code.value : undefined, party: k === 'start' }); store.set('fyr', r.token); me = r.me; side = 'pak'; byt = sidstValgt = null; term = ''; }
    besked = ''; await hentBord().catch(() => {}); vis(true);
  } catch (x) { fejl(x.message); b.disabled = false; }
});

async function hentStatus() { const s = await api('status'); stil(s.now); status = s; }
let skruet = 0; // Et gammelt svar fra mellemlageret må ikke skrue forsinkelsen tilbage.
async function hentBord() { if (!me?.code) return; const b = await api('bord?b=' + me.code); if (bord?.code === b.code && Date.now() - skruet < 10000) b.delay = bord.delay; bord = b; }
const skriver = () => /INPUT/.test(document.activeElement?.tagName ?? '');
let sidsteFase = null, bordAt = 0, timer;
async function runde() {
  clearTimeout(timer); let f = sidsteFase;
  try {
    if (!document.hidden) {
      spurgt = Date.now(); await hentStatus(); spurgt = 0; mistet = 0; f = fase();
      if (me?.code && (Date.now() - bordAt > (f === 'live' ? 20000 : f === 'final' ? 8000 : status.lock - nu() < OPLAES ? 9000 : 18000) || !bord || f !== 'foer' && !bord.aaben)) { bordAt = Date.now(); await hentBord(); }
      if (f !== sidsteFase) { sidsteFase = f; if (f === 'live') vaagen(); vis(true); }
      else if (me && side === 'live') { if (!skriver()) live(); } else if (me && side !== 'pak' && !skriver()) vis();
    }
  } catch { mistet++; } spurgt = 0; net();
  // Hurtigt, mens kongen taler. Er der gået fire minutter uden nye ord, er han nok færdig, og så spørger vi sjældnere.
  const stille = f === 'live' && !status.final && nu() - Math.max(status.lock + 1200000 * !status.live.length, ...status.live.map(x => x.at)) > 240000 && !(status.sendt?.slut && nu() - status.sendt.slut < 1200000), slut = status?.sendt?.slut && !status.final;
  timer = setTimeout(runde, f === 'live' ? stille ? 12000 + Math.random() * 6000 : slut ? 5000 + Math.random() * 2000 : 2500 + Math.random() * 1000 : f === 'final' ? mistet || me?.code && bord?.skaerm && bord.shown !== status.final?.at ? 9000 + Math.random() * 3000 : 60000 : (me?.code && status?.lock - nu() < OPLAES ? 9000 : 18000) + Math.random() * 6000);
}
let laas; async function vaagen() { try { if (me && (fase() === 'live' || fase() === 'foer' && status.lock - nu() < OPLAES) && !document.hidden && (!laas || laas.released)) laas = await navigator.wakeLock?.request('screen'); } catch { /* ikke muligt */ } }
addEventListener('visibilitychange', () => { if (!document.hidden && status) { runde(); vaagen(); } });
addEventListener('pointerdown', vaagen);
function tik() { if (side === 'live' && !gang && talen() === 'slut') { const e = $('#sidst'), r = resultatet(); if (e && e.textContent !== r) e.textContent = r; } const u = $('#ur'); if (!u) return; const t = countdown(status.lock - nu()); if (u.textContent !== t) u.textContent = t; }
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
  } catch (e) { saet(oven, `${maerke}<div class="forside"><h1>Hov</h1><p class="stor">${esc(e.message)}</p></div>`); saet(front, '<button class="knap">Prøv igen</button>'); $('.knap').onclick = () => location.reload(); }
})();
