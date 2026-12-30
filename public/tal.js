import { $, esc, nr, api } from './common.js';
import { BY_ID } from './ord.js';
// Ejerens overblik. Åbnes med studiekoden og henter nye tal hvert minut. Alt er samlede tal.
const el = $('#indhold'), kl = (t, o) => new Date(t).toLocaleString('da-DK', { timeZone: 'Europe/Copenhagen', ...o }), T = 3600000;
const time = t => `${kl(t, { weekday: 'long' })} kl. ${kl(t, { hour: '2-digit' }).replace(/\D/g, '')}`;
const SIDER = { forside: 'Forsiden, nye', invitation: 'Invitation fra en ven', spiller: 'Gæster, der kommer igen', skaerm: 'Fælles skærm', kontakt: 'Kontaktsiden' };
const landenavn = new Intl.DisplayNames('da', { type: 'region' }), land = k => { try { return landenavn.of(k); } catch { return k; } };

const liste = (r, navn = x => x) => { const m = Math.max(1, ...r.map(x => x[1])); return r.length ? `<ul class="barer">${r.map(([k, n]) => `<li><span>${esc(navn(k))}</span><b>${nr(n)}</b><i style="width:${n / m * 100}%"></i></li>`).join('')}</ul>` : '<p class="svag">Ingen tal endnu.</p>'; };
const kort = (titel, indhold, note = '') => `<section><h2>${titel}</h2>${indhold}${note && `<p class="svag">${note}</p>`}</section>`;
const soejler = (id, navn, timer, r) => { // Én søjle pr. time de seneste to døgn, også de tomme.
  const d = new Map(r), m = Math.max(1, ...timer.map(t => d.get(t) ?? 0)), sum = timer.reduce((a, t) => a + (d.get(t) ?? 0), 0);
  return `<section class="graf" id="${id}"><h2>${navn}</h2><output class="svag" data-hvile="${nr(sum)} de seneste 48 timer. Flest på en time: ${nr(sum && m)}."></output><div class="soejler" aria-hidden="true">${timer.map(t => `<i data-t="${time(t)}: ${nr(d.get(t) ?? 0)}"><b style="height:${(d.get(t) ?? 0) / m * 100}%"></b></i>`).join('')}</div><p class="akse"><span>${time(timer[0])}</span><span>nu</span></p><details><summary>Vis som tabel</summary><table><tbody>${timer.filter(t => d.get(t)).reverse().map(t => `<tr><th scope="row">${time(t)}</th><td>${nr(d.get(t))}</td></tr>`).join('') || '<tr><td>Ingen tal endnu.</td></tr>'}</tbody></table></details></section>`;
};

function vis(d) {
  const nuTime = Math.floor(d.now / T) * T, timer = Array.from({ length: 48 }, (_, i) => nuTime - (47 - i) * T), g = d.gaester, aabne = [...el.querySelectorAll('.graf:has(details[open])')].map(x => x.id);
  el.innerHTML = `<h1>Tal</h1><p class="svag">Hentet kl. ${kl(d.now, { hour: '2-digit', minute: '2-digit' })}. Siden henter nye tal hvert minut.</p>
    <div class="fliser">${[['Sider åbnet', d.aabnet], ['Gæster', g.alle], ['Har valgt ord', g.valgt], ['Har valgt alle ti', g.ti], ['Borde', d.borde.n], ['Spiller alene', g.alene]].map(([k, n]) => `<p><b>${nr(n)}</b>${k}</p>`).join('')}</div>
    ${soejler('g-aabnet', 'Sider åbnet pr. time', timer, d.timer)}${soejler('g-gaester', 'Nye gæster pr. time', timer, d.nye)}
    <div class="felter">
    ${kort('Hvor kommer de fra?', liste(d.fra), 'Mange apps, også Reddits, fortæller ikke, hvor folk kommer fra. De tæller som ukendt.')}
    ${kort('Hvad åbner de?', liste(d.side, k => SIDER[k] ?? k))}
    ${kort('Landsdele', liste(d.region), 'Skønnet ud fra netforbindelsen. Mobiler vises ofte et andet sted, end de er.')}
    ${kort('Byer', liste(d.by), 'Byer med færre end fem åbninger er lagt sammen.')}
    ${kort('Lande', liste(d.land, k => k.length === 2 ? land(k) : k))}
    ${kort('Enheder', liste(d.enhed))}
    ${kort('Gæster pr. bord', liste(d.borde.str, k => k === 1 ? '1 gæst' : `${k} gæster`), `${nr(d.borde.skaerm)} borde har en fælles skærm.`)}
    ${kort('Mest valgte ord', d.ord ? liste(d.ord.filter(([k]) => BY_ID.has(k)), k => `${BY_ID.get(k).name}, ${BY_ID.get(k).point} point`) : '<p class="svag">Vises, når 20 gæster har valgt ord. Før det kunne du gætte, hvem der har valgt hvad.</p>')}
    </div>
    ${kort('Sådan læser du tallene', `<p>»Sider åbnet« er åbninger og ikke personer. Åbner den samme telefon siden tre gange, tæller det tre. Dine egne besøg tæller med. ${d.fra0 ? `Åbninger er talt siden ${time(d.fra0)}.` : 'Åbninger er ikke talt endnu.'}</p><p>Vi kender ikke alder og køn, for det spørger vi ikke om. Fra kl. 17.58 til 18.20 på selve aftenen tæller vi ikke åbninger, så spillet får al kraften.</p>`)}`;
  for (const f of el.querySelectorAll('.graf')) {
    const o = $('output', f), s = $('.soejler', f); if (aabne.includes(f.id)) $('details', f).open = true; o.textContent = o.dataset.hvile;
    s.onpointermove = s.onpointerdown = e => { const t = e.target.closest('i'); if (t) o.textContent = t.dataset.t; }; s.onpointerleave = () => { o.textContent = o.dataset.hvile; };
  }
}

el.innerHTML = '<h1>Tal</h1><form><label>Studiekode<input name="pin" type="password" autocomplete="off" required></label><p class="fejl" role="alert"></p><button class="knap">Se tallene</button></form>';
$('form').onsubmit = async e => {
  e.preventDefault(); const pin = new FormData(e.target).get('pin'), k = $('.knap'); k.disabled = true;
  try { vis(await api('tal', { pin })); setInterval(() => document.hidden || api('tal', { pin }).then(vis, () => {}), 60000); } catch (x) { $('.fejl').textContent = x.message; k.disabled = false; }
};
