import { ORD, BY_ID } from './ord.js';
import { find } from './match.js';
import { $, esc, nr, api, stil, nu, countdown, tilbage } from './common.js';
import { lyt, lytChrome } from './lytter.js';
import { sendetid, erSlut, MINDST } from './sendetid.js';
import { laesUndertekst, ligner } from './undertekst.js';
import { reserve } from './reserve.js';
const main = $('#main'), sess = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fuld */ } } };
let pin = sess.get('pin') ?? '', stand = null, stop = null, foerDel = new Set(), delOrd = new Set(), afvist = new Set(sess.get('afvist') ?? []), auto = new Set(sess.get('auto') ?? []), prove = [], stille = 0, tilstand = '', term = '', tid = sendetid(), laastFoer = null, diffAf = null, hentet = '', uden = false, oevSlut = 0, oevet = null; // oevSlut og oevet er generalprøvens egen slutning og afgørelse. De bliver på computeren.
const post = (path, body = {}) => api(path, { pin, ...body }), fejl = m => { $('#fejl').textContent = m ?? ''; };
/** Fra kl. 17.45 er studiet ægte, så intet skifter, mens kongen går på. Serveren tager først imod kl. 18, og det, der er fundet før, venter i køen. */
const KLAR = 15 * 60000, AABEN = 60000, laast = () => stand && nu() >= stand.lock - KLAR, sendes = () => nu() >= stand.lock + 300, kanStarte = () => !laast() || nu() >= stand.lock - AABEN;
const sagt = () => new Set(stand.live.map(x => x.id)), mindst = () => laast() ? undefined : 0;
const hoert = () => laast() ? stand.live.map(x => x.id) : prove;

