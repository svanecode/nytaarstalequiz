import { ORD, TYPER, BY_ID } from './ord.js';
import { find } from './match.js';
import { $, esc, nr, store, api, stil, nu, countdown } from './common.js';
import { lyt, lytChrome } from './lytter.js';
const main = $('#main'), sess = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fuld */ } } };
let pin = sess.get('pin') ?? '', stand = null, stop = null, tekst = sess.get('tekst') ?? '', del = '', spring = 0, paaLuften = sess.get('luft') ?? false, foerDel = new Set(), afvist = new Set(sess.get('afvist') ?? []), prove = [], top = 0, stille = 0, tilstand = '', term = '', facit = null, facitTekst = '';
const post = (path, body = {}) => api(path, { pin, ...body }), fejl = m => { $('#fejl').textContent = m ?? ''; };
const laast = () => stand && nu() >= stand.lock, sagt = () => new Set(stand.live.map(x => x.id));

function login(m = '') {
  main.innerHTML = `<h1>Studiet</h1><p class="stor">Her lytter én computer til talen for alle borde.</p><form id="f"><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label><p class="fejl" id="fejl" role="alert">${esc(m)}</p><button class="knap">Åbn studiet</button></form>`;
  $('#f').onsubmit = async e => { e.preventDefault(); pin = e.target.pin.value; try { await hent(); sess.set('pin', pin); ramme(); } catch (x) { fejl(x.message); } };
}
async function hent() { const s = await post('studie'); stil(s.now); stand = s; }
function ramme() {
  main.innerHTML = `<h1>Studiet</h1><p class="fejl" id="fejl" role="alert"></p>
  <section><h2>1. Lyt</h2><p>Hør talen i en Chrome-fane, og del fanens lyd. Det er renere end en mikrofon foran tv'et. Vælg den hurtigste udsendelse, du kan finde.</p><div class="raekke">${stand.stt ? '<button class="knap" data-a="fane">Lyt til en fane</button><button class="knap let" data-a="mik">Brug mikrofonen</button>' : '<button class="knap" data-a="chrome">Lyt med Chromes genkendelse</button>'}<button class="knap let" data-a="stop" hidden>Stop</button></div>
    ${stand.stt ? '' : '<p class="svag">ELEVENLABS_API_KEY mangler, så kun Chromes gratis genkendelse med mikrofon er mulig. Den er mindre sikker.</p>'}<div class="maaler"><i id="top"></i></div><p id="til"></p><div class="tekst" id="tekst"></div></section>
  <section><h2>2. Kongen taler</h2><p>Tryk, når kongen begynder, og igen, når han er færdig. Ellers tæller værtens snak med.</p><button class="knap" data-a="luft"></button><p id="luft"></p></section>
  <section><h2>3. Ordene</h2><p>Tryk på et ord for at tilføje eller fjerne det. Et ord, du fjerner, kommer ikke igen af sig selv.</p><div class="ordene" id="sagt"></div><label>Søg i alle ord<input type="search" id="q" autocomplete="off"></label><div class="ordene" id="ord"></div></section>
  <section><h2>4. Afgør</h2><p>Indsæt den skrevne tale fra kongehuset.dk, fra første sætning til og med »Gud bevare Danmark«. Er den ikke ude, så lad feltet stå tomt. Så gælder ordene ovenfor.</p><label>Den skrevne tale<textarea id="facit"></textarea></label><button class="knap let" data-a="sammenlign">Sammenlign</button><div id="diff"></div></section>`;
  tegn();
}
function tegn() {
  if (!$('#sagt') || !stand) return; const h = sagt();
  $('[data-a=stop]').hidden = !stop; for (const a of ['fane', 'mik', 'chrome']) if ($(`[data-a=${a}]`)) $(`[data-a=${a}]`).hidden = !!stop;
  $('[data-a=luft]').textContent = paaLuften ? 'Kongen er færdig' : 'Kongen taler nu'; $('[data-a=luft]').disabled = !laast() || !!stand.final;
  $('#luft').textContent = stand.final ? 'Spillet er afgjort.' : !laast() ? `Prøvetid. Intet bliver sendt ud. Åbner om ${countdown(stand.lock - nu())}.` : paaLuften ? 'På luften. Fundne ord sendes til alle borde.' : 'Ikke på luften endnu. Fundne ord bliver ikke sendt.';
  $('#til').textContent = { lytter: stille > 40 ? 'Ingen lyd i ti sekunder. Er fanen på lydløs?' : 'Lytter.', igen: 'Forbinder igen. Lyden gemmes imens.', stoppet: 'Stoppet.' }[tilstand] ?? '';
  $('#tekst').innerHTML = `${esc(tekst.slice(-700))} <span>${esc(del.slice(spring))}</span>`; $('#tekst').scrollTop = 1e6;
  const vist = laast() ? stand.live.map(x => x.id) : prove;
  const ord = vist.length ? vist.map(id => knap(id, true)).join('') : '<p>Ingen ord endnu.</p>', felt = $('#sagt'); if (felt.html !== ord) { felt.html = ord; felt.innerHTML = ord; } // Tegnes kun ved nye ord, ellers går et klik tabt, mens teksten løber.
  liste();
}
const knap = (id, paa) => `<button class="ord ${BY_ID.get(id).type}" data-id="${id}" aria-pressed="${paa}">${esc(BY_ID.get(id).name)}</button>`;
let listeHtml = ''; function liste() { const h = sagt(), t = term.toLowerCase().trim(), l = ORD.filter(m => !h.has(m.id) && (!t || m.name.toLowerCase().includes(t) || m.forms.some(f => f.includes(t)))).slice(0, t ? 40 : 300).map(m => knap(m.id, false)).join(''); if (l !== listeHtml || !$('#ord').innerHTML) { listeHtml = l; $('#ord').innerHTML = l; } }

