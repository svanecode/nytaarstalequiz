import { MARKETS, CATS, BY_ID, RULES } from './markets.js';
import { $, esc, nr, od, store, api, countdown, gain, rank, speech } from './common.js';
const main = $('#main'), invited = new URLSearchParams(location.search).get('b')?.toUpperCase() ?? '';
const moved = /^#t=([0-9a-f]{48})$/.exec(location.hash);
if (moved) { store.set('token', moved[1]); history.replaceState(null, '', location.pathname); }
let me = null, status = null, table = null, tab = 'odds', cat = '', sort = 'klynge', term = '', openId = null, fresh = null, skew = 0, dirty = false, saving = null, qr = '';
const now = () => Date.now() + skew, locked = () => !!status && (now() >= status.lock || !!status.result);
const sum = () => Object.values(me.bets).reduce((a, b) => a + b, 0);
const X = '<svg class="kryds" viewBox="0 0 110 72" preserveAspectRatio="none" aria-hidden="true"><path d="M10 9C38 24 70 44 101 64"/><path d="M99 7C74 26 40 45 9 65"/></svg>';
const fail = (e, el = $('.fejl')) => { if (el) el.textContent = e.message; };

function join(msg = '') {
  $('#nav').hidden = $('#saldo').hidden = true; document.body.className = '';
  if (locked()) { main.innerHTML = `<h1>Spillet er lukket</h1><p>${status.result ? 'Talen er holdt og kuponerne gjort op.' : 'Kongen er på. Resultatet kommer, når den skrevne tale er lagt ud.'}</p><p>Har du spillet på en anden telefon, så åbn siden dér.</p>${land()}`; return; }
  main.innerHTML = `<form id="f"><h1>Hvad siger kongen?</h1><p>${table ? `Du er inviteret til <b>${esc(table.name)}</b>. ` : ''}Du får 1.000 legedaler. Sæt dem på ord, du tror falder i nytårstalen.</p>
    <label class="field">Dit navn<input name="name" maxlength="24" autocomplete="given-name" required></label><p class="fejl" role="alert">${esc(msg)}</p><button class="knap">Få 1.000 daler</button></form>
    <h2 style="font-size:30px;margin-top:34px">Sådan spiller du</h2>${rules()}${foot()}`;
  $('#f').onsubmit = async e => {
    e.preventDefault(); const b = $('.knap'); b.disabled = true;
    try { const r = await api('join', { name: e.target.name.value, table: table ? invited : undefined }); store.set('token', r.token); me = r.me; await loadTable(); go('odds'); } catch (x) { fail(x); b.disabled = false; }
  };
}
const rules = () => `<ol class="regler"><li><span>Sæt ${RULES.chip} til ${RULES.max} daler på hvert ord. Falder ordet, får du indsats gange odds.</span></li><li><span>Højeste udbetaling vinder. Daler, du ikke sætter, er tabt, så brug dem alle.</span></li><li><span>Du kan ændre alt indtil torsdag 31. december kl. 18.00. Ingen ser dine bud før da.</span></li><li><span>Den skrevne tale fra Kongehuset afgør, og kun de former af ordet, der står på kuponen, tæller.</span></li></ol>`;
const foot = () => `<footer><p>Legedaler. Ingen rigtige penge, ingen præmier og ingen forbindelse til Kongehuset. Vi gemmer dit navn og din kupon, og navnet ses kun af dit eget bord.</p></footer>`;

