import { ORD, TYPER, BY_ID, UDVALGT } from './ord.js';
import { $, esc, api, stil, nu, countdown, stilling, taber, tale } from './common.js';
import { himmel } from './himmel.js';
const main = $('#main'), styr = $('#styr'), skyd = himmel($('#himmel')), query = new URLSearchParams(location.search), code = query.get('b')?.toUpperCase(), demo = query.has('demo'), hurtig = demo && query.has('hurtig');
let bord, status, qr = '', trin = -1, raekke = [], fusere = [], timer, uret, koerer = false, set = null, html = '';
const hvem = id => bord.players.filter(p => p.picks?.includes(id));
const navne = (l, n = 6) => esc(l.slice(0, n).map(p => p.name).join(', ')) + (l.length > n ? ` og ${l.length - n} til` : '');
const ikon = t => `<i class="ik ${t}" aria-hidden="true"></i>`;
const tegn = (h, knapper = '') => { if (h !== html) { html = h; main.innerHTML = h; } if (styr.innerHTML !== knapper) styr.innerHTML = knapper; };
const rang = (h, op = []) => `<ol class="rang">${stilling(bord.players, h).slice(0, 10).map(p => `<li class="${op.includes(p.id) ? 'mig' : ''}"><span>${esc(p.name)}</span><b>${p.point}</b></li>`).join('')}</ol>`;

let ctx; // Braget laves i browseren, så der er ingen lydfiler.
function brag(type) {
  if (!ctx) return; const s = { stjerne: [.25, 2600, .12], raket: [.7, 900, .4], kanon: [1.6, 320, .9] }[type], n = ctx.sampleRate * s[0], b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const k = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); k.buffer = b; f.type = 'lowpass'; f.frequency.value = s[1]; g.gain.value = s[2]; k.connect(f).connect(g).connect(ctx.destination); k.start(ctx.currentTime + .6);
}
const salve = type => { const n = { stjerne: 1, raket: 3, kanon: 7 }[type]; for (let i = 0; i < n; i++) setTimeout(skyd, i * 170, type); brag(type); };