function login(m = '') {
  document.body.dataset.fase = 'klar'; main.innerHTML = `<div class="ind"><h1>Studiet</h1><p>Her lytter én computer til talen for alle borde.</p><form id="f"><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label><p class="fejl" id="fejl" role="alert">${esc(m)}</p><button class="knap">Åbn studiet</button></form></div>`;
  $('#f').onsubmit = async e => { e.preventDefault(); pin = e.target.pin.value; try { await hent(); sess.set('pin', pin); ramme(); } catch (x) { fejl(x.message); } };
}
async function hent() { const s = await post('studie'); stil(s.now); stand = s; }
const gemTid = () => sess.set('tid', { laas: laast(), s: tid.stand, k: { tekst: tekstOrd, laest: sidstLaest, fraT, slutT, tekstSlut, brug } });
function ramme() {
  const g = sess.get('tid'); laastFoer = laast(); if (g?.laas === laastFoer) { tid = sendetid(g.s); if (g.k) { tekstOrd = g.k.tekst; sidstLaest = g.k.laest; fraT = g.k.fraT; slutT = g.k.slutT; tekstSlut = g.k.tekstSlut ?? 0; brug = g.k.brug ?? 'begge'; } }
  else if (laast() && stand.sendt && !stand.final) { tid.start(fraT = Date.now()); if (stand.sendt.slut) tid.slut(); } // Studiet er åbnet på en ny computer, mens talen er i gang.
  main.innerHTML = `<div class="styr"><h1 id="fase"></h1><p id="naeste"></p>
    <p id="ned" role="timer" hidden></p><div class="knapper"><button class="knap" data-a="fane">Lyt til en fane</button>${stand.stt ? '<button class="link" data-a="mik">Brug mikrofonen i stedet</button>' : '<button class="link" data-a="chrome">Lyt med Chromes genkendelse</button>'}<button class="knap" data-a="luft" hidden></button><button class="knap" data-a="afgoernu" hidden>Afgør nu</button><button class="knap let" data-a="igen" hidden>Kør generalprøven igen</button><button class="link" data-a="fortryd" hidden></button><button class="link" data-a="reserve" hidden></button><button class="link" data-a="stop" hidden>Stop lytningen</button></div>
    <div class="lyd"><div class="maaler"><i id="top"></i></div><p id="til" role="status"></p></div><p class="fejl" id="fejl" role="alert"></p><p id="med" hidden></p>${stand.stt ? '' : '<p class="svag">ELEVENLABS_API_KEY mangler, så kun Chromes gratis genkendelse med mikrofon er mulig. Den er mindre sikker.</p>'}</div>
  <div class="felt"><section id="trin"><h2>Sådan kører aftenen</h2><ol class="trin"><li>Åbn udsendelsen i sit eget Chrome-vindue kl. 17.50, slå undertekster til, og sæt den i fuld skærm. Tryk Lyt til en fane, vælg den, og slå lyd fra fanen til. Hold musen væk fra udsendelsen.</li><li>Tryk Kongen taler nu, når kongen begynder. Studiet stopper selv ved »Gud bevare Danmark«.</li><li>Kig ordene igennem, og tryk Afgør nu. Så har alle resultatet inden for et minut.</li></ol></section>
  <section id="ordfelt"><h2>Ordene <span id="antal"></span></h2><div class="ordene" id="sagt"></div><p class="svag" id="tagaf">Nyeste først. Tryk på et ord for at tage det af.</p><div id="tjek" hidden><p><b>Tjek kun dem her.</b> De tæller, men er kun fundet det ene sted. Resten er fundet begge steder. Tryk på et ord for at tage det af.</p><div id="kunlyd"><p class="svag">Kun hørt i lyden</p><div class="ordene" id="kunlydord"></div></div><div id="kuntekst"><p class="svag">Kun læst i underteksterne</p><div class="ordene" id="kuntekstord"></div></div></div><div id="brug" role="group" aria-label="Hvor kommer ordene fra?"><button data-a="begge">Begge</button><button data-a="kuntekst">Kun undertekster</button><button data-a="kunlyd">Kun lyd</button></div><p class="svag" id="brugtekst"></p><label>Mangler et ord?<input type="search" id="q" autocomplete="off" placeholder="Søg, og tryk på det"></label><div class="ordene" id="ord"></div></section>
  <section id="hoertfelt"><h2>Underteksterne</h2><p id="laesStatus" role="status"></p><div class="tekst" id="laest"></div><h2>Det, vi hører</h2><div class="tekst" id="tekst"></div><p class="svag" id="hvor"></p><details id="ret"><summary>Begyndte kongen et andet sted?</summary><p>Tryk på den linje, hvor kongen begyndte. Alt før den tages af igen, og alt efter den tælles med.</p><div id="linjer"></div></details></section>
  <section id="afslut" hidden><h2 id="resultat">Resultatet</h2><div id="diff"></div><details id="haand"><summary>Er den skrevne tale kommet?</summary><p>Hent den fra kongehuset.dk, eller kopiér den ind, og sammenlign. Vent ikke på den, for resultatet skal ud nu.</p><button class="knap let" data-a="hent">Hent den skrevne tale</button><p id="hentStatus" role="status"></p><label>Den skrevne tale<textarea id="facit"></textarea></label><button class="knap let" data-a="sammenlign">Sammenlign med teksten</button></details></section>
  <button class="link" data-a="uden" hidden>Afgør uden at lytte</button></div>`;
  if (!laast()) genberegn(); else if (g?.laas && tid.fase !== 'venter' && !stand.final) { fundet(gaelder()); fulgt(); } tegn(); taelMed();
}
/** Hvor mange er med? Dem, der har valgt mindst ét ord. Fejler det, bliver de seneste tal stående, og resten af studiet mærker det ikke. */
async function taelMed() { try { const s = await api('status'), e = $('#med'); if (!e) return; e.innerHTML = `<b>${nr(s.spillere)}</b> ${s.spillere === 1 ? 'spiller' : 'spillere'} <b>${nr(s.borde)}</b> ${s.borde === 1 ? 'bord' : 'borde'} <a href="/tal" target="_blank">Se alle tal</a>`; e.hidden = false; } catch { /* prøver igen */ } }
setInterval(() => { if ($('#med') && !document.hidden) taelMed(); }, 15000);
const FASE = { klar: ['Klar til at lytte', '', ''], venter: ['Venter på kongen', 'Kongen taler nu', ''], paa: ['Kongen taler', 'Kongen er færdig', 'Det var ikke kongen endnu'], slut: ['Kongen er færdig', '', 'Han taler stadig'], final: ['Spillet er afgjort', '', ''], oevet: ['Generalprøven er slut', '', ''] };
/** Det næste, værten skal gøre. Før kl. 17.45 er alt en generalprøve, hvor intet sendes ud. */
const NAESTE = {
  klar: l => l ? 'Tryk her, vælg fanen med udsendelsen, og slå lyd fra fanen til.' : 'Generalprøve: Find en gammel nytårstale på YouTube, tryk her, og vælg fanen. Kør det hele igennem til og med Afgør nu.',
  venter: l => !l ? 'Tryk, når talen begynder i videoen. Kl. 17.45 slutter generalprøven.' : kanStarte() ? 'Tryk, når kongen siger sin første sætning. Intet tæller før det.' : 'Tjek, at teksten nedenfor er fra aftenens udsendelse. Knappen åbner kl. 17.59.',
  paa: l => l ? 'Ordene bliver sendt ud, når han siger dem. Studiet stopper selv ved »Gud bevare Danmark«.' : 'Ordene kommer kun frem her. Studiet stopper selv ved »Gud bevare Danmark«.',
  slut: (l, n) => n ? `Kig ${n === 1 ? 'ordet' : `de ${n} ord`} igennem, ret, hvis et er forkert, og tryk Afgør nu.` : 'Studiet hørte ingen ord. Tilføj dem, eller brug den skrevne tale.',
  oevet: () => `Du afgjorde med ${oevet.n} ord ${oevet.sek} sekunder efter talen. Intet blev sendt ud.`,
  final: () => 'Bordene kan køre finalen.',
};
const HVOR = { ord: 'Stoppet af sig selv ved »Gud bevare Danmark«.', tekst: 'Stoppet af sig selv ved »Gud bevare Danmark«.', stille: 'Stoppet af sig selv efter 40 sekunder uden ord.' };
const html = (sel, h) => { const e = $(sel); if (e.html !== h) { e.html = h; e.innerHTML = h; } }; // Tegnes kun ved ændringer, ellers går et klik tabt, mens teksten løber.
function tegn() {
  if (!$('#sagt') || !stand) return; const f = tid.fase, l = laast(), v = hoert(), oev = !l && f === 'slut', vis = stand.final ? 'final' : oev && oevet ? 'oevet' : f === 'venter' && !stop ? 'klar' : f, [navn, knapTekst, om] = FASE[vis], venter = koe.add.size + koe.remove.size + (koe.tid ? 1 : 0), skjul = (a, ja) => { const e = $(`[data-a=${a}]`); if (e) e.hidden = ja; };
  document.body.dataset.fase = vis; $('#fase').textContent = navn; $('#naeste').textContent = NAESTE[vis](l, v.length); $('#ur').textContent = !l ? `Generalprøve, intet sendes ud. Kl. 17.45 om ${countdown(stand.lock - KLAR - nu())}` : sendes() ? '' : `Nu gælder det. Kl. 18 om ${countdown(stand.lock - nu())}`;
  oevSlut = oev ? oevSlut || Date.now() : 0; if (!oev) oevet = null; const slutAt = l ? stand.sendt?.slut ?? nu() : oevSlut, sek = tilbage(slutAt, l ? nu() : Date.now()); $('#ned').hidden = vis !== 'slut'; $('#ned').textContent = sek ? `0:${String(sek).padStart(2, '0')}`.replace('0:60', '1:00') : 'Minuttet er gået';
  const kanLytte = !stop && !stand.final && f !== 'slut'; for (const a of ['fane', 'mik', 'chrome']) skjul(a, !kanLytte);
  skjul('stop', !stop); skjul('igen', !oev); skjul('luft', !knapTekst || !l && !stop); $('[data-a=luft]').textContent = knapTekst; $('[data-a=luft]').disabled = f === 'venter' && !kanStarte(); skjul('fortryd', !om || !l && !stop && !oev); $('[data-a=fortryd]').textContent = om;
  const afslut = !!stand.final || vis === 'slut' || l && uden; $('#afslut').hidden = !afslut; skjul('uden', !l || !sendes() || f !== 'venter' || afslut); $('#haand').hidden = !!stand.final; $('#resultat').hidden = !stand.final; skjul('afgoernu', vis !== 'slut'); $('[data-a=afgoernu]').disabled = venter > 0;
  $('#trin').hidden = vis !== 'klar' || afslut; $('#ordfelt').hidden = $('#hoertfelt').hidden = vis === 'final' || vis === 'klar' && !tid.linjer.length && !v.length && !afslut; $('.lyd').hidden = !stop && tilstand !== 'stoppet';
  const lyd = { lytter: stille > 40 ? 'Ingen lyd i ti sekunder. Er fanen på lydløs?' : 'Lytter.', igen: 'Forbinder igen. Lyden gemmes imens.', stoppet: 'Lytningen er stoppet.' }[tilstand] ?? 'Lytter ikke endnu.';
  const rt = !res ? '' : over ? '' : resTil === 'lytter' ? ' Reserven lytter med.' : resTil === 'igen' ? ` Reserven svarer ikke${resFejl ? `: ${resFejl.slice(0, 120).replace(/\.$/, '')}` : ''}.` : ' Reserven forbinder.'; skjul('reserve', !stop || !res || !over && resTil !== 'lytter'); $('[data-a=reserve]').textContent = over ? 'Brug ElevenLabs igen' : 'Skift til reserven';
  $('#til').textContent = `${over ? resTil === 'lytter' ? 'Reserven fra OpenAI har taget over og lytter.' : 'Både ElevenLabs og reserven er væk. Søg ordene frem, og tryk på dem.' : lyd}${rt}${!l ? '' : !sendes() ? venter ? ' Ordene sendes kl. 18.' : '' : venter ? ` ${venter} venter på at blive sendt.` : ' Alt er sendt.'}`;
  const t = tid.fase === 'venter' ? tid.linjer.slice(-3).map(x => x.s).join(' ') : tid.talt(); html('#tekst', `${tid.fase === 'venter' ? '<span>' : ''}${esc(t.slice(-700))}${tid.fase === 'venter' ? ` ${esc(tid.del)}</span>` : ` <span>${esc(tid.taler())}</span>`}`); $('#tekst').scrollTop = 1e6;
  $('#hvor').textContent = f === 'venter' ? 'Dæmpet tekst tæller ikke, før du trykker Kongen taler nu.' : HVOR[tid.hvordan] ?? '';
  html('#linjer', tid.linjer.map((x, i) => ({ ...x, i })).slice(Math.max(0, (tid.fra < 0 ? tid.linjer.length : tid.fra) - 40)).slice(0, 60).map(x => `<button class="linjeknap" data-linje="${x.i}" aria-pressed="${x.i === tid.fra}">${esc(x.s.slice(0, 90))}</button>`).join('') || '<p>Ingen linjer endnu.</p>');
  $('#tagaf').hidden = !v.length; $('#antal').textContent = v.length || ''; html('#sagt', v.length ? [...v].reverse().map(id => knap(id, true)).join('') : '<p>Ingen ord endnu.</p>');
  $('#hentStatus').textContent = stand.final ? '' : hentet; const s = $('[data-a=sammenlign]'); s.disabled = l && venter > 0 || !$('#facit').value.trim();
  if (diffAf !== null && diffAf !== noegle() && !stand.final) { diffAf = null; $('#diff').innerHTML = '<p>Teksten eller ordene er ændret. Tryk Sammenlign igen.</p>'; }
  tegnKilder(); liste();
}
const noegle = () => $('#facit').value.trim() || hoert().join();
const knap = (id, paa) => `<button class="ord ${BY_ID.get(id).type}" data-id="${id}" aria-pressed="${paa}">${esc(BY_ID.get(id).name)}<i>${BY_ID.get(id).point}</i></button>`;
function liste() { const h = new Set(hoert()), t = term.toLowerCase().trim(); html('#ord', t ? ORD.filter(m => !h.has(m.id) && (m.name.toLowerCase().includes(t) || m.forms.some(f => f.includes(t)))).slice(0, 40).map(m => knap(m.id, false)).join('') || '<p>Det ord er ikke med i spillet, eller det er allerede sagt.</p>' : ''); }