function oddsList() {
  const t = term.toLowerCase().trim(), n = status?.active ?? 0;
  let list = MARKETS.filter(m => (!cat || m.cat === cat) && (!t || m.name.toLowerCase().includes(t) || m.forms.some(f => f.includes(t))));
  if (sort === 'lav') list = [...list].sort((a, b) => a.odds - b.odds); if (sort === 'hoej') list = [...list].sort((a, b) => b.odds - a.odds);
  if (sort === 'pop') list = [...list].sort((a, b) => (status.pop[b.id] ?? 0) - (status.pop[a.id] ?? 0));
  if (!list.length) return `<li><p style="padding:20px 0">Det ord har vi ikke odds på. Prøv en anden form eller en anden klynge.</p></li>`;
  let last = '';
  return list.map(m => {
    const s = me.bets[m.id], pct = n >= 5 && status.pop[m.id] ? Math.round(status.pop[m.id] / n * 100) : 0, head = sort === 'klynge' && !cat && !t && m.cat !== last ? `<li><h2>${last = m.cat}</h2></li>` : '';
    const extra = m.forms.filter(f => f !== m.name.toLowerCase());
    const info = [!m.side && extra.length && 'Tæller: ' + m.forms.join(', '), m.said?.length && 'Sagt i ' + m.said.join(' og '), pct && `${pct} % har spillet på det`].filter(Boolean).map(esc).join('. ');
    const left = RULES.purse - sum() + (s ?? 0);
    return `${head}<li class="${fresh === m.id ? 'ny' : ''}"><button class="ord" data-id="${m.id}" aria-expanded="${openId === m.id}"><span><b>${esc(m.name)}</b>${s ? `<small class="sat">${s} daler sat</small>` : ''}<small>${info}</small></span><span class="rude"><span>${od(m.odds)}</span>${s ? X : ''}</span></button>${openId === m.id && !locked() ? `<div class="indsats"><p class="svag">${s ? `${s} daler giver ${nr(gain(m.id, s))}, hvis det falder.` : `Sæt daler på »${esc(m.name)}«.`}</p>${[50, 100, 150, 200, 250].map(v => `<button data-s="${v}" aria-pressed="${s === v}" ${v > left ? 'disabled' : ''}>${v}</button>`).join('')}${s ? '<button data-s="0">Fjern</button>' : ''}</div>` : ''}</li>`;
  }).join('');
}
function odds() {
  main.innerHTML = `${locked() ? '<p><b>Spillet er lukket.</b> Se bordets kuponer under Bordet.</p>' : ''}<div class="soeg"><input id="q" type="search" placeholder="Søg i ${MARKETS.length} spil" aria-label="Søg efter ord" value="${esc(term)}"><select id="s" aria-label="Sortér"><option value="klynge">Klynger</option><option value="lav">Lave odds</option><option value="hoej">Høje odds</option><option value="pop">Populære</option></select></div>
    <div class="klynger">${['', ...CATS].map(c => `<button data-c="${esc(c)}" aria-pressed="${c === cat}">${c || 'Alle'}</button>`).join('')}</div><ul class="odds" id="l">${oddsList()}</ul>${foot()}`;
  $('#s').value = sort; $('#q').oninput = e => { term = e.target.value; $('#l').innerHTML = oddsList(); }; $('#s').onchange = e => { sort = e.target.value; $('#l').innerHTML = oddsList(); };
  $('.klynger').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; document.querySelectorAll('.klynger button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#l').innerHTML = oddsList(); };
  $('#l').onclick = e => {
    const o = e.target.closest('.ord'), s = e.target.closest('[data-s]');
    if (o) openId = openId === o.dataset.id ? null : o.dataset.id;
    if (s) { const v = +s.dataset.s, had = me.bets[openId]; if (v) me.bets[openId] = v; else delete me.bets[openId]; fresh = v && !had ? openId : null; openId = null; save(); }
    if (o || s) { const id = o?.dataset.id ?? e.target.closest('li').querySelector('.ord').dataset.id; $('#l').innerHTML = oddsList(); $(`[data-id="${id}"]`)?.focus({ preventScroll: true }); fresh = null; bar(); }
  };
}
let timer; const save = () => { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 500); bar(); };
async function flush() {
  if (!dirty || saving) return; dirty = false; const sent = { ...me.bets };
  saving = api('bets', { bets: sent });
  try { await saving; saving = null; if (dirty) flush(); else bar(); }
  catch (e) { saving = null; if (e.status === 0 || e.status >= 500) { dirty = true; bar(e.message); timer = setTimeout(flush, 4000); } else if (e.status === 401) { store.set('token', null); me = null; join(e.message); } else { try { me = await api('me'); await loadStatus(); go(tab); } catch { /* næste runde */ } bar(e.message); } }
}
addEventListener('pagehide', () => { if (dirty && me) fetch('/api/bets', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + store.get('token'), 'Content-Type': 'application/json' }, body: JSON.stringify({ bets: me.bets }) }); });
function bar(msg) {
  const el = $('#saldo'); el.hidden = !me || locked() || tab !== 'odds' && !msg; if (el.hidden) return;
  const left = RULES.purse - sum(), n = Object.keys(me.bets).length;
  el.innerHTML = `<div class="wrap"><div><b>${left ? nr(left) + ' daler tilbage' : 'Alt er sat'}</b><span role="status">${esc(msg ?? (dirty || saving ? 'Gemmer …' : n ? 'Gemt' : 'Tryk på et odds'))}</span></div><button>Kupon (${n})</button></div>`; $('button', el).onclick = () => go('kupon');
}
const slip = (bets, hits) => `<table class="liste"><tr><th>Ord</th><th class="tal">Indsats</th><th class="tal">Odds</th><th class="tal">${hits ? 'Udbetalt' : 'Giver'}</th></tr>${Object.entries(bets).filter(([id]) => BY_ID.has(id)).sort((a, b) => gain(...b) - gain(...a)).map(([id, s]) => { const won = hits?.includes(id); return `<tr><td class="${hits ? (won ? 'vandt' : 'tabt') : ''}">${esc(BY_ID.get(id).name)}</td><td class="tal">${s}</td><td class="tal">${od(BY_ID.get(id).odds)}</td><td class="tal">${hits && !won ? 0 : nr(gain(id, s))}</td></tr>`; }).join('')}</table>`;
function kupon() {
  const n = Object.keys(me.bets).length, r = status.result, left = RULES.purse - sum();
  main.innerHTML = `${r ? `<div class="facit"><span class="stor">${nr(me.score ?? 0)}</span>daler udbetalt på ${me.hits ?? 0} af ${n} ord. Nr. ${nr(me.rank ?? 0)} af ${nr(status.players)} i hele landet.</div>` : ''}<h1>Din kupon</h1>${n ? slip(me.bets, r?.hits) : `<p>Kuponen er tom.</p>${locked() ? '' : '<button class="knap" id="o">Find ord at spille på</button>'}`}
    ${!r && n ? `<p>${left && !locked() ? `Du mangler at sætte <b>${nr(left)} daler</b>. De er tabt kl. 18.00.` : `Falder alt, får du <b>${nr(Object.entries(me.bets).reduce((a, [i, s]) => a + gain(i, s), 0))} daler</b>. Det gør det ikke.`}</p>` : ''}
    <button class="link" id="flyt">Kopiér link til min kupon, så jeg kan skifte telefon</button><p class="fejl" role="status"></p><h2 style="font-size:30px;margin-top:20px">Reglerne</h2>${rules()}${foot()}`;
  if ($('#o')) $('#o').onclick = () => go('odds');
  $('#flyt').onclick = async e => { const u = `${location.origin}/#t=${store.get('token')}`; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Linket er kopieret. Del det ikke, det er din kupon.'; } catch { prompt('Kopiér linket. Del det ikke, det er din kupon.', u); } };
}
function bord() {
  if (!me.table) {
    main.innerHTML = `<h1>Spil mod dem, du kender</h1><p>Opret et bord til nytårsselskabet, og send linket rundt.</p><form id="ny"><label class="field">Bordets navn<input name="v" maxlength="30" placeholder="Fx Nytår hos os" required></label><button class="knap">Opret bord</button></form><form id="med" style="margin-top:28px"><label class="field">Eller skriv en bordkode<input name="v" maxlength="5" autocapitalize="characters" autocomplete="off" required></label><button class="knap let">Sæt mig ved bordet</button></form><p class="fejl" role="alert"></p>`;
    const go2 = k => async e => { e.preventDefault(); try { me = { ...me, ...(await api('table', { [k]: e.target.v.value })), bets: me.bets }; await loadTable(); bord(); } catch (x) { fail(x); } };
    $('#ny').onsubmit = go2('name'); $('#med').onsubmit = go2('code'); if (invited && table) $('#med').v.value = invited; if (locked()) main.innerHTML = '<h1>Du sidder ikke ved et bord</h1><p>Se stillingen for alle under Landet.</p>'; return;
  }
  if (!table?.players) { main.innerHTML = '<p>Henter bordet …</p>'; return; }
  const r = table.result, link = `${location.origin}/?b=${me.table}`, ps = r ? rank(table.players) : table.players, loser = r && ps.length > 1 && ps.at(-1), keep = [...main.querySelectorAll('details[open]')].map(d => d.dataset.p);
  main.innerHTML = `<h1>${esc(table.name)}</h1>${table.locked
    ? `${r ? '' : '<p>Kuponerne er åbne. Resultatet kommer, når den skrevne tale er lagt ind.</p>'}${ps.map((p, i) => `<details data-p="${p.id}" ${keep.includes(String(p.id)) ? 'open' : ''}><summary><span>${r ? i + 1 + '. ' : ''}${esc(p.name)}</span><span>${r ? nr(p.score) + ' daler' : Object.keys(p.bets).length + ' ord'}</span></summary>${slip(p.bets, r?.hits)}</details>`).join('')}${loser ? `<h2 style="font-size:30px;margin-top:28px">${esc(loser.name)} holder talen</h2><p class="tale">${esc(speech(loser, r.hits))}</p>` : ''}`
    : `<p class="kode">${esc(me.table)}</p><button class="knap" id="del">Del linket til bordet</button><div class="qr" style="margin-top:18px">${qr}</div><table class="liste"><tr><th>Ved bordet</th><th class="tal">Sat</th></tr>${ps.map(p => `<tr class="${p.id === me.id ? 'mig' : ''}"><td>${esc(p.name)}</td><td class="tal">${nr(p.id === me.id ? sum() : p.staked)} af 1.000</td></tr>`).join('')}</table>`}
    <p><a class="knap let" href="/tv?b=${me.table}" target="_blank">Vis bordet på tv</a></p><p class="svag">Tv-siden viser QR-koden før talen og afslører ordene ét ad gangen bagefter. Taberen får en nytårstale at læse op.</p>`;
  if ($('#del')) $('#del').onclick = async e => { try { if (navigator.share) return await navigator.share({ title: 'Hofbookmakeren', text: 'Hvad siger kongen? Sæt dine daler inden kl. 18.00.', url: link }); await navigator.clipboard.writeText(link); e.target.textContent = 'Linket er kopieret'; } catch (x) { if (x.name !== 'AbortError') prompt('Kopiér linket', link); } };
  if (!qr && !table.locked) api('qr?b=' + me.table).then(x => { qr = x.svg; if ($('.qr')) $('.qr').innerHTML = qr; }).catch(() => {});
}
const land = () => status.result ? `<table class="liste"><tr><th>Bedst i landet</th><th class="tal">Udbetalt</th></tr>${status.top.map((t, i) => `<tr class="${me?.title === t.title ? 'mig' : ''}"><td>${i + 1}. ${esc(t.title)}<small>${t.hits} ord</small></td><td class="tal">${nr(t.score)}</td></tr>`).join('')}</table>` : '';
function landet() {
  const pop = Object.entries(status.pop).filter(([id]) => BY_ID.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 15);
  main.innerHTML = `<h1>Hele landet</h1><p>${nr(status.players)} ${status.players === 1 ? 'spiller' : 'spillere'} ved ${nr(status.tables)} ${status.tables === 1 ? 'bord' : 'borde'}. I landsstillingen hedder du <b>${esc(me.title)}</b>, så ingen fremmede ser dit navn.</p>${land()}<h2 style="font-size:30px">Flest spiller på</h2>${pop.length ? `<table class="liste">${pop.map(([id, n]) => `<tr><td>${esc(BY_ID.get(id).name)}</td><td class="tal">${nr(n)} ${n === 1 ? 'spiller' : 'spillere'}</td></tr>`).join('')}</table>` : '<p>Ingen har spillet endnu.</p>'}${foot()}`;
}
function go(t, top = true) { tab = t; document.body.className = 'lille'; $('#nav').hidden = false; document.querySelectorAll('#nav button').forEach(b => b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); ({ odds, kupon, bord, land: landet })[t](); bar(); $('#hvem').textContent = ''; $('.logo').textContent = 'Hofbookmakeren'; if (top) scrollTo(0, 0); if (t === 'bord' && me.table) loadTable().then(() => tab === 'bord' && bord()).catch(() => {}); }
$('#nav').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) go(t); };
async function loadStatus() { const was = locked() + String(status?.result?.at); status = await api('status'); skew = Math.abs(status.now - Date.now()) > 60000 ? status.now - Date.now() : 0; return was !== locked() + String(status.result?.at); }
async function loadTable() { if (me?.table) table = await api('table?b=' + me.table); }
const typing = () => /INPUT|SELECT/.test(document.activeElement?.tagName);
async function poll() {
  try {
    if (document.hidden) return;
    const changed = await loadStatus();
    if (me && changed) { if (!dirty && !saving) me = await api('me'); await loadTable(); go(status.result && tab === 'odds' ? 'kupon' : tab, false); }
    else if (me && tab === 'bord' && me.table) { await loadTable(); bord(); } else if (me && tab === 'land') landet(); else if (!me && changed && !typing()) join();
  } catch { /* næste runde */ } finally { setTimeout(poll, locked() ? 12000 : 25000); }
}
let shut; setInterval(() => { if (!status) return; $('#ur').textContent = countdown(status.result ? 0 : status.lock - now()); if (shut === false && locked()) { flush(); if (me) go(tab, false); else join(); } shut = locked(); }, 1000);
(async function start() {
  try {
    await loadStatus();
    if (store.get('token')) try { me = await api('me'); } catch (e) { if (e.status !== 401) throw e; store.set('token', null); }
    if (/^[A-Z]{5}$/.test(invited) && !me?.table) try { table = await api('table?b=' + invited); } catch (e) { if (e.status === 0) throw e; if (!me) { join('Bordet i linket findes ikke. Du kan stadig spille og finde et bord bagefter.'); return poll(); } }
    if (me && invited && !me.table && table && !locked()) { try { me = await api('table', { code: invited }); } catch { /* vises under Bordet */ } }
    if (me) { if (me.table) await loadTable(); go(status.result ? 'kupon' : 'odds'); } else join();
    poll();
  } catch (e) { main.innerHTML = `<p class="fejl">${esc(e.message)}</p><button class="knap">Prøv igen</button>`; $('.knap').onclick = () => location.reload(); }
})();
