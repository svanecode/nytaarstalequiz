import { ORD, TYPER, BY_ID } from './ord.js';
import { HUL, START, SLUT, FULDT, fordel, linje, bud, resten, hoejt } from './tale.js';
import { $, esc, nr, store, api, stil, nu, countdown, stilling, foerer, plads } from './common.js';
import { papir } from './papir.js';
import { taler, sig } from './konge.js';
const ro = matchMedia('(prefers-reduced-motion: reduce)'), sov = ms => new Promise(r => setTimeout(r, ro.matches ? 0 : ms)), TRIN = Object.keys(TYPER);
const oven = $('#top'), under = $('#under'), front = $('#front'), blaes = papir($('#papir'));
const HAN = { stjerne: 'Det siger han nok', raket: 'Det siger han måske', kanon: 'Det siger han næppe' };
const invited = new URLSearchParams(location.search).get('b')?.toUpperCase().slice(0, 5) ?? '';
const moved = /^#t=([0-9a-f]{48})$/.exec(location.hash);
if (moved) { store.set('fyr', moved[1]); history.replaceState(null, '', location.pathname); }
let me = null, status = null, bord = null, side = '', term = '', qr = '', set = null, visFinale = false, besked = '', tilbud = null, tabt = false;

// Resultatet venter lige så længe som fyrværkeriet, så ingen ser det før kongens sidste ord.
const fase = () => status.final && (nu() >= status.final.at + delay() * 1000 || store.get('aabnet') === status.final.at) ? 'final' : nu() >= status.lock ? 'live' : 'foer';
const af = id => BY_ID.get(id), har = t => me.picks.filter(id => af(id).type === t), ting = () => TRIN.flatMap(har).map(id => ({ id, type: af(id).type }));
/** Hvor langt er talen, set fra denne telefon? Studiet fortæller, hvornår kongen begyndte og sluttede. */
const talen = () => { const t = status.sendt, n = nu() - delay() * 1000; return t?.slut && t.slut <= n ? 'slut' : t && t.start <= n || synlige().length ? 'taler' : nu() - status.lock > 360000 ? 'stille' : 'venter'; };
const TALEN = { venter: ['Klar til talen', 'Vi venter på, at kongen begynder.'], taler: ['Kongen taler', 'Hør efter.'], slut: ['Talen er slut', 'Vi tæller op efter den skrevne tale. Læg ikke telefonen væk.'], stille: ['Kongen taler', 'Vi kan ikke høre talen lige nu. Dine ord bliver talt op bagefter.'] };
const fuld = () => TRIN.every(t => har(t).length === TYPER[t].antal), ej = n => n + (/[sxz]$/i.test(n) ? '’' : 's');
const mig = () => ({ id: me.id, name: me.name, picks: me.picks });
const gaester = () => bord?.aaben ? bord.players : [mig()];
const fejl = m => { const f = $('.fejl'); if (f) f.textContent = m; };
// Forsinkelsen gælder hele bordet, medmindre gæsten ser talen et andet sted. Den, der spiller alene, har altid sin egen.
let egen = store.get('forsink'); const delay = () => egen ?? (me?.code ? bord?.delay ?? 0 : 0);
const saet = (el, html) => { if (el.html !== html) { el.html = html; el.innerHTML = html; } }; // Rører kun siden, når noget er nyt, så animationer og fokus får lov at leve.
const maerkat = t => `<i class="pris ${t}">${TYPER[t].point}</i>`;
const maerke = '<p class="maerke">Nytårstalequiz<span id="ur"></span></p>';
const fod = () => `<footer><p>En selskabsleg uden forbindelse til Kongehuset. Vi gemmer navn og ord, og navnet ses kun af dem med jeres bordkode. Alt slettes 1. februar 2027.${status.kontakt ? ` Kontakt: ${esc(status.kontakt)}.` : ''}</p>${me ? '<p><button class="link" data-a="flyt">Skift til en anden telefon</button> <button class="link" data-a="slet">Slet mig</button></p>' : ''}</footer>`;

