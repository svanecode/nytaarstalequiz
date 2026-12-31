import { find } from './match.js';
const ordene = t => new Set((t.toLowerCase().match(/\p{L}{3,}/gu) ?? []));
/** Er det den samme undertekst, læst igen med lidt støj? DR's boks er halvgennemsigtig, så baggrunden får den til at flimre. */
export function ligner(a, b) { const x = ordene(a), y = ordene(b), mindst = Math.min(x.size, y.size); if (!mindst) return !!a && a === b; let n = 0; for (const o of x) if (y.has(o)) n++; return n >= Math.max(1, mindst * .6) && (mindst > 1 || x.size === y.size); }
/** Samler aflæsninger af den samme undertekst. Et ord tæller først, når det er set i to. */
export function samler() {
  let nr = null, set = new Map(), foer = '', tekst = '', antal = 0, talt = new Set();
  return (n, t) => {
    if (n !== nr && t && ligner(tekst, t)) { nr = n; antal = 0; } // Samme undertekst, så aflæsningerne lægges sammen.
    else if (n !== nr && !t) return { nye: [], faerdig: false }; // Kun støj. Næste aflæsning afgør, om teksten er ny.
    else if (n !== nr) { if (tekst) foer = tekst.slice(-60); nr = n; set = new Map(); talt = new Set(); tekst = ''; antal = 0; }
    antal++; const ens = !!t && t === tekst; tekst = t || tekst; const nye = [];
    // Et navn kan være delt mellem to undertekster. Ord, der stod helt i den forrige, tæller ikke igen.
    const gamle = new Set(find(foer).map(x => x.id)), ids = new Set([...find(t), ...find(foer + ' ' + t).filter(x => !gamle.has(x.id))].map(x => x.id));
    if (t) for (const id of ids) { set.set(id, (set.get(id) ?? 0) + 1); if (set.get(id) > 1 && !talt.has(id)) { talt.add(id); nye.push(id); } }
    return { nye, faerdig: ens || antal > 5 };
  };
}
/** Anførselstegn gør tjenesten i tvivl om hele ordet, også når bogstaverne er rigtige. */
const citat = t => /^["'”“»«]\p{L}{3,}|\p{L}{3,}["'”“»«][.,:?!]?$/u.test(t);
/** Linjer til én sætning. Ord, tjenesten er i tvivl om, er næsten altid støj fra billedet. */
export const saml = linjer => linjer.map(l => l.filter(o => o.sikker >= (citat(o.tekst) ? 30 : 55)).map(o => o.tekst).join(' ')).filter(Boolean).reduce((a, l) => a + (/[\p{L}\p{N}]-$/u.test(a) || !a ? '' : ' ') + l, '').replace(/(^|\s)[^\p{L}\p{N}\s]+(?=\s|$)/gu, '$1').replace(/\s+/g, ' ').trim();
/** Læser underteksterne i et billedspor. Fejl ender i onFejl og rører aldrig lyden. */
export function laesUndertekst(spor, { onTekst, onOrd, onTik, onKlar, onFejl }) {
  let lukket = false, ocr = null, begyndt = 0; const mit = spor.clone(), svar = samler(), w = new Worker('/undertekst-worker.js', { type: 'module' });
  const stop = () => { if (lukket) return; lukket = true; w.terminate(); ocr?.terminate(); mit.stop(); }, fejl = m => { if (lukket) return; stop(); onFejl(m); };
  w.onerror = e => fejl(e.message || 'Læseren gik i stå'); w.onmessage = async ({ data: d }) => {
    if (lukket) return; if (d.fejl) return fejl(d.fejl); if (d.tom) return onTekst('');
    if (d.tik) { if (begyndt && Date.now() - begyndt > 10000) return fejl('Læseren svarer ikke'); return onTik(); }
    begyndt = Date.now();
    try {
      const { data } = await ocr.recognize(d.billede, {}, { text: false, blocks: true }); if (lukket) return; begyndt = 0;
      const t = saml((data.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => l.words.map(o => ({ tekst: o.text, sikker: o.confidence })))), { nye, faerdig } = svar(d.nr, t);
      w.postMessage({ nr: d.nr, faerdig }); onTekst(t, d.nr, d.set); if (nye.length) onOrd(nye, d.set);
    } catch (e) { fejl(e?.message ?? String(e)); }
  };
  (async () => {
    if (!window.MediaStreamTrackProcessor) throw new Error('Browseren kan ikke læse billedet. Brug Chrome på en computer.');
    const T = (await import('/ocr/tesseract.esm.min.js')).default, o = await T.createWorker('dan', 1, { workerPath: '/ocr/worker.min.js', corePath: '/ocr/tesseract-core-simd-lstm.wasm.js', langPath: '/ocr', workerBlobURL: false, cacheMethod: 'none', errorHandler: e => fejl(String(e?.message ?? e)) });
    if (lukket) return o.terminate(); ocr = o; await o.setParameters({ tessedit_pageseg_mode: '6' });
    const { readable } = new MediaStreamTrackProcessor({ track: mit }); w.postMessage({ billeder: readable }, [readable]); onKlar();
  })().catch(e => fejl(e?.message ?? String(e)));
  return stop;
}