/* Fundne ord og sendetiden lægges i kø og sendes igen, til serveren har dem. */
const koe = { add: new Set(), remove: new Set(), tid: null }; let sender = false;
async function send() {
  if (sender || !stand || !sendes() || !koe.add.size && !koe.remove.size && !koe.tid) return; const add = [...koe.add], remove = [...koe.remove], t = koe.tid; sender = new Set(add);
  try { const v = await post('ord', { add, remove, tid: t }); add.forEach(x => koe.add.delete(x)); remove.forEach(x => koe.remove.delete(x)); if (koe.tid === t) koe.tid = null; stand = { ...stand, ...v }; fejl(''); }
  catch (e) { if (e.status === 409) { await hent().catch(() => {}); if (stand.final) { koe.add.clear(); koe.remove.clear(); koe.tid = null; } } fejl(e.message); } // Er spillet ikke afgjort, var uret lidt foran serverens, og køen prøver igen.
  sender = false; tegn(); if (koe.add.size || koe.remove.size || koe.tid) setTimeout(send, 1000);
}
function fundet(idliste) {
  for (const id of idliste) {
    if (!laast()) { if (!prove.includes(id) && !afvist.has(id)) { prove.push(id); auto.add(id); } } else if (!stand.final && !afvist.has(id) && (!sagt().has(id) && !koe.add.has(id) || koe.remove.has(id))) { koe.remove.delete(id); koe.add.add(id); auto.add(id); }
  }
  sess.set('auto', [...auto]); send();
}
/** Starten eller slutningen er flyttet: ord, der kun blev sagt udenfor, tages af igen. Dem, du selv har trykket på, bliver. */
function genberegn() {
  if (laast() && stand.final) return;
  const ids = gaelder(), h = new Set(ids); if (!laast()) prove = prove.filter(id => !auto.has(id));
  else for (const id of [...auto]) if (!h.has(id)) { auto.delete(id); koe.add.delete(id); if (sagt().has(id) || sender && sender.has(id)) koe.remove.add(id); }
  fundet(ids);
}
/* To kilder på samme tid. Et ord tæller, når enten underteksterne eller lyden har det, for de tager fejl af forskellige ting. Lyden styrer start og slut.
   Ord, kun den ene har, står på en tjekliste. Driller en kilde, kan værten vælge den fra, og så ryger alle ord, den var alene om. Begge kører videre, så valget kan fortrydes. */