/* Forsiden */
// Tre rigtige ord med pris. Et tryk lader kongen sige ordet, og så er spillet forklaret.
const PROEV = [['Grønland', 'stjerne', 'nok'], ['Tasmanien', 'raket', 'måske'], ['Svinemælk', 'kanon', 'næppe']];
const tag = e => { const f = $('.taler', e); if (!f || f.klar) return null; f.klar = true; return f; };
function forside() {
  saet(under, fod());
  if (fase() !== 'foer') { saet(oven, `${maerke}<div class="forside"><div class="hoved"><h1>${status.final ? 'Kongen har talt' : 'Kongen er på'}</h1></div>${taler}<div class="tekst"><p>Der er lukket for i år. Har du valgt ord på en anden telefon, så åbn siden dér.</p></div></div>`); return saet(front, '<a class="knap" href="/tv?demo">Se en øvefinale</a>'); }
  const inv = invited && bord, form = inv ? 'ind' : side;
  saet(oven, `${maerke}<div class="forside ${form ? 'udfyld' : ''}"><div class="hoved">${inv ? `<p>Du er inviteret til</p><h1 class="navn">${esc(bord.name)}</h1>` : '<h1><span>Skriv kongens tale,</span> <span>før han <em>holder den.<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9C48 3 118 2 197 6C150 6 96 8 62 12"/></svg></em></span></h1>'}</div>${taler}<div class="proev" role="group" aria-label="Prøv et ord">${PROEV.map(([n, t, m], i) => `<button class="${t}" data-a="proev" data-n="${i}"><b>${n}</b><span>${m}, ${TYPER[t].point} point</span></button>`).join('')}</div><div class="tekst"><p>Udfyld ti huller med ord, du tror, han siger nytårsaften kl. 18. De tæller, uanset hvor i talen de falder.</p><p><b>Flest point vinder.</b></p>${inv || form ? '' : '<p class="storskaerm">Stor skærm i stuen? <a href="/tv">Vis spillet på den</a>, eller <a href="/tv?demo">se en øvefinale</a>.</p>'}</div></div>`);
  const b = `<p class="fejl" role="alert">${esc(besked)}</p>`;
  saet(front, ['ind', 'kode', 'start', 'alene'].includes(form)
    ? `<form data-f="${form}">${inv ? '<p class="kort">Gæt ti ord fra kongens nytårstale. Vi tæller pointene for jer.</p>' : ''}${form === 'kode' ? `<label>Bordkode<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required value="${esc(invited)}"></label>` : ''}<label>Dit navn<input name="name" maxlength="24" autocomplete="given-name" required></label>${b}${form === 'alene' ? '<p>Du spiller mod alle andre i landet. De kan ikke se dit navn.</p>' : ''}<button class="knap">${form === 'start' ? 'Start selskabet' : 'Skriv min tale'}</button>${inv ? '' : '<button type="button" class="link" data-a="hjem">Tilbage</button>'}</form>`
    : `${b}<div class="valg"><button class="knap" data-a="start">Start et selskab</button><button class="knap let" data-a="kode">Jeg har en kode</button></div><div class="bund"><button class="link" data-a="alene">Spil alene mod Danmark</button><span>Gratis. Ingen konto.</span></div>`);
  const f = tag(oven); if (f) sig(f, 'Grønland', 'stjerne', { bliv: true });
}

