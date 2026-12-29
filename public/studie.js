import { ORD, TYPER, BY_ID } from './ord.js';
import { find } from './match.js';
import { $, esc, nr, store, api, stil, nu, countdown } from './common.js';
import { delFane, lyt, lytChrome } from './lytter.js';
import { laesUndertekst } from './undertekst.js';
const main = $('#main'), sess = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fuld */ } } };
let pin = sess.get('pin') ?? '', stand = null, stop = null, tekst = sess.get('tekst') ?? '', del = '', spring = 0, paaLuften = sess.get('luft') ?? false, foerDel = new Set(), afvist = new Set(sess.get('afvist') ?? []), prove = [], top = 0, stille = 0, tilstand = '', term = '', facit = null, facitTekst = '';
let spor = null, laeser = null, laesTil = store.get('undertekst') ?? true, forsink = store.get('tekstforsink') ?? 0, luftFra = 0, holdt = [], laest = [], laestNr = 0, laestNu = '', laestStatus = '';
const post = (path, body = {}) => api(path, { pin, ...body }), fejl = m => { $('#fejl').textContent = m ?? ''; };
const laast = () => stand && nu() >= stand.lock, sagt = () => new Set(stand.live.map(x => x.id));

function login(m = '') {
  main.innerHTML = `<h1>Studiet</h1><p class="stor">Her lytter én computer til talen for alle borde.</p><form id="f"><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label><p class="fejl" id="fejl" role="alert">${esc(m)}</p><button class="knap">Åbn studiet</button></form>`;
  $('#f').onsubmit = async e => { e.preventDefault(); pin = e.target.pin.value; try { await hent(); sess.set('pin', pin); ramme(); } catch (x) { fejl(x.message); } };
}
async function hent() { const s = await post('studie'); stil(s.now); stand = s; }
function ramme() {
  main.innerHTML = `<h1>Studiet</h1><p class="fejl" id="fejl" role="alert"></p>
  <section><h2>1. Lyt</h2><p>Åbn talen i en Chrome-fane med undertekster, og del fanen og dens lyd. Så bliver både underteksterne og lyden brugt. Vælg den hurtigste udsendelse, du kan finde.</p><div class="raekke"><button class="knap" data-a="fane">Lyt til en fane</button>${stand.stt ? '<button class="knap let" data-a="mik">Brug mikrofonen</button>' : '<button class="knap let" data-a="chrome">Lyt med Chromes genkendelse</button>'}<button class="knap let" data-a="stop" hidden>Stop</button></div>
    ${stand.stt ? '' : '<p class="svag">ELEVENLABS_API_KEY mangler, så en delt fane giver kun underteksterne. Chromes gratis genkendelse bruger mikrofonen og er mindre sikker.</p>'}<div class="maaler"><i id="top"></i></div><p id="til"></p><div class="tekst" id="tekst"></div>
    <h3>Undertekster</h3><label class="kryds"><input type="checkbox" id="laesTil"${laesTil ? ' checked' : ''}><span>Læs underteksterne i den delte fane</span></label><label>Hold ordene tilbage i sekunder<input type="number" id="forsink" min="0" max="30" step="0.5" value="${forsink}"></label><p class="svag">Brug kun ventetiden, hvis teksten kommer før talen.</p><p id="laesStatus"></p><div class="tekst" id="laest"></div></section>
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
  $('#til').textContent = { lytter: stille > 40 ? 'Ingen lyd i ti sekunder. Er fanen på lydløs?' : 'Lytter.', igen: 'Forbinder igen. Lyden gemmes imens.', stoppet: 'Stoppet.', tekst: 'Lyden bruges ikke. Kun underteksterne læses.' }[tilstand] ?? '';
  $('#tekst').innerHTML = `${esc(tekst.slice(-700))} <span>${esc(del.slice(spring))}</span>`; $('#tekst').scrollTop = 1e6;
  $('#laesStatus').textContent = laestStatus; $('#laest').innerHTML = `${esc(laest.join(' ').slice(-600))} <span>${esc(laestNu)}</span>`; $('#laest').scrollTop = 1e6;
  const vist = laast() ? stand.live.map(x => x.id) : prove;
  $('#sagt').innerHTML = vist.length ? vist.map(id => knap(id, true)).join('') : '<p>Ingen ord endnu.</p>';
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

/* Underteksterne bruger samme kø som lyden. Holdt venter, til kongen har sagt ordet. */
function slip() {
  const t = Date.now() - forsink * 1000, ude = holdt.filter(x => x.set <= t); if (!ude.length) return; holdt = holdt.filter(x => x.set > t);
  fundet(ude.filter(x => !laast() || x.set + forsink * 1000 >= luftFra).map(x => x.id)); tegn();
}
function stopLaeser(m = '') { laeser?.(); laeser = null; holdt = []; laestNu = ''; laestStatus = m; }
function startLaeser() {
  if (!spor || laeser || !laesTil) return; laestStatus = 'Gør læseren klar.'; laestNr = 0;
  laeser = laesUndertekst(spor, {
    onKlar: () => { laestStatus = 'Læser. Venter på den første undertekst.'; tegn(); }, onTik: slip,
    onTekst: (t, n) => { if (laestNu && n !== laestNr) laest = [...laest, laestNu].slice(-60); if (n !== laestNr) laestNu = ''; laestNr = n; if (t) { laestNu = t; laestStatus = 'Læser underteksterne.'; } tegn(); },
    onOrd: (ids, set) => { holdt.push(...ids.map(id => ({ id, set }))); slip(); },
    onFejl: m => { console.warn('undertekster', m); laeser = null; stopLaeser(`Underteksterne læses ikke længere (${m}). Lyden er ikke berørt. Slå fluebenet fra og til for at prøve igen.`); tegn(); },
  });
}
const start = async kilde => {
  fejl(''); let strom = null, lyd = null; const slut = () => { if (!stop) return; stop = null; lyd?.(); strom?.getTracks().forEach(t => t.stop()); spor = null; stopLaeser(); tilstand = 'stoppet'; tegn(); };
  const cb = { onDel, onFast, onTilstand: (t, m) => { if (t === 'stoppet') slut(); tilstand = t; if (m) fejl(m); else if (t === 'lytter') fejl(''); tegn(); }, onTop: v => { top = v; stille = v < .01 ? stille + 1 : 0; $('#top').style.width = Math.min(100, v * 140) + '%'; } }, nyUrl = async () => (await post('lyd')).url;
  try {
    if (kilde === 'fane') {
      strom = await delFane(); spor = strom.getVideoTracks()[0]; spor.onended = slut; stop = slut; const medLyd = strom.getAudioTracks().length > 0; startLaeser(); tilstand = 'tekst'; tegn();
      if (!medLyd) { if (!laesTil) slut(); throw new Error('Der kom ingen lyd med. Vælg en fane i Chrome, og slå »Del også lyd fra fanen« til.'); }
      if (stand.stt) { lyd = await lyt({ strom, nyUrl, ...cb }); if (!stop) lyd(); }
    } else { lyd = kilde === 'chrome' ? await lytChrome(cb) : await lyt({ nyUrl, ...cb }); stop = slut; }
  } catch (e) { fejl(e.name === 'NotAllowedError' ? 'Du sagde nej til at dele.' : e.message); } tegn();
};
const klik = {
  fane: () => start('fane'), mik: () => start('mik'), chrome: () => start('chrome'), stop() { stop?.(); tegn(); },
  luft() { paaLuften = !paaLuften; if (paaLuften) { luftFra = Date.now(); tekst = ''; spring = del.length; foerDel = new Set(); sess.set('tekst', ''); } sess.set('luft', paaLuften); tegn(); },
  sammenlign() {
    facitTekst = $('#facit').value; const h = sagt(), f = facitTekst.trim() ? find(facitTekst) : stand.live.map(x => ({ id: x.id })); facit = new Map(f.map(x => [x.id, x.ctx]));
    const nye = f.filter(x => !h.has(x.id)), vaek = [...h].filter(id => !facit.has(id));
    $('#diff').innerHTML = `<p><b>${nr(facit.size)} ord tæller.</b> ${facitTekst.trim() ? 'Kig dem igennem, og fjern krydset, hvis et er talt forkert.' : 'Det er ordene fra lytningen.'}</p>${vaek.length ? `<p>Hørt, men ikke skrevet: ${esc(vaek.map(id => BY_ID.get(id).name).join(', '))}.</p>` : ''}${nye.length ? `<p>Skrevet, men ikke hørt: ${esc(nye.map(x => BY_ID.get(x.id).name).join(', '))}.</p>` : ''}<div>${f.map(x => `<label class="kryds"><input type="checkbox" value="${x.id}" checked><span><b>${esc(BY_ID.get(x.id).name)}</b>${x.ctx ? `<small>… ${esc(x.ctx)} …</small>` : ''}</span></label>`).join('')}</div><button class="knap" data-a="afgoer">Afgør for alle borde</button>`;
  },
  async afgoer() { const hits = [...document.querySelectorAll('#diff .kryds input:checked')].map(x => x.value); if (!confirm(`Afgør med ${hits.length} ord? Bordene kan køre finalen med det samme.`)) return; try { stand = { ...stand, ...await post('afgoer', { hits }) }; paaLuften = false; sess.set('luft', false); $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b> Bordene kan køre finalen.</p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } },
  async aabn() { if (!confirm('Træk resultatet tilbage for alle?')) return; try { stand = { ...stand, ...await post('aabn') }; $('#diff').innerHTML = '<p>Resultatet er trukket tilbage.</p>'; tegn(); } catch (e) { fejl(e.message); scrollTo(0, 0); } },
};
document.body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a, id = e.target.closest('.ord')?.dataset.id; if (a) return klik[a]?.(); if (!id) return;
  if (!laast()) return fejl('Ord kan først sendes ud kl. 18.00.');
  if (sagt().has(id)) { koe.remove.add(id); koe.add.delete(id); afvist.add(id); } else { koe.add.add(id); koe.remove.delete(id); afvist.delete(id); } sess.set('afvist', [...afvist]); send();
});
main.addEventListener('change', e => {
  if (e.target.id === 'laesTil') { store.set('undertekst', laesTil = e.target.checked); if (laesTil) startLaeser(); else stopLaeser(); tegn(); }
  if (e.target.id === 'forsink') { forsink = Math.min(30, Math.max(0, +e.target.value || 0)); e.target.value = forsink; store.set('tekstforsink', forsink); }
});
main.addEventListener('input', e => { if (e.target.id === 'q') { term = e.target.value; liste(); } });
addEventListener('beforeunload', e => { if (stop) e.preventDefault(); });
let var_ = null; setInterval(() => { if (!stand || !$('#luft')) return; if (var_ !== laast()) { var_ = laast(); prove = []; } tegn(); if (stand.final && !$('#diff').innerHTML) $('#diff').innerHTML = '<p><b>Spillet er afgjort.</b></p><button class="knap let" data-a="aabn">Træk resultatet tilbage</button>'; }, 1000);
if (pin) hent().then(ramme).catch(e => login(e.message)); else login();