let laeser = null, spor = null, brug = 'begge', laesFejl = '', laesProev = 0, laesNu = '', laesNr = 0, laesLinjer = [], tekstOrd = [], sidstLaest = 0, fraT = 0, slutT = 0, tekstSlut = 0, slutTekst = '';
/** Underteksterne kan hænge lidt efter, så de sidste tolv sekunder efter talen er med, men aldrig noget efter deres eget »Gud bevare Danmark«. */
const iTeksten = () => tid.fase === 'venter' || brug === 'lyd' ? [] : [...new Set(tekstOrd.filter(x => x.set >= fraT && (!slutT || x.set <= slutT + 12000) && (!tekstSlut || x.set <= tekstSlut)).map(x => x.id))];
const iLyden = ids => brug === 'tekst' ? [] : ids, gaelder = () => [...new Set([...iTeksten(), ...iLyden(find(tid.talt()).map(x => x.id))])];
function nulKilder() { tekstOrd = []; fraT = slutT = tekstSlut = 0; slutTekst = ''; }
function stopLaeser(m = '') { laeser?.(); laeser = null; laesNu = ''; laesFejl = m; }
function startLaeser() {
  if (!spor || laeser || spor.readyState === 'ended') return; laesFejl = ''; laesNr = 0;
  laeser = laesUndertekst(spor, { onKlar: tegn, onTik() {},
    onTekst(t, n, set) {
      if (t && laesNu && n !== laesNr && !ligner(laesNu, t)) laesLinjer = [...laesLinjer, laesNu].slice(-60); if (t) { laesNu = t; laesNr = n; }
      if ((t.match(/\p{L}{2,}/gu) ?? []).length >= 3) sidstLaest = Date.now(); // Et logo eller støj er ikke en undertekst.
      if (erSlut(t) && tid.fase !== 'venter' && !tid.stand.bliv && Date.now() - tid.stand.vedPaa >= (mindst() ?? MINDST)) {
        if (!tekstSlut || ligner(slutTekst, t)) { tekstSlut = set; slutTekst = t; } // Den samme undertekst kan blive læst igen.
        if (brug !== 'lyd' && tid.fase === 'paa') { tid.slutTekst(Date.now()); fulgt(true); }
      }
      tegn();
    },
    onOrd(ids, set) { tekstOrd.push(...ids.map(id => ({ id, set }))); fundet(iTeksten()); gemTid(); tegn(); },
    onFejl(m) { console.warn('undertekster', m); laeser = null; stopLaeser(m); tegn(); if (laesProev++ < 5) setTimeout(startLaeser, 4000); } });
}
/** Vælg en kilde fra eller til. Alle ord regnes om med det samme. Dem, værten selv har trykket på, bliver. */
function vaelg(v) { brug = v; if (v !== 'lyd' && !laeser) { laesProev = 0; startLaeser(); } delOrd.clear(); foerDel = new Set(); fulgt(true); }
let kunAf = null, kunId = []; const kunSet = new Map(); // Hvornår lyden havde ordet først. Underteksten får otte sekunder til at komme med det samme ord.
function tegnKilder() {
  const s = !stop ? '' : brug === 'lyd' ? 'Valgt fra. Kun lyden lægger ord ind.' : brug === 'tekst' ? laesFejl || !laeser ? 'Kan ikke læses, og lyden er valgt fra. Vælg Begge.' : 'Læses. Kun underteksterne lægger ord ind.' : laesFejl ? `Kan ikke læses (${laesFejl.slice(0, 100)}). Lyden lægger ord ind.` : !laeser ? 'Kræver, at du deler en fane. Lyden lægger ord ind.' : Date.now() - sidstLaest < 15000 ? 'Læses. Både underteksterne og lyden lægger ord ind.' : sidstLaest ? 'Ingen undertekst lige nu. Lyden lægger ord ind imens.' : 'Ingen undertekster fundet endnu. Slå dem til i udsendelsen. Lyden lægger ord ind imens.';
  $('#laesStatus').textContent = s;
  html('#laest', `${esc(laesLinjer.join(' ').slice(-400))} <span>${esc(laesNu)}</span>`); $('#laest').scrollTop = 1e6;
  const t = tid.talt(); if (t !== kunAf) { kunAf = t; kunId = find(t).map(x => x.id); for (const id of kunId) if (!kunSet.has(id)) kunSet.set(id, Date.now()); for (const id of kunSet.keys()) if (!kunId.includes(id)) kunSet.delete(id); }
  const n = Date.now(), h = new Set(hoert()), it = iTeksten(), begge = !stand.final && brug === 'begge' && sidstLaest > fraT && t, sidstSet = id => Math.min(...tekstOrd.filter(x => x.id === id && x.set >= fraT).map(x => x.set));
  const kl = begge ? kunId.filter(id => h.has(id) && !it.includes(id) && n - kunSet.get(id) > 8000) : [], kt = begge ? it.filter(id => h.has(id) && !kunId.includes(id) && n - sidstSet(id) > 8000) : [];
  $('#tjek').hidden = !kl.length && !kt.length; for (const [navn, l] of [['kunlyd', kl], ['kuntekst', kt]]) { $(`#${navn}`).hidden = !l.length; html(`#${navn}ord`, l.map(id => knap(id, true)).join('')); }
  $('#brug').hidden = $('#brugtekst').hidden = !!stand.final || !spor && brug === 'begge'; for (const [a, v] of [['begge', 'begge'], ['kuntekst', 'tekst'], ['kunlyd', 'lyd']]) $(`#brug [data-a=${a}]`).setAttribute('aria-pressed', brug === v);
  $('#brugtekst').textContent = brug === 'begge' ? 'Driller den ene, så vælg den anden. Så ryger de ord, den var alene om.' : `Ord, som kun ${brug === 'tekst' ? 'lyden' : 'underteksterne'} har, er taget af. Dem, du selv har trykket på, bliver.`;
}
let sendtFase = null;
function fulgt(flyttet) { // Efter alt, der kan ændre, om kongen taler.
  if (tid.fase === 'venter' || tid.stand.bliv) tekstSlut = 0; slutT = tid.fase === 'slut' ? slutT || Date.now() : 0;
  if (tid.fase !== sendtFase) { if (sendtFase !== null || tid.fase !== 'venter') { if (laast() && !stand.final) koe.tid = tid.fase; } sendtFase = tid.fase; }
  gemTid(); if (flyttet) genberegn(); else send(); tegn();
}
const start0 = () => tid.stand.fra && `${tid.stand.fra.i}`;
function onDel(t) { // Et ord skal stå fast i to udkast og have et ord efter sig, før det tæller.
  const f = start0(); tid.udkast(t, Date.now(), mindst()); const u = tid.taler(), rest = tid.fase === 'slut' && tid.hvordan !== 'tekst' ? u : u.replace(/\s*\S*$/, ''), nye = new Set(rest ? find(tid.talt() + ' ' + rest).map(x => x.id) : []);
  const to = iLyden([...nye].filter(id => foerDel.has(id))); for (const id of to) if (laast() && !sagt().has(id) && !koe.add.has(id)) delOrd.add(id); fundet(to); foerDel = nye; fulgt(f !== start0());
}
function onFast(t) { const f = start0(); tid.fast(t, Date.now(), mindst()); foerDel = new Set(); const ids = find(tid.talt()).map(x => x.id); const it = iTeksten(); for (const id of delOrd) if (!ids.includes(id) && !it.includes(id) && auto.delete(id)) { koe.add.delete(id); koe.remove.add(id); } delOrd.clear(); fundet(iLyden(ids)); fulgt(f !== start0()); } // delOrd: ord fra udkastet. Retter tjenesten »fred« til »brød«, tages Fred af igen.