/* Ordvalget: gæsten skriver kongens tale, én sætning ad gangen */
let hul = 0, byt = false, soeger = false, svarer = false, spring = null; const blade = {};
const prisen = t => `${TYPER[t].point} point`, vare = m => `<button class="vare ${m.type}" data-id="${m.id}" aria-pressed="${me.picks.includes(m.id)}"><span>${esc(m.name)}</span>${m.forms.length > 1 ? `<small>${esc(m.forms.join(', '))}</small>` : ''}</button>`;
function fund() {
  const s = term.toLowerCase().trim(), l = s ? ORD.filter(m => m.name.toLowerCase().includes(s) || m.forms.some(f => f.includes(s))).slice(0, 12) : ORD.filter(m => m.type === HUL[Math.max(0, hul)].type);
  return l.length ? l.map(m => `<div>${maerkat(m.type)}${vare(m)}</div>`).join('') : '<p>Det ord har vi ikke. Prøv et andet.</p>';
}
/** Tegnene lige op ad ordet følger med det ned på næste linje. Ellers kan punktummet stå alene. */
const saetning = (n, id, knap) => {
  const l = linje(n, id), [, foer, op] = /^(.*?)(\S*)$/.exec(l.foer), [, ned, slut] = /^(\S*)(.*)$/.exec(l.slut);
  if (!id) return `${esc(l.foer)}<span class="sammen"><i class="hul" role="img" aria-label="hul"></i>${esc(ned)}</span>${esc(slut)}`;
  const ord = knap ? `<button data-a="ret" data-n="${n}" aria-label="${esc(l.ord)}, ${prisen(l.type)}. Byt ordet" class="gaet ${l.type}">${esc(l.ord)}</button>` : `<b class="gaet ${l.type}">${esc(l.ord)}</b>`;
  return `${esc(foer)}${esc(l.foran)}<span class="sammen">${esc(op)}${ord}${esc(ned)}</span>${esc(slut)}`;
};
const selskab = () => me.code ? `<div class="indbyd"><span>${esc(bord?.name ?? 'Jeres bord')} <b>${esc(me.code)}</b></span><button class="link" data-a="del">Inviter</button></div>` : '';
function pak() {
  const v = fordel(me.picks); if (!byt && !svarer) hul = v.indexOf(null); const slut = hul < 0, t = slut ? '' : HUL[hul].type, d = document.body.dataset; d.trin = t; d.vis = soeger ? 'soeg' : slut ? 'faerdig' : 'skriv'; $('[name=theme-color]').content = t === 'kanon' && !soeger ? '#1023ae' : '#fbf5e5'; saet(under, '');
  if (soeger) {
    saet(oven, `${maerke}<label class="soeg">Find et ord<input id="q" type="search" placeholder="Søg" autocomplete="off"></label><div class="fund" id="fund">${fund()}</div><p class="svag">Kun hele ord tæller, i de former der står under ordet.</p>`);
    $('#q').value = term; return saet(front, '<p class="fejl" role="alert"></p><button class="knap" data-a="lukfind">Tilbage til talen</button>');
  }
  const streg = `<div class="streg" aria-hidden="true">${HUL.map((h, n) => `<i class="${h.type} ${v[n] ? 'paa' : ''} ${n === hul ? 'her' : ''}"></i>`).join('')}</div>`;
  if (slut) {
    const hoej = hoejt(me.picks, me.id); // Én sætning pr. gæst. Otte hele taler gider ingen høre.
    saet(oven, `${maerke}${selskab()}${taler}<h1>Din tale er klar</h1><div class="hoejt ${hoej.type}"><b>Læs den her højt</b><p>${esc(hoej.foer + hoej.foran + hoej.ord + hoej.slut)} ${esc(hoej.efter)}</p></div><div class="talen"><p>${START}</p>${v.map((id, n) => `<p>${saetning(n, id, true)} ${esc(linje(n, id).efter)}</p>`).join('')}<p>${SLUT}</p></div><p class="svag">Tryk på et ord, hvis du vil bytte det.</p>`);
    return saet(front, `<p>${FULDT} point, hvis han siger det hele</p><button class="knap" data-a="luk">Jeg er klar</button>`);
  }
  const staar = v[hul], n = me.picks.length, l = bud(hul, me.id, blade[hul], me.picks.filter(id => id !== staar)); if (staar && !l.some(o => o.id === staar)) l[0] = { id: staar, ord: linje(hul, staar).ord, foran: '' };
  saet(oven, `${maerke}${selskab()}${taler}<div class="ark ${svarer ? 'svar' : ''}">${n || svarer ? '' : '<p class="om">Skriv kongens tale. Siger han dine ord nytårsaften, får du point.</p>'}<p class="nu">${saetning(hul, staar)} <span class="efter" ${svarer ? '' : 'aria-hidden="true"'}>${esc(linje(hul, staar).efter)}</span></p></div>${streg}`);
  saet(front, `<div class="trin"><span>${HAN[t]}</span><i class="pris ${t}">${prisen(t)}</i>${n && !byt ? '<button class="link" data-a="fortryd">Fortryd</button>' : ''}</div><div class="ordene ${svarer ? 'laast' : ''}" role="group" aria-label="${n + (byt ? 0 : 1)} af 10">${l.map(o => { const m = af(o.id); return `<button class="stykke" data-id="${o.id}" aria-pressed="${o.id === staar}"><b>${o.foran ? `<i>${esc(o.foran)}</i>` : ''}${esc(o.ord)}</b>${m.said.length ? `<small>Sagt i ${m.said.join(' og ')}</small>` : ''}</button>`; }).join('')}</div><p class="fejl" role="alert"></p><div class="flere"><button class="link" data-a="andre">Andre ord</button><button class="link" data-a="find">Find et ord</button>${byt ? '<button class="link" data-a="behold">Behold ordet</button>' : '<button class="link" data-a="tilf">Skriv resten</button>'}</div>`);
}
/** Ordet lander i hullet, kongen siger det, og først da kommer pointen. Et tryk springer videre. */
async function skriv(id) {
  if (svarer) return; const t = af(id).type, gl = byt ? fordel(me.picks)[hul] : null;
  if (gl && af(gl).type !== t || !gl && har(t).length >= TYPER[t].antal) return fejl(`Du har dine ${TYPER[t].antal} til ${prisen(t)}. Tryk på et af dem i talen for at bytte.`);
  svarer = true; me.picks = gl ? me.picks.map(x => x === gl ? id : x) : [...me.picks, id]; gem(); hul = fordel(me.picks).indexOf(id); soeger = false; pak(); tik();
  const l = linje(hul, id); $('#hoer').textContent = `${l.foer}${l.foran}${l.ord}${l.slut} ${l.efter}`; navigator.vibrate?.(t === 'kanon' ? [30, 40, 60] : 12); sig($('.taler', oven), l.ord, t, { bliv: true });
  await new Promise(r => { const ur = setTimeout(r, t === 'kanon' ? 2100 : 1600); setTimeout(() => { spring = () => { clearTimeout(ur); r(); }; }, 350); }); spring = null; svarer = byt = false; if (side === 'pak') videre();
}
function videre() { pak(); tik(); oven.scrollTop = 0; if (hul < 0) sig($('.taler', oven), 'Godt nytår', 'stjerne', { bliv: true }); else $('#hoer').textContent = `${HUL[hul].foer} hul ${HUL[hul].slut}`; }

