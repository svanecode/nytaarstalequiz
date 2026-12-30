import { $, esc, api, store, talt } from './common.js';
import { skift } from './sprog.js';
// Kontakt uden mail. Afsenderen får en kode og henter selv svaret. Ejeren svarer på /kontakt#svar med studiekoden.
const el = $('#indhold'), dato = d => new Date(d).toLocaleString('da-DK', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Copenhagen' });
const send = (form, fn) => { form.onsubmit = async e => { e.preventDefault(); const k = $('button.knap', form), f = $('.fejl', form); f.textContent = ''; k.disabled = true; try { await fn(new FormData(form)); } catch (x) { f.textContent = x.message; } finally { k.disabled = false; } }; };
$('.maerke').insertAdjacentHTML('beforeend', skift);
const fejl = '<p class="fejl" role="alert"></p>';

function forside() {
  el.innerHTML = `<h1>Skriv til mig</h1><p>Jeg hedder Andreas Svane. Jeg har lavet spillet og er ansvarlig for dine data. Skriv, hvis noget driller. Skriv også, hvis du vil se eller have rettet det, jeg har gemt om dig, eller hvis du ikke vil have, at jeg bruger det.</p>
    <form id="ny"><label>Din besked<textarea name="besked" rows="6" minlength="5" maxlength="2000" required></textarea></label><p class="svag">Skriv ikke CPR-nummer, helbredsoplysninger eller andet følsomt. Gælder det dine data, så skriv dit kaldenavn og jeres bordkode.</p><label class="skjult" aria-hidden="true">Websted<input name="web" tabindex="-1" autocomplete="off"></label>${fejl}<button class="knap">Send besked</button></form>
    <h2>Hent dit svar</h2><p>Jeg har ikke din mail, så du skal selv hente svaret her med din kode.</p>
    <form id="sag"><label>Din kode<input name="kode" class="kodefelt" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24" required value="${esc(store.get('kontaktkode') ?? '')}"></label>${fejl}<button class="knap let">Se svaret</button></form><div id="svar" role="status"></div>
    <p class="svag">Jeg svarer, så hurtigt jeg kan, og senest inden for en måned. Beskeder og svar slettes 1. marts 2027.</p>`;
  send($('#ny'), async f => { const { kode } = await api('kontakt', { besked: f.get('besked'), web: f.get('web') }); store.set('kontaktkode', kode); sendt(kode); });
  send($('#sag'), async f => { const s = await api('sag', { kode: f.get('kode') }); $('#svar').innerHTML = `<h3>Du skrev ${dato(s.created)}</h3><p class="brev">${esc(s.besked)}</p>${s.svar ? `<h3>Svar ${dato(s.svaret)}</h3><p class="brev">${esc(s.svar)}</p>` : '<p><b>Der er ikke noget svar endnu.</b></p>'}`; });
}
function sendt(kode) {
  el.innerHTML = `<h1 tabindex="-1">Beskeden er sendt</h1><p>Gem koden. Du skal bruge den for at læse svaret her på siden.</p><p class="kontaktkode">${esc(kode)}</p><p>Denne telefon husker den også.</p><button class="knap" id="kopi">Kopiér koden</button><p><a class="link" href="/">Til spillet</a></p>`;
  $('h1').focus(); $('#kopi').onclick = async e => { const k = e.currentTarget; try { await navigator.clipboard.writeText(kode); k.textContent = 'Kopieret'; } catch { k.textContent = 'Skriv koden ned'; } };
}

function login() {
  el.innerHTML = `<h1>Beskeder</h1><form id="ind"><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label>${fejl}<button class="knap">Se beskeder</button></form>`;
  send($('#ind'), async f => liste(f.get('pin')));
}
async function liste(pin) {
  const { beskeder } = await api('indbakke', { pin });
  el.innerHTML = `<h1>Beskeder</h1>${beskeder.length ? beskeder.map(b => `<form data-id="${b.id}"><h2>${b.svar ? 'Besvaret' : 'Ny'}, ${dato(b.created)}</h2><p class="brev">${esc(b.besked)}</p><label>Dit svar<textarea name="svar" rows="4" maxlength="2000" required>${esc(b.svar ?? '')}</textarea></label>${fejl}<button class="knap">${b.svar ? 'Ret svaret' : 'Send svar'}</button><button type="button" class="link">Slet beskeden</button></form>`).join('') : '<p>Der er ingen beskeder.</p>'}`;
  for (const f of el.querySelectorAll('form')) {
    const id = Number(f.dataset.id), slet = $('.link', f); send(f, async d => { await api('svar', { pin, id, svar: d.get('svar') }); await liste(pin); });
    slet.onclick = async () => { if (slet.dataset.sikker) { try { await api('svar', { pin, id, slet: true }); await liste(pin); } catch (x) { $('.fejl', f).textContent = x.message; } } else { slet.dataset.sikker = 1; slet.textContent = 'Tryk igen for at slette helt'; } };
  }
}
const vis = () => (location.hash === '#svar' ? login : forside)();
addEventListener('hashchange', vis); vis(); if (location.hash !== '#svar') talt('kontakt');