/* Fundne ord lægges i kø og sendes igen, til serveren har dem. */
const koe = { add: new Set(), remove: new Set() }; let sender = false;
async function send() {
  if (sender || !koe.add.size && !koe.remove.size) return; sender = true; const add = [...koe.add], remove = [...koe.remove];
  try { const v = await post('ord', { add, remove }); add.forEach(x => koe.add.delete(x)); remove.forEach(x => koe.remove.delete(x)); stand = { ...stand, ...v }; fejl(''); }
  catch (e) { if (e.status === 409) { koe.add.clear(); koe.remove.clear(); await hent().catch(() => {}); } fejl(e.message); }
  sender = false; tegn(); if (koe.add.size || koe.remove.size) setTimeout(send, 1000);
}
function fundet(idliste) {
  for (const id of idliste) {
    if (!laast()) { if (!prove.includes(id)) prove.push(id); } else if (paaLuften && !stand.final && !afvist.has(id) && !sagt().has(id)) koe.add.add(id);
  }
  send();
}
const haler = () => tekst.slice(-90);
function onDel(t) { // Et ord skal stå fast i to udkast og have et ord efter sig, før det tæller.
  del = t; const rest = t.slice(spring).replace(/\s*\S*$/, ''), nu2 = new Set(rest ? find(haler() + ' ' + rest).map(x => x.id) : []);
  fundet([...nu2].filter(id => foerDel.has(id))); foerDel = nu2; tegn();
}
function onFast(t) { tekst = (tekst + ' ' + t.slice(spring)).trim(); spring = 0; del = ''; foerDel = new Set(); sess.set('tekst', tekst); fundet(find(tekst).map(x => x.id)); tegn(); }

const start = async kilde => {
  fejl(''); const cb = { onDel, onFast, onTilstand: (t, m) => { if (t === 'igen') { del = ''; spring = 0; foerDel = new Set(); } tilstand = t; if (t === 'stoppet') stop = null; if (m) fejl(m); else if (t === 'lytter') fejl(''); tegn(); }, onTop: v => { top = v; stille = v < .01 ? stille + 1 : 0; $('#top').style.width = Math.min(100, v * 140) + '%'; } };
  try { stop = kilde === 'chrome' ? await lytChrome(cb) : await lyt({ kilde, nyUrl: async () => (await post('lyd')).url, ...cb }); } catch (e) { fejl(e.name === 'NotAllowedError' ? 'Du sagde nej til at dele lyden.' : e.message); } tegn();
};
const klik = {
  fane: () => start('fane'), mik: () => start('mik'), chrome: () => start('chrome'), stop() { stop?.(); stop = null; tegn(); },
  luft() { paaLuften = !paaLuften; if (paaLuften) { tekst = ''; spring = del.length; foerDel = new Set(); sess.set('tekst', ''); } sess.set('luft', paaLuften); tegn(); },
  sammenlign() {
    facitTekst = $('#facit').value; const h = sagt(), f = facitTekst.trim() ? find(facitTekst) : stand.live.map(x => ({ id: x.id })); facit = new Map(f.map(x => [x.id, x.ctx]));
    const nye = f.filter(x => !h.has(x.id)), vaek = [...h].filter(id => !facit.has(id));
    $('#diff').innerHTML = `<p><b>${nr(facit.size)} ord tæller.</b> ${facitTekst.trim() ? 'Kig dem igennem, og fjern krydset, hvis et er talt forkert.' : 'Det er ordene fra lytningen.'}</p>${vaek.length ? `<p>Hørt, men ikke skrevet: ${esc(vaek.map(id => BY_ID.get(id).name).join(', '))}.</p>` : ''}${nye.length ? `<p>Skrevet, men ikke hørt: ${esc(nye.map(x => BY_ID.get(x.id).name).join(', '))}.</p>` : ''}<div>${f.map(x => `<label class="kryds"><input type="checkbox" value="${x.id}" checked><span><b>${esc(BY_ID.get(x.id).name)}</b>${x.ctx ? `<small>… ${esc(x.ctx)} …</small>` : ''}</span></label>`).join('')}</div><button class="knap" data-a="afgoer">Afgør for alle borde</button>`;
  },
  async afgoer() { const hits = [...document.querySelectorAll('.kryds input:checked')].map(x => x.value); if (!confirm(`Afgør med ${hits.length} ord? Bordene kan køre finalen med det samme.`)) return; try { stand = { ...stand, ...await post('afgoer', { hits }) }; paaLuften = false; sess.set('luft', false); $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b> Bordene kan køre finalen.</p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } },
  async aabn() { if (!confirm('Træk resultatet tilbage for alle?')) return; try { stand = { ...stand, ...await post('aabn') }; $('#diff').innerHTML = '<p>Resultatet er trukket tilbage.</p>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } },
};
document.body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a, id = e.target.closest('.ord')?.dataset.id; if (a) return klik[a]?.(); if (!id) return;
  if (!laast()) return fejl('Ord kan først sendes ud kl. 18.00.');
  if (sagt().has(id)) { koe.remove.add(id); koe.add.delete(id); afvist.add(id); } else { koe.add.add(id); koe.remove.delete(id); afvist.delete(id); } sess.set('afvist', [...afvist]); send();
});
main.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; liste(); } });
addEventListener('beforeunload', e => { if (stop) e.preventDefault(); });
let var_ = null; setInterval(() => { if (!stand || !$('#luft')) return; if (var_ !== laast()) { var_ = laast(); prove = []; } tegn(); if (stand.final && !$('#diff').innerHTML) $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b></p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>'; }, 1000);
if (pin) hent().then(ramme).catch(e => login(e.message)); else login();