/** Udkastet falder bort. Alt, der ikke står i en linje eller en undertekst, tages af igen. Med gem bliver udkastet selv stående. */
function udkastVaek(gem) { tid.afbrudt(Date.now(), gem); foerDel = new Set(); delOrd.clear(); genberegn(); }
/* Reserven hører det samme som ElevenLabs. Den styrer kun, når over er sand: ElevenLabs er væk, er døv, eller værten har valgt reserven (tving). */
let res = null, resTil = '', resFejl = '', resLinjer = [], resDel = '', over = false, tving = false, nedeFra = 0, sidstTekst = 0, sidstFast = 0;
function resStop() { res?.stop(); res = null; resTil = ''; resFejl = ''; resLinjer = []; resDel = ''; over = tving = false; nedeFra = 0; }
function resStart() {
  resStop(); sidstTekst = sidstFast = Date.now(); if (!stand.reserve) return;
  res = reserve({ nyAdgang: () => post('reserve'), onTilstand: (t, m) => { if (over && t === 'igen') udkastVaek(true); resTil = t; resFejl = t === 'igen' ? m ?? '' : ''; if (t === 'igen') resDel = ''; tegn(); },
    onDel: t => { resDel = t; if (over) onDel(t); }, onFast: t => { resDel = ''; if (!t.trim()) return; resLinjer.push({ s: t, at: Date.now() }); if (resLinjer.length > 200) resLinjer.shift(); if (over) onFast(t); } });
}
/** Reserven tager over. Det, den har hørt, siden ElevenLabs sidst skrev noget, kommer med, så hullet bliver fyldt. */
function tagOver() {
  const fra = Math.max(sidstFast - 2000, tid.fase === 'venter' ? 0 : tid.stand.vedPaa); over = true; tid.afbrudt(Date.now()); tid.glemUdkast(); foerDel = new Set(); delOrd.clear(); fejl('');
  for (const l of resLinjer.filter(l => l.at > fra)) onFast(l.s); genberegn(); if (resDel) onDel(resDel); gemTid(); tegn();
}
function givTilbage() { if (resDel) onFast(resDel); over = false; nedeFra = 0; sidstTekst = sidstFast = Date.now(); udkastVaek(); tegn(); }
function resTjek() { const n = Date.now(); if (res && stop && !over && resTil === 'lytter' && (tving || nedeFra && tilstand === 'igen' && n - nedeFra >= 4000 || n - sidstTekst > 12000 && resLinjer.filter(l => l.at > sidstTekst + 1000).length >= 3)) tagOver(); }
/** ElevenLabs har skrevet noget. Styrer reserven, får ElevenLabs styringen igen, medmindre værten har valgt reserven. */
const fraHoved = (t, videre, fast) => { if (t.trim()) { nedeFra = 0; if (over && !tving) givTilbage(); sidstTekst = Date.now(); if (fast) sidstFast = Date.now(); } if (!over) videre(t); };
let aabner = false; const start = async kilde => {
  if (aabner || stop) return; aabner = true; fejl(''); if (!laast()) { tid = sendetid(); prove = []; afvist.clear(); sess.set('afvist', []); sendtFase = null; sidstLaest = 0; laesLinjer = []; nulKilder(); } const cb = { onDel: t => fraHoved(t, onDel, false), onFast: t => fraHoved(t, onFast, true), onLyd: (b, top) => res?.lyd(b, top), onBillede: s => { spor = s; laesProev = 0; startLaeser(); }, onTilstand: (t, m) => { if (t === 'igen') nedeFra ||= Date.now(); if (!over && t === 'igen') udkastVaek(true); else if (!over && t === 'lytter') { tid.afbrudt(Date.now()); foerDel = new Set(); delOrd.clear(); } tilstand = t; if (t === 'stoppet') { stop = null; sov(false); resStop(); spor = null; stopLaeser(); } if (over && t === 'igen') return tegn(); if (m) fejl(m); else if (t === 'lytter') fejl(''); tegn(); }, onTop: v => { stille = v < .01 ? stille + 1 : 0; $('#top').style.width = Math.min(100, v * 140) + '%'; } };
  if (kilde !== 'chrome') resStart(); try { stop = kilde === 'chrome' ? await lytChrome(cb) : await lyt({ kilde, nyUrl: async () => (await post('lyd')).url, ...cb }); } catch (e) { fejl(e.name === 'NotAllowedError' ? 'Du sagde nej til at dele lyden.' : e.message); } aabner = false; if (stop) sov(true); else resStop(); tegn();
};
let laas = null; async function sov(paa) { try { if (paa) laas = await navigator.wakeLock?.request('screen'); else { await laas?.release(); laas = null; } } catch { /* ikke muligt */ } } // Computeren må ikke gå i dvale, mens den lytter.
addEventListener('visibilitychange', () => { if (!document.hidden && stop) sov(true); });
async function afgoer(hits) {
  const l = laast(), sek = Math.round((Date.now() - oevSlut) / 1000); if (!confirm(`${l ? '' : 'GENERALPRØVE, intet sendes ud. '}${hits.length ? `Afgør med ${hits.length} ord? Bordene kan køre finalen med det samme.` : 'Afgør med NUL ord? Så får ingen i landet point. Tryk kun OK, hvis det er rigtigt.'}`)) return;
  if (!l || !laast()) { if (!laast() && tid.fase === 'slut') { stop?.(); oevet = { n: hits.length, sek }; diffAf = null; $('#diff').innerHTML = ''; } return tegn(); } // En generalprøve kan aldrig blive til et rigtigt resultat, heller ikke hvis klokken bliver 17.45 imens.
  try { stand = { ...stand, ...await post('afgoer', { hits }) }; diffAf = null; $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b> Bordene kan køre finalen.</p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } }
const klik = {
  fane: () => start('fane'), mik: () => start('mik'), chrome: () => start('chrome'), stop() { stop?.(); stop = null; tegn(); },
  luft() { fejl(''); if (tid.fase === 'venter') tid.start(fraT = Date.now()); else tid.slut(); foerDel = new Set(); fulgt(true); },
  fortryd() { if (tid.fase === 'slut') tid.fortsaet(); else tid.fortryd(Date.now()); foerDel = new Set(); fulgt(true); },
  begge: () => vaelg('begge'), kuntekst: () => vaelg('tekst'), kunlyd: () => vaelg('lyd'),
  igen() { resLinjer = []; nulKilder(); tid.nulstil(); prove = []; afvist.clear(); sess.set('afvist', []); foerDel = new Set(); oevet = null; $('#facit').value = ''; $('#diff').innerHTML = ''; diffAf = null; hentet = ''; $('#haand').open = false; fulgt(true); }, // Kun i generalprøven. Lytningen fortsætter.
  reserve() { if (over) { tving = false; givTilbage(); } else { tving = true; resTjek(); } tegn(); },
  uden() { uden = true; $('#haand').open = true; tegn(); },
  async hent() { hentet = 'Henter …'; tegn(); try { const { tekst } = await post('skrevet', { aar: 2026 }); if (!tekst) hentet = 'Talen er ikke på kongehuset.dk endnu. Prøv igen om lidt.'; else { $('#facit').value = tekst; hentet = `Hentet. ${nr(tekst.split(/\s+/).length)} ord.`; klik.sammenlign(); } } catch (e) { hentet = e.message; } tegn(); },
  sammenlign() {
    const skrevet = $('#facit').value.trim(), h = new Set(hoert()), f = skrevet ? find(skrevet) : [...h].map(id => ({ id })), facit = new Set(f.map(x => x.id));
    const nye = f.filter(x => !h.has(x.id)), vaek = [...h].filter(id => !facit.has(id)); diffAf = noegle();
    $('#diff').innerHTML = `<p><b>${nr(facit.size)} ord tæller.</b> ${skrevet ? 'Kig dem igennem, og fjern krydset, hvis et er talt forkert.' : 'Det er ordene fra lytningen.'}</p>${vaek.length ? `<p>Hørt, men ikke skrevet: ${esc(vaek.map(id => BY_ID.get(id).name).join(', '))}.</p>` : ''}${nye.length ? `<p>Skrevet, men ikke hørt: ${esc(nye.map(x => BY_ID.get(x.id).name).join(', '))}.</p>` : ''}<div>${f.map(x => `<label class="kryds"><input type="checkbox" value="${x.id}" checked><span><b>${esc(BY_ID.get(x.id).name)}</b>${x.ctx ? `<small>… ${esc(x.ctx)} …</small>` : ''}</span></label>`).join('')}</div><button class="knap" data-a="afgoer">Afgør for alle borde</button>`;
  },
  afgoer: () => afgoer([...document.querySelectorAll('.kryds input:checked')].map(x => x.value)), async afgoernu() { if (laast()) try { await hent(); tegn(); } catch (e) { return fejl(e.message); } if (!stand.final) afgoer(hoert()); },
  async aabn() { if (!confirm('Træk resultatet tilbage for alle?')) return; try { stand = { ...stand, ...await post('aabn') }; $('#diff').innerHTML = '<p>Resultatet er trukket tilbage.</p>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } },
};
document.body.addEventListener('click', e => {
  const l = e.target.closest('[data-linje]'); if (l) { if (tid.fase === 'venter' && !kanStarte()) return fejl('Kongen kan først begynde kl. 17.59.'); const i = +l.dataset.linje; fraT = tid.linjer[i - 1]?.t ?? (tid.linjer[i]?.t ?? Date.now()) - 15000; tid.startVed(i, Date.now()); return fulgt(true); }
  const a = e.target.closest('[data-a]')?.dataset.a, id = e.target.closest('.ord')?.dataset.id; if (a) return klik[a]?.(); if (!id) return;
  if (!laast()) { if (prove.includes(id)) { prove = prove.filter(x => x !== id); auto.delete(id); afvist.add(id); } else { afvist.delete(id); prove.push(id); } return tegn(); }
  if (stop && tid.fase === 'venter') return fejl('Tryk Kongen taler nu først. Så kan du rette ordene.'); // Intet når ud, før talen er begyndt.
  if (sagt().has(id)) { koe.remove.add(id); koe.add.delete(id); afvist.add(id); auto.delete(id); } else { koe.add.add(id); koe.remove.delete(id); afvist.delete(id); } sess.set('afvist', [...afvist]); send();
});
main.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; liste(); } if (e.target.id === 'facit') tegn(); });
addEventListener('beforeunload', e => { if (stop) e.preventDefault(); });
setInterval(() => {
  if (!stand || !$('#fase')) return;
  if (laastFoer !== laast()) { laastFoer = laast(); uden = false; oevet = null; oevSlut = 0; $('#haand').open = false; tid.nulstil(); prove = []; auto = new Set(); afvist = new Set(); sess.set('afvist', []); $('#facit').value = ''; $('#diff').innerHTML = ''; hentet = ''; diffAf = null; sendtFase = null; foerDel = new Set(); resLinjer = []; nulKilder(); laesLinjer = []; if (over && tving) { tving = false; givTilbage(); } gemTid(); } // Kl. 17.45 er generalprøven slut, og alt begynder forfra.
  send(); resTjek(); const f = tid.fase; tid.tik(Date.now(), (tilstand === 'lytter' || over && resTil === 'lytter') && !!stop && stille < 40); if (f !== tid.fase) fulgt(true);
  tegn(); if (stand.final && !$('#diff').innerHTML) $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b></p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>';
}, 1000);
if (pin) hent().then(ramme).catch(e => login(e.message)); else login();
