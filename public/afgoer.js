import { BY_ID } from './markets.js';
import { $, esc, od, store, api } from './common.js';
let picked = new Set(), rows = [];
$('#main').innerHTML = `<form id="f"><label class="field">Din kode<input name="pin" type="password" autocomplete="off" required value="${esc(store.get('pin') ?? '')}"></label>
<label class="field">Den skrevne tale fra kongehuset.dk<textarea name="text"></textarea></label><p class="svag">Indsæt kun selve talen, fra første sætning til og med »Gud bevare Danmark«. Overskrift, dato og billedtekster skal ikke med, for ellers tæller de som ord. Er teksten ikke ude, så lad feltet stå tomt og sæt kryds ved ordene i hånden.</p><button class="knap">Tæl ordene</button></form><p class="fejl" role="alert"></p><section id="ud"></section>`;
const f = $('#f'), err = e => { $('.fejl').textContent = e.message ?? e; };
f.onsubmit = async e => {
  e.preventDefault(); err('');
  try { const r = await api('preview', { pin: f.pin.value, text: f.text.value }); store.set('pin', f.pin.value); rows = r.markets; const empty = !f.text.value.trim(); picked = new Set(empty ? [] : rows.filter(x => x.hit).map(x => x.id)); draw(empty); } catch (x) { err(x); }
};
function draw(empty) {
  const line = r => { const m = BY_ID.get(r.id); return `<label data-n="${esc((m.name + ' ' + m.forms.join(' ')).toLowerCase())}" style="display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line)"><input type="checkbox" value="${m.id}" ${picked.has(m.id) ? 'checked' : ''} style="flex:none;width:26px;min-height:26px;margin:0"><span><b>${esc(m.name)}</b> (${od(m.odds)})${r.n && !m.side ? `, ${r.n} gange` : ''}${r.ctx && !m.side ? `<small class="svag" style="display:block">… ${esc(r.ctx)} …</small>` : ''}</span></label>`; };
  $('#ud').innerHTML = `<h2 style="font-size:34px;margin-top:30px"><span id="n"></span> spil gav gevinst</h2>${empty ? '<p>Husk også »Hvor mange gange« nederst, hvor netop én side af hvert spil skal have kryds.</p>' : '<p>Kig listen igennem, og fjern et kryds, hvis et ord er talt forkert.</p>'}<input id="q" type="search" placeholder="Søg" aria-label="Søg">
    <div>${rows.filter(r => r.hit && !empty).map(line).join('')}</div><h2 style="font-size:28px;margin-top:24px">${empty ? 'Alle ord' : 'Ikke sagt'}</h2><div>${rows.filter(r => !r.hit || empty).map(line).join('')}</div><button class="knap" id="gem" style="margin-top:20px">Afgør spillet for alle</button><button class="knap let" id="fortryd">Træk et offentliggjort resultat tilbage</button>`;
  const n = () => { $('#n').textContent = picked.size; }; n();
  $('#q').oninput = e => document.querySelectorAll('[data-n]').forEach(l => { l.style.display = l.dataset.n.includes(e.target.value.toLowerCase()) ? 'flex' : 'none'; });
  $('#ud').onchange = e => { if (e.target.type === 'checkbox') { picked[e.target.checked ? 'add' : 'delete'](e.target.value); n(); } };
  const send = (path, body, ok) => async () => { err(''); try { await api(path, { pin: f.pin.value, ...body() }); err(ok); scrollTo(0, $('.fejl').offsetTop - 80); } catch (x) { err(x); scrollTo(0, $('.fejl').offsetTop - 80); } };
  $('#gem').onclick = () => { if (confirm(`Afgør spillet med ${picked.size} spil med gevinst? Alle ser resultatet med det samme.`)) send('settle', () => ({ hits: [...picked] }), 'Spillet er afgjort. Åbn bordets tv-side for afsløringen.')(); };
  $('#fortryd').onclick = () => { if (confirm('Træk resultatet tilbage for alle?')) send('undo', () => ({}), 'Resultatet er trukket tilbage.')(); };
}