function lobby() {
  tegn(`<div class="midte to"><div class="qr">${qr}</div><div><p class="over">${esc(bord.name)}</p><h1>Hvad siger kongen?</h1><p>Scan, eller åbn <b>${esc(location.host)}</b>, og tryk »Jeg har en kode«</p><p class="kode">${esc(bord.code)}</p><p>Kongen går på om <b id="ur"></b></p></div></div><ul class="pladser">${bord.players.map(p => `<li class="${p.n === 10 ? 'klar' : ''}">${esc(p.name)}</li>`).join('')}</ul>`);
  ur();
}
function live() {
  const syn = status.live.filter(x => x.at + bord.delay * 1000 <= nu() && BY_ID.has(x.id)), sidst = syn.filter(x => hvem(x.id).length).at(-1);
  tegn(`<div class="midte"><p class="over">Kongen taler</p><h1>${sidst ? esc(BY_ID.get(sidst.id).name) : 'Skift til tv-kanalen'}</h1><p>${sidst ? navne(hvem(sidst.id)) : 'Fyrværkeriet er på telefonerne. Kom tilbage hertil, når talen er slut.'}</p></div>`);
  for (const x of syn) if (set && !set.has(x.id) && hvem(x.id).length) salve(BY_ID.get(x.id).type); set = new Set(syn.map(x => x.id));
}
function forbered() { // Stjernekastere først, kanonslag til sidst. Inden for hver slags i den rækkefølge, kongen sagde dem.
  const o = Object.keys(TYPER), slags = id => o.indexOf(BY_ID.get(id).type), alle = [...new Set(bord.players.flatMap(p => p.picks ?? []))], h = status.final.hits;
  raekke = h.filter(id => alle.includes(id)).sort((a, b) => slags(a) - slags(b));
  fusere = alle.filter(id => !h.includes(id)).sort((a, b) => slags(b) - slags(a) || hvem(b).length - hvem(a).length).slice(0, 8);
}
function vis() {
  const n = raekke.length, slut = n + (fusere.length ? 1 : 0), knap = `<button data-a="pause">${koerer ? 'Pause' : 'Fortsæt'}</button><button data-a="slut">Til vinderen</button>`;
  if (trin < 0) return tegn(`<div class="midte"><p class="over">${esc(bord.name)}</p><h1>Kongen har talt</h1><p>${n === 1 ? 'Ét stykke' : `${n} slags`} fyrværkeri gik af. Skru op for lyden.</p><button class="knap" data-a="go">Tænd lunten</button></div>`);
  if (trin < n) {
    const id = raekke[trin], m = BY_ID.get(id), ramt = hvem(id), foer = raekke.slice(0, trin);
    tegn(`<div class="scene"><div><p class="over">${ikon(m.type)}${TYPER[m.type].navn}, ${TYPER[m.type].point} point</p><p class="stort ${m.name.length > 12 ? 'langt' : ''}">${esc(m.name)}</p><p>${navne(ramt)}</p>${m.type === 'kanon' ? '<p class="skaal">SKÅL!</p>' : ''}</div><aside>${rang([...foer, id], ramt.map(p => p.id))}</aside></div>`, knap);
    return;
  }
  if (trin < slut) return tegn(`<div class="scene"><div><p class="over">Fuserne</p><ul class="fusere">${fusere.map(id => `<li><b>${esc(BY_ID.get(id).name)}</b> ${navne(hvem(id), 3)}</li>`).join('')}</ul></div><aside>${rang(raekke)}</aside></div>`, knap);
  const r = stilling(bord.players, status.final.hits), top = r.filter(p => p.point === r[0]?.point), sidst = r.length > 1 && taber(r), navn = top.map(p => p.name).join(' og ');
  if (trin === slut) return tegn(`<div class="midte"><p class="over">Nytårets bedste kasse</p><p class="stort ${navn.length > 12 ? 'langt' : ''}">${esc(navn)}</p><p>${r[0]?.point ?? 0} point</p>${sidst ? '<button class="knap" data-a="tale">Og hvem holder talen?</button>' : '<button class="knap let" data-a="om">Vis igen</button>'}</div>`);
  tegn(`<div class="midte"><p class="over">Flest fusere</p><h1>${esc(sidst.name)} rejser sig og læser op</h1><p class="tale">${esc(tale(sidst))}</p></div>`, '<button data-a="om">Vis igen</button>');
}
const slutTrin = () => raekke.length + (fusere.length ? 1 : 0);
function naeste() {
  clearTimeout(timer); trin++;
  const t = raekke[trin] && BY_ID.get(raekke[trin]).type; vis();
  if (t) salve(t);
  if (trin >= slutTrin()) { koerer = false; vis(); if (trin === slutTrin()) { salve('kanon'); setTimeout(salve, 900, 'kanon'); if (!demo) api('vist', { code }).catch(() => setTimeout(() => api('vist', { code }).catch(() => {}), 3000)); } return; }
  if (koerer) timer = setTimeout(naeste, hurtig ? 60 : { stjerne: 2400, raket: 3400, kanon: 6000 }[t] ?? 7000);
}
const klik = {
  go() { ctx ??= new (window.AudioContext ?? window.webkitAudioContext)(); ctx.resume(); koerer = true; naeste(); },
  pause() { koerer = !koerer; clearTimeout(timer); if (koerer) naeste(); else vis(); }, slut() { trin = slutTrin() - 1; naeste(); }, tale() { trin = slutTrin() + 1; vis(); }, om() { trin = -1; vis(); },
};
document.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) klik[a](); });
addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'ArrowRight') && status?.final && e.target.tagName !== 'BUTTON') { e.preventDefault(); ($('[data-a=go]') ?? $('[data-a=pause]') ?? $('[data-a=tale]'))?.click(); } });
function oeve() { // Øvefinale: tilfældige kasser mod ordene fra talen i 2025, plus ét kanonslag for skålens skyld.
  let s = 11; const r = n => (s = s * 16807 % 2147483647) % n;
  const players = ['Andreas', 'Johanne', 'Onkel Kaj', 'Svigermor', 'Naboen', 'Mormor'].map((name, i) => ({ id: i + 1, name, picks: Object.entries(TYPER).flatMap(([t, x]) => { const l = [...UDVALGT[t]]; return Array.from({ length: x.antal }, () => l.splice(r(l.length), 1)[0]); }) }));
  bord = { code: 'OEVER', name: 'Øvefinale med talen fra 2025', delay: 0, players }; const k = players[2].picks.find(id => BY_ID.get(id).type === 'kanon');
  status = { live: [], final: { hits: [...ORD.filter(m => m.said.includes('2025')).map(m => m.id), k], at: 1, hist: [] } };
}
let kendt = null;
async function runde() {
  try {
    const [s, b] = await Promise.all([api('status'), api('bord?b=' + code)]); stil(s.now); status = s; bord = b;
    if (s.final) { if (b.aaben && kendt !== s.final.at) { kendt = s.final.at; clearTimeout(timer); koerer = false; trin = -1; forbered(); vis(); } }
    else { kendt = null; clearTimeout(timer); koerer = false; if (nu() >= s.lock && b.aaben) live(); else { if (!qr) qr = (await api('qr?b=' + code)).svg; lobby(); } }
  } catch (e) { if (!bord) tegn(`<div class="midte"><h1>Kongens fyrværkeri</h1><p>${esc(e.message)}</p><p>Åbn tv-siden fra din telefon, når du sidder ved et bord.</p></div>`); }
  uret = setTimeout(runde, status && nu() >= status.lock && !status.final ? 3000 : 7000);
}
const ur = () => { if ($('#ur')) $('#ur').textContent = countdown(status.lock - nu()); }; setInterval(ur, 500);
if (demo) { oeve(); forbered(); vis(); } else if (code) runde(); else tegn('<div class="midte"><h1>Kongens fyrværkeri</h1><p>Åbn tv-siden fra din telefon, når du sidder ved et bord.</p></div>');