/* Ventetid */
/** Lange ord deles, hvor en dansker ville dele dem. */
const delt = n => esc(n).replace(/(?<=.{3})(skabet|patruljen|jylland|stændighed|rådet|lighed|foldighed|valg|ministeren|plejersker|semitisme|skabt|dygtighed|formørkelse|klokkerne|briller)$/, '&shy;$1');
const liste = (h = new Set(), slut = false) => `<ul class="liste">${ting().map(({ id, type }) => `<li data-ord="${id}" class="${type} ${id === senest ? 'ny ' : ''}${h.has(id) ? 'af' : slut ? 'fuser' : ''}">${maerkat(type)}<span>${delt(af(id).name)}</span></li>`).join('')}</ul>`;
const etiket = (indhold, h2, r) => `<div class="etiket">${h2 ? `<header><h2>${h2}</h2><span>${r}</span></header>` : ''}${indhold}</div>`;
function klar() {
  const kendte = bord?.players ?? [], ps = kendte.some(p => p.id === me.id) ? kendte : [...kendte, { id: me.id, name: me.name, n: me.picks.length }], mangler = ps.filter(p => p.id !== me.id && p.n < 10).length, f = fuld();
  saet(oven, `${maerke.replace('<span id="ur"></span>', '')}<div class="vent"><p>${f ? 'Så er du klar.' : 'Du mangler ord.'} Kongen taler om</p><b class="nedtael" id="ur"></b></div>${taler}`);
  saet(front, etiket(me.picks.length ? liste() : '<p>Du har ikke valgt nogen ord endnu.</p>', esc(ej(me.name)) + ' ord', f ? gemtOrd() : `Mangler ${10 - me.picks.length} ord`));
  const byt = f ? '<button class="link" data-a="pak">Læs eller ret din tale</button>' : '<button class="knap bred" data-a="pak">Skriv talen færdig</button>';
  const flytning = tilbud ? `<section class="tilflyt"><h2>Du er inviteret til ${esc(tilbud.name)}</h2><p>${me.code ? `Du sidder ved ${esc(bord?.name ?? 'et andet bord')}. ` : ''}Dine ord følger med, hvis du flytter.</p><p class="fejl" role="alert"></p><button class="knap bred" data-a="skiftbord">Flyt derhen</button><button class="knap let bred" data-a="bliv">Bliv, hvor jeg er</button></section>` : '';
  saet(under, `${flytning}${me.code ? `${f ? '<button class="knap bred" data-a="del">Inviter gæster</button>' : ''}${byt}${f ? '' : '<button class="knap let bred" data-a="del">Inviter gæster</button>'}<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><div class="qrk"><div class="qr">${qr}</div><span>Skan, eller sig koden højt<b class="kode">${esc(me.code)}</b></span></div>
      <ul class="rk">${ps.map(p => { const n = p.id === me.id ? me.picks.length : p.n; return `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${n === 10 ? p.id === me.id && !sikret() ? 'Gemmer' : 'Klar' : n ? `Mangler ${10 - n} ord` : 'Vælger'}</span></li>`; }).join('')}</ul>${ps.length > 1 && !mangler && f && sikret() ? '<p style="margin-top:12px"><b>Alle er klar.</b></p>' : ''}</section>`
    : `${byt}<section><h2>Dig mod hele Danmark</h2><p>${status.spillere > 1 ? `${nr(status.spillere)} er med indtil nu. ` : ''}Når talen er slut, siger kongen, hvor du ligger i landet.</p></section><section><h2>Er I flere?</h2><button class="knap bred" data-a="nytbord">Start et selskab</button><form data-f="saet"><label>Eller sæt dig ved et bord<input name="code" class="kodefelt" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Kode" required></label><p class="fejl" role="alert"></p><button class="knap let bred">Sæt mig ved bordet</button></form></section>`}
    <section><h2>Sådan gør du kl. 18</h2><ol class="saadan"><li>Se eller hør talen, som I plejer. I behøver ikke være samme sted.</li><li>Læg telefonen foran dig med siden åben. Den siger ikke en lyd.</li><li>Siger kongen et af dine ord, ruller det ud, og du får point af sig selv.</li></ol></section>
    ${me.code ? `<section><h2>Har I en fælles skærm?</h2>${bord?.skaerm ? '<p>Den er koblet på. Finalen kører dér efter talen, og bagefter kommer resultatet her.</p><button class="link" data-a="udenskaerm">Vi bruger den ikke alligevel</button>' : `<p>Så åbn <b>${esc(location.host)}/tv</b> på den, og tast koden. Finalen kører dér efter talen. Ellers klarer telefonerne det hele selv.</p>`}</section>` : ''}${fod()}`);
  if (me.code && !qr) api('qr?b=' + me.code).then(x => { qr = x.svg; if ($('.qr')) $('.qr').innerHTML = qr; }).catch(() => {});
}
/* Under talen. vist er de ord, der er gået af på skærmen. set er dem, der er sat i kø. */
const synlige = () => status.live.filter(x => x.at + delay() * 1000 <= nu() && BY_ID.has(x.id));
const vist = new Set(), koe = []; let senest = null, gang = false, sidst = '', lukSkaal = null;
const point = () => stilling([mig()], vist)[0].point;
/** Hele landet, først når talen er afgjort. Serveren sender kun, hvor mange der har hvor mange point. */
const landet = l => l.reduce((a, [, n]) => a + n, 0), overMig = (p, l) => l.reduce((a, [q, n]) => a + (q > p ? n : 0), 0);
function live() {
  saet(oven, `<div class="stand"><p><span id="talen"></span><small id="foerer"></small></p><div><b id="pt"></b><span>point</span></div></div>${taler}<p class="sidst" id="sidst"></p><p class="sagt" id="sagt"></p>`);
  saet(front, etiket(me.picks.length ? liste(vist) : '<p>Du nåede ikke at vælge ord. Hold øje med de andres.</p>'));
  const hvor = talen(); $('#talen').textContent = TALEN[hvor][0]; const r = hvor === 'venter' && !sidst ? rygter() : []; $('#sidst').textContent = hvor === 'slut' ? TALEN.slut[1] : sidst || (r.length ? r[Math.floor(nu() / 7000) % r.length] : TALEN[hvor][1]); $('#pt').textContent = point(); $('#foerer').textContent = gaester().length > 1 ? foerer(stilling(gaester(), vist), me.id) || (r.length ? TALEN.venter[1] : '') : status.spillere > 1 ? `Du mod ${nr(status.spillere - 1)} ${status.spillere > 2 ? 'andre' : 'anden'}` : '';
  const h = new Set(gaester().flatMap(p => p.picks ?? [])), s = synlige().filter(x => vist.has(x.id)).reverse().slice(0, 12); saet($('#sagt'), s.length ? `<span>Sagt</span>${s.map(({ id }) => `<i class="${me.picks.includes(id) ? af(id).type : h.has(id) ? 'andre' : ''}">${esc(af(id).name)}</i>`).join('')}` : ''); bordet();
}
/** Noget at tale om, mens kongen lader vente på sig: hvem har satset på hvad? De dyreste ord først. */
function rygter() {
  const ps = gaester(), ud = []; if (ps.length < 2) return ud;
  const alle = [...new Set(ps.flatMap(p => p.picks ?? []))].filter(id => BY_ID.has(id)).sort((a, b) => TRIN.indexOf(af(b).type) - TRIN.indexOf(af(a).type));
  for (const id of alle) {
    const hvem = ps.filter(p => p.picks?.includes(id)), mit = hvem.some(p => p.id === me.id), n = af(id).name, t = TYPER[af(id).type].point;
    if (hvem.length === 1 && t > 1) ud.push(mit ? `Kun du har »${n}«. Det giver ${t} point.` : `${hvem[0].name} er alene om »${n}«.`);
    else if (hvem.length === ps.length && ps.length > 2) ud.push(`I har alle »${n}«.`);
    else if (hvem.length === 2 && mit) ud.push(`Du og ${hvem.find(p => p.id !== me.id).name} har begge »${n}«.`);
  }
  return ud;
}
function bordet() {
  const flere = me.code && gaester().length > 1;
  saet(under, `${tabt ? '<section><p><b>Din sidste ændring nåede ikke frem inden kl. 18.</b> Det er ordene her på skærmen, der tæller.</p></section>' : ''}${me.code ? `<section><h2>Stillingen ved bordet</h2><p class="svag">Foreløbige point. Den skrevne tale afgør.</p><ol class="rk">${stilling(gaester(), vist).slice(0, 40).map(p => `<li class="${p.id === me.id ? 'mig' : ''}">${p.id === me.id ? 'Dig' : esc(p.name)}<span>${p.point}</span></li>`).join('')}</ol></section>` : ''}
    <section><h2>Kommer ordene før kongen?</h2><p>Så er jeres billede bagud. ${flere && egen === null ? 'Forsink hele bordet, til det passer.' : 'Forsink din telefon, til det passer.'}</p><div class="skru"><button data-a="minus" aria-label="Mindre forsinkelse">−</button><b>${delay()} sek.</b><button data-a="plus" aria-label="Mere forsinkelse">+</button></div>${flere ? `<button class="link" data-a="egen">${egen === null ? 'Jeg ser talen et andet sted end de andre' : 'Følg bordets forsinkelse igen'}</button>` : ''}<p class="fejl" role="alert"></p></section>${me.code ? '' : '<section><p class="svag">Pointene er foreløbige. Den skrevne tale afgør.</p></section>'}`);
}
function hoer() { // Sætter det i kø, der er blevet synligt siden sidst.
  const syn = synlige(), foerste = set === null, nye = syn.filter(x => !set?.has(x.id)), nuv = new Set(syn.map(x => x.id)); let ret = false;
  for (const id of vist) if (!nuv.has(id)) { vist.delete(id); ret = true; if (me.picks.includes(id)) sidst = `Vi hørte forkert. ${af(id).name} er taget af igen.`; } // Studiet har fortrudt et ord.
  set = nuv;
  for (const x of nye) {
    const hvem = gaester().filter(p => p.picks?.includes(x.id));
    if (!hvem.length || foerste && nu() - x.at - delay() * 1000 > 20000) { vist.add(x.id); ret = true; if (!hvem.length && !foerste && !gang && !koe.length) sidst = `Kongen sagde »${af(x.id).name}«. ${gaester().length > 1 ? 'Den har ingen af jer.' : 'Den har du ikke.'}`; } else koe.push([x.id, hvem]); // Genindlæst side skal ikke skyde det hele af igen.
  }
  if (ret && side === 'live') live(); if (koe.length && !gang) afvikl();
}
async function afvikl() { gang = true; try { while (koe.length && side === 'live') { const [id, hvem] = koe.shift(); if (set.has(id)) await fyr(id, hvem, koe.length > 1 ? 1.8 : 1); } } finally { gang = false; } }
async function fyr(id, hvem, tempo) {
  const m = af(id), mit = hvem.some(p => p.id === me.id), andre = hvem.filter(p => p.id !== me.id).map(p => p.name), n = TYPER[m.type].point;
  const navne = andre.length > 3 ? `${andre.slice(0, 2).join(', ')} og ${andre.length - 2} til` : andre.join(' og ');
  vist.add(senest = id); const foer = $('#pt').textContent;
  sidst = mit ? `${n} point til dig${navne ? `, ${navne}`.replace(/, ([^,]*)$/, andre.length > 1 ? ', $1' : ' og $1') : ''}.` : `${n} point til ${navne}.`; live(); $('#hoer').textContent = `Kongen sagde ${m.name}. ${sidst}`;
  const pt = $('#pt'); if (pt.textContent !== foer) { pt.classList.remove('op'); void pt.offsetWidth; pt.classList.add('op'); }
  if (mit) navigator.vibrate?.(m.type === 'stjerne' ? 90 : [120, 60, 220]);
  await sig($('.taler', oven), m.name, mit ? m.type : 'andre', { tempo: mit ? tempo : tempo * 1.4 }); if (document.hidden) await sov(300);
  if (side === 'live' && m.type === 'kanon') await skaal(m, mit, navne);
}
const skaal = (m, mit, navne) => skilt(['SK', 'ÅL'], `Kongen sagde »${m.name}«`, mit ? `${navne ? `Du og ${navne}` : 'Du'} får 10 point. Op at stå, og hold telefonen i vejret. Sofaen er tilladt.` : `${navne} får 10 point. Du skal op at stå alligevel.`, { sek: koe.length ? 2.5 : 4 });
/** Hele telefonen som ét skilt. Hver linje fylder bredden, og højden strækkes, så linjerne fylder resten, som bogtryk på en plakat. */
function skilt(linjer, h2, p, { x = innerWidth / 2, y = innerHeight * .7, sek = 0, stil = '', papir = true } = {}) {
  const s = $('#skaal'), b = $('.bogstaver', s), W = innerWidth, k = $('.besked', s); s.className = stil; b.setAttribute('aria-label', linjer.join(' '));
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
const bedste = p => { const id = [...p.ramt].sort((a, b) => TRIN.indexOf(af(b).type) - TRIN.indexOf(af(a).type))[0], n = TYPER[af(id).type].point; return n > 1 ? `»${af(id).name}« gav ${n}.` : `${p.ramt.length} ord blev sagt.`; };
const raab = n => n.length > 3 ? `${n.length} vindere` : n.length > 1 ? `${n.slice(0, -1).join(', ')} og ${n.at(-1)}` : n[0];
function slut() {
  if (iGang) return; koe.length = 0; lukSkaal?.(); const f = status.final, h = new Set(f.hits);
  if (!aabnet(f)) { // Er der en fælles skærm, venter telefonen på den. Ellers åbner gæsterne selv, helst på samme tid.
    const s = paaSkaerm();
    saet(oven, `<div class="slut">${s ? '<h1>Se på skærmen</h1><p>Talen er talt op. Nu kører I finalen sammen, og resultatet kommer her bagefter.</p>' : `<h1>Kongen har talt</h1><p>${gaester().length > 1 ? 'Tæl ned fra tre, og tryk på samme tid.' : 'Dine ord skal tælles op.'}</p>`}</div>`);
    saet(front, `<div class="stak">${s ? '<button class="knap let" data-a="spring">Vi har ingen skærm, vis det her</button>' : `<button class="knap" data-a="aabn">Åbn resultatet</button>${gaester().length > 1 ? '<button class="link" data-a="skaerm">Vi kører finalen på en fælles skærm</button>' : ''}`}<p class="fejl" role="alert"></p></div>`);
    saet(under, s ? `<section><p>Ikke i gang endnu? Åbn <b>${esc(location.host)}/tv</b> på skærmen, og tast koden <b>${esc(me.code)}</b>.</p></section>` : ''); return;
  }
  const rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], over = f.hist.filter(([p]) => p > jeg.point).reduce((a, [, n]) => a + n, 0), i = f.hist.reduce((a, [, n]) => a + n, 0), fus = me.picks.length - jeg.ramt.length;
  const top = rang[0].point, bedst = rang.length > 1 && top ? rang.filter(p => p.point === top) : [], n = bedst.map(p => p.id === me.id ? 'Du' : p.name).sort((a, b) => (b === 'Du') - (a === 'Du'));
  const foer = oven.html; saet(oven, `<div class="slut">${n.length ? `${taler}<h1>${esc(n.length > 3 ? `${n.length} delte sejren` : n.length > 1 ? `${n.slice(0, -1).join(', ')} og ${n.at(-1)} vandt` : `${n[0]} vandt`)}</h1><p>med ${top} point${n[0] === 'Du' ? '.' : `. Du fik ${jeg.point}.`}</p>` : `<p>${esc(me.name)}, du fik</p><b class="tal">${jeg.point}</b><p>point</p>`}${me.picks.length ? `<p class="land">Nr. ${nr(over + 1)} af ${nr(i)} i hele landet</p>` : ''}</div>`);
  if (n.length && oven.html !== foer) sig($('.taler', oven), raab(bedst.map(p => p.name)), 'stjerne', { bliv: true });
  saet(front, etiket(me.picks.length ? liste(h, true) : '<p>Du nåede ikke at vælge ord.</p>', esc(ej(me.name)) + ' ord', `${fus} blev ikke sagt`));
  saet(under, `${me.code ? `<section><h2>${esc(bord?.name ?? 'Bordet')}</h2><ol class="rk">${rang.map(p => `<li class="${p.id === me.id ? 'mig' : ''}"><i>${plads(rang, p)}.</i><em>${esc(p.name)}</em><span>${p.point}</span></li>`).join('')}</ol></section>` : ''}${fod()}`);
}
/** Finalen på telefonen: kassen gøres op ord for ord, og vinderen bliver et skilt. */
async function gennemgang() {
  if (iGang) return; const f = status.final, h = new Set(f.hits), rang = stilling(gaester(), h), jeg = rang.find(p => p.id === me.id) ?? stilling([mig()], h)[0], top = rang[0].point, vindere = top ? rang.filter(p => p.point === top) : [], endnu = () => side === 'final' && status.final?.at === f.at;
  iGang = true;
  try {
    saet(under, ''); saet(oven, `<div class="slut"><p>Dine ord tælles op</p><b class="tal" id="pt">0</b><p>point</p></div>`); saet(front, etiket(me.picks.length ? liste() : '<p>Du nåede ikke at vælge ord.</p>')); front.html = null; scrollTo(0, 0); await sov(700); let sum = 0; const takt = 5400 / Math.max(1, me.picks.length); // Alle telefoner er lige længe om det, så ingen kasse røber vinderen.
    for (const { id, type } of ting()) {
      if (!endnu()) return; const li = $(`[data-ord="${id}"]`);
      if (h.has(id)) { li.classList.add('af'); $('#pt').textContent = sum += TYPER[type].point; navigator.vibrate?.(type === 'kanon' ? 200 : 60); } else li.classList.add('fuser'); await sov(takt);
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
  const nyt = me ? side : 'forside'; document.body.dataset.side = nyt; if (nyt !== 'pak') { delete document.body.dataset.trin; delete document.body.dataset.vis; svarer && spring?.(); } if (nyt !== 'pak') $('[name=theme-color]').content = nyt === 'forside' ? '#fbf5e5' : '#1023ae';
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
async function kopier(u, el, ok) { try { await navigator.clipboard.writeText(u); el.textContent = ok; } catch { prompt('Kopiér linket', u); } }
async function forsink(d) {
  const s = Math.min(120, Math.max(0, delay() + d)); if (egen !== null || !me.code) { store.set('forsink', egen = s); return live(); }
  const foer = bord.delay; bord.delay = s; live(); try { await api('forsink', { sek: s }); } catch (e) { bord.delay = foer; live(); fejl(e.message); }
}

const klik = {
  start() { side = 'start'; besked = ''; vis(true); }, kode() { side = 'kode'; besked = ''; vis(true); }, alene() { side = 'alene'; besked = ''; vis(true); }, hjem() { side = ''; besked = ''; vis(true); },
  proev(el) { const [n, t, m] = PROEV[el.dataset.n]; sig($('.taler', oven), n, t, { bliv: true }); $('#hoer').textContent = `Kongen siger ${n}. Det siger han ${m}, og det giver ${TYPER[t].point} point.`; },
  pak() { side = 'pak'; byt = soeger = false; term = ''; vis(true); videre(); },
  ret(el) { hul = +el.dataset.n; byt = true; videre(); }, behold() { byt = false; videre(); }, andre() { blade[hul] = (blade[hul] ?? 0) + 1; pak(); tik(); },
  find() { soeger = true; term = ''; pak(); tik(); oven.scrollTop = 0; $('#q').focus({ preventScroll: true }); }, lukfind() { soeger = false; videre(); },
  fortryd() { const v = fordel(me.picks), n = v.findLastIndex((id, i) => id && i < hul); const id = v[n] ?? me.picks.at(-1); me.picks = me.picks.filter(x => x !== id); gem(); videre(); },
  async skiftbord(el) { el.disabled = true; try { me = { ...await api('bord', { code: tilbud.code }), picks: me.picks }; tilbud = null; bord = null; qr = ''; await hentBord(); vis(true); } catch (e) { fejl(e.message); el.disabled = false; } }, bliv() { tilbud = null; vis(true); },
  tilf() { me.picks = resten(me.picks); gem(); videre(); },
  luk() { side = 'klar'; vis(true); navigator.vibrate?.(25); hentBord().then(() => side === 'klar' && klar()).catch(() => {}); },
  async del(el) { const u = `${location.origin}/?b=${me.code}`; if (navigator.share) try { return await navigator.share({ title: 'Nytårstalequiz', text: `Hvad siger kongen i nytårstalen? Vælg dine ti ord inden kl. 18 nytårsaften. Vi sidder ved bord ${me.code}.`, url: u }); } catch (e) { if (e.name === 'AbortError') return; } await kopier(u, el, 'Linket er kopieret'); },
  async nytbord() { try { me = { ...await api('bord', { ny: true }), picks: me.picks }; await hentBord(); vis(); } catch (e) { fejl(e.message); } },
  flyt(el) { return kopier(`${location.origin}/#t=${store.get('fyr')}`, el, 'Kopieret. Åbn linket på den nye telefon, og del det ikke'); },
  async slet() { if (!confirm('Slet dit navn og dine ord?')) return; try { await api('slet', {}); glem(); bord = null; qr = ''; tilbud = null; besked = 'Du er slettet.'; vis(true); } catch (e) { alert(e.message); } },
  minus() { return forsink(-5); }, plus() { return forsink(5); }, spring() { visFinale = true; vis(true); }, aabn() { return gennemgang(); },
  egen() { store.set('forsink', egen = egen === null ? delay() : null); live(); },
  async skaerm() { try { await api('skaerm', { code: me.code, paa: true }); bord.skaerm = true; visFinale = false; vis(true); } catch (e) { fejl(e.message); } },
  async udenskaerm() { try { await api('skaerm', { code: me.code, paa: false }); bord.skaerm = false; vis(); } catch (e) { fejl(e.message); } },
};
addEventListener('pointerdown', () => { if (svarer) spring?.(); }, true);
document.body.addEventListener('click', e => {
  if (svarer && side === 'pak') return; const a = e.target.closest('[data-a]'), v = e.target.closest('.vare'); if (a) return klik[a.dataset.a]?.(a); if (side !== 'pak') return; const o = e.target.closest('.stykke'); if (o) return o.getAttribute('aria-pressed') === 'true' ? klik.behold() : skriv(o.dataset.id); if (!v) return;
  const id = v.dataset.id; if (me.picks.includes(id)) { me.picks = me.picks.filter(x => x !== id); gem(); byt = false; const y = oven.scrollTop; pak(); tik(); oven.scrollTop = y; } else skriv(id);
});
document.body.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; $('#fund').innerHTML = fund(); oven.html = null; } });

document.body.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, b = $('button', f); b.disabled = true;
  try {
    if (k === 'saet') me = { ...await api('bord', { code: f.code.value }), picks: me.picks };
    else { const r = await api('join', { name: f.name.value, code: k === 'ind' ? invited : k === 'kode' ? f.code.value : undefined, party: k === 'start' }); store.set('fyr', r.token); me = r.me; side = 'pak'; byt = soeger = false; }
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
