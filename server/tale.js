// Den skrevne tale fra kongehuset.dk. Kongens adresse har haft samme form i 2024 og 2025. Ændrer den sig, indsættes teksten i hånden. Dronningens taler bruges kun på /test.
export const taleUrl = aar => `https://www.kongehuset.dk/nyheder/laes-${aar < 2021 ? 'hm' : 'h-m'}-${aar < 2024 ? 'dronningens' : 'kongens'}-nytaarstale-${aar}`;
const NAVNE = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', aring: 'å', aelig: 'æ', oslash: 'ø', Aring: 'Å', AElig: 'Æ', Oslash: 'Ø', eacute: 'é', ndash: '–', mdash: '—', rdquo: '”', ldquo: '“', bdquo: '„', rsquo: '’', lsquo: '‘', raquo: '»', laquo: '«', hellip: '…', shy: '' };
const tekst = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|h\d|li)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, x, d, n) => x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(+d) : NAVNE[n] ?? m).replace(/[^\S\n]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
/** Selve talen til og med »Gud bevare Danmark«, uden overskrift, billedtekst og sidefod. null, hvis siden ikke ligner en tale. */
export function udTale(html) {
  const start = html.search(/class="[^"]*rich-text__container__content[^"]*"/); if (start < 0) return null;
  const t = tekst(html.slice(html.indexOf('>', start) + 1)), slut = /gud bevare danmark/i.exec(t); if (!slut) return null;
  const ud = t.slice(0, slut.index + slut[0].length); return ud.split(/\s+/).length >= 300 ? ud : null;
}
export async function hentTale(aar, hent = fetch) {
  const r = await hent(taleUrl(aar), { signal: AbortSignal.timeout(8000), headers: { Accept: 'text/html' } }); if (r.status === 404) return null;
  if (!r.ok) throw new Error('kongehuset.dk svarede ' + r.status); return udTale(await r.text());
}
