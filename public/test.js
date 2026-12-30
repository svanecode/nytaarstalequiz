// Prøv genkendelsen mod en gammel nytårstale. Siden kan hverken sende ord ud eller afgøre noget. Den bruger samme lytning, samme start og stop og samme ordliste som studiet.
import { BY_ID } from './ord.js';
import { find } from './match.js';
import { $, esc, nr, api } from './common.js';
import { lyt, lytChrome, delFane } from './lytter.js';
import { sendetid } from './sendetid.js';
const main = $('#main'), AAR = [2023, 2022, 2021, 2020, 2019, 2018, 2025, 2024], hvem = a => a < 2024 ? 'Dronning Margrethe' : 'Kong Frederik', navn = id => BY_ID.get(id).name;
const gem = { get: () => { try { return JSON.parse(sessionStorage.getItem('pin')) ?? ''; } catch { return ''; } }, set: v => { try { sessionStorage.setItem('pin', JSON.stringify(v)); } catch { /* fuld */ } } }; // Samme kode som studiet.
let pin = gem.get(), facit = null, maskiner = [], fase = 'vaelg', ur = 0;
const post = (path, body = {}) => api(path, { pin, ...body }), fejl = m => { $('#fejl').textContent = m ?? ''; };
function login(m = '') {
  main.innerHTML = `<div class="ind"><h1>Test</h1><p>Se, hvor godt genkendelsen hører en gammel nytårstale.</p><form id="f"><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label><p class="fejl" id="fejl" role="alert">${esc(m)}</p><button class="knap">Åbn testen</button></form></div>`;
  $('#f').onsubmit = async e => { e.preventDefault(); pin = e.target.pin.value; try { await post('studie'); gem.set(pin); ramme(); } catch (x) { fejl(x.message); } };
}
function ramme() {
  const chrome = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  main.innerHTML = `<div class="styr"><h1 id="fase"></h1><p id="naeste"></p><div class="knapper"><button class="knap" data-a="start">Lyt til en fane</button><button class="knap" data-a="nu">Talen begynder nu</button><button class="knap" data-a="slut">Talen er slut</button><button class="knap let" data-a="igen">Prøv en tale til</button></div><p class="fejl" id="fejl" role="alert"></p></div>
  <div class="felt"><section id="valg"><h2>Vælg en tale</h2><label>Tale<select id="aar">${AAR.map(a => `<option value="${a}">${a}, ${hvem(a)}</option>`).join('')}</select></label><p><a id="yt" target="_blank" rel="noopener">Find den på YouTube</a></p>
    <label>Hør med<select id="med">${chrome ? '<option value="begge">Begge på samme lyd</option>' : ''}<option value="eleven">Kun ElevenLabs, som i studiet</option>${chrome ? '<option value="chrome">Kun Chrome, gratis</option>' : ''}</select></label><p class="svag">ElevenLabs har en kvote. Lyden tæller, så længe der lyttes, også pauser. Gem nok til nytårsaften.</p></section>
  <div id="resultat"></div></div>`;
  $('#aar').onchange = link; link(); tegn();
}
const link = () => { $('#yt').href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${hvem(+$('#aar').value)} nytårstale ${$('#aar').value}`); };
const hoert = m => new Set(find(`${m.tid.talt()} ${m.tid.taler()}`).map(x => x.id));
function tegn() {
  if (!$('#fase')) return; document.body.dataset.fase = { vaelg: 'klar', venter: 'venter', paa: 'paa', slut: 'slut' }[fase];
  $('#fase').textContent = { vaelg: 'Test en gammel tale', venter: 'Venter på talen', paa: 'Talen er i gang', slut: 'Resultatet' }[fase];
  $('#naeste').textContent = { vaelg: 'Åbn videoen i sit eget Chrome-vindue. Tryk her, vælg fanen, og slå lyd fra fanen til.', venter: 'Start videoen, og tryk, når talen begynder.', paa: 'Testen stopper selv ved »Gud bevare Danmark«, tidligst efter tre minutter.', slut: 'Lytningen er stoppet. Intet er sendt ud.' }[fase];
  for (const [a, f] of [['start', 'vaelg'], ['nu', 'venter'], ['slut', 'paa'], ['igen', 'slut']]) $(`[data-a=${a}]`).hidden = fase !== f; $('#valg').hidden = fase !== 'vaelg';
  const alle = facit && new Set(facit.map(x => x.id));
  $('#resultat').innerHTML = fase === 'vaelg' ? '' : maskiner.map(m => {
    const h = hoert(m), ramt = [...h].filter(id => alle.has(id)).length, forkert = [...h].filter(id => !alle.has(id)), mangler = facit.filter(x => !h.has(x.id));
    return `<section><h2>${m.navn}</h2><p class="stor"><b>${ramt} af ${alle.size}</b> ord hørt${forkert.length ? `, ${forkert.length} forkert` : ''}</p>${fase === 'slut' ? `${forkert.length ? `<p><b>Hørt, men ikke skrevet:</b> ${esc(forkert.map(navn).join(', '))}</p>` : '<p>Ingen ord hørt forkert.</p>'}${mangler.length ? `<p><b>Skrevet, men ikke hørt:</b></p><ul>${mangler.map(x => `<li><b>${esc(navn(x.id))}</b> <span class="svag">… ${esc(x.ctx)} …</span></li>`).join('')}</ul>` : '<p>Alle ord blev hørt.</p>'}<details><summary>Hele den hørte tekst, ${nr(m.tid.talt().split(/\s+/).filter(Boolean).length)} ord</summary><p>${esc(m.tid.talt())}</p></details>` : `<p class="svag">${esc(m.tilstand)}</p><div class="tekst">${esc((m.tid.fase === 'venter' ? m.tid.linjer.slice(-3).map(x => x.s).join(' ') + ' ' + m.tid.del : m.tid.talt() + ' ' + m.tid.taler()).slice(-300))}</div>`}</section>`;
  }).join('');
}
function maskine(navn) {
  const m = { navn, tid: sendetid(), tilstand: 'Forbinder.', stop: null, lytter: false };
  m.cb = {
    onDel: t => { m.tid.udkast(t, Date.now()); tegn(); }, onFast: t => { m.tid.fast(t, Date.now()); tegn(); }, onTop() {},
    onTilstand: (t, h) => { if (t !== 'stoppet') m.tid.afbrudt(Date.now()); m.lytter = t === 'lytter'; m.tilstand = { lytter: 'Lytter.', igen: `Forbinder igen. ${h ?? ''}`, stoppet: `Stoppet. ${h ?? ''}` }[t]; tegn(); },
  }; return m;
}
const alt = () => { for (const m of maskiner) { m.stop?.(); m.stop = null; } };
const klik = {
  async start() {
    const b = $('[data-a=start]'); b.disabled = true; fejl(''); let strom; const aar = +$('#aar').value, med = $('#med').value;
    try {
      strom = await delFane(); const { tekst } = await post('skrevet', { aar }); if (!tekst) throw new Error('Den skrevne tale kunne ikke hentes.'); facit = find(tekst); maskiner = [];
      if (med !== 'chrome') { const m = maskine('ElevenLabs'); maskiner.push(m); m.stop = await lyt({ kilde: 'fane', strom, nyUrl: async () => (await post('lyd')).url, ...m.cb }); }
      if (med !== 'eleven') { const m = maskine('Chrome'); maskiner.push(m); m.stop = await lytChrome({ ...m.cb, strom: med === 'begge' ? new MediaStream([strom.getAudioTracks()[0].clone()]) : strom }); }
      fase = 'venter'; strom.getAudioTracks()[0].addEventListener('ended', () => fase !== 'vaelg' && klik.slut()); ur = setInterval(() => { for (const m of maskiner) m.tid.tik(Date.now(), m.lytter); if (fase === 'paa' && maskiner.some(m => m.tid.fase === 'slut')) { ur && clearInterval(ur); ur = 0; setTimeout(() => fase === 'paa' && klik.slut(), 5000); } }, 1000); // Fem sekunder, så den anden også når de sidste ord.
    } catch (e) { alt(); strom?.getTracks().forEach(t => t.stop()); fejl(e.name === 'NotAllowedError' ? 'Du sagde nej til at dele lyden.' : e.message); } b.disabled = false; tegn();
  },
  nu() { for (const m of maskiner) m.tid.start(Date.now()); fase = 'paa'; tegn(); },
  slut() { clearInterval(ur); ur = 0; if (fase === 'paa') for (const m of maskiner) if (m.tid.fase === 'paa') m.tid.slut(); fase = fase === 'paa' || fase === 'slut' ? 'slut' : 'vaelg'; alt(); tegn(); },
  igen() { alt(); maskiner = []; facit = null; fase = 'vaelg'; tegn(); },
};
document.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) klik[a]?.(); });
addEventListener('beforeunload', e => { if (fase === 'venter' || fase === 'paa') e.preventDefault(); });
if (pin) post('studie').then(ramme).catch(e => login(e.message)); else login();
