// Kongens tale. Ti sætninger med hver sit hul, og hele landet får de samme. Hvert ord hører kun hjemme i ét hul,
// så talen altid kan skrives igen ud fra de ti ord, serveren gemmer.
import { ORD, BY_ID, TYPER } from './ord.js';
import { bland } from './common.js';
export const START = 'Godaften, Danmark.', SLUT = 'Tak for i aften.';

// Pris | sætningen | det, der først kommer, når ordet er valgt | ordene.
// "Mor=min |mor": sætningen siger "min mor", og kun mor er gættet. Tredje hul til 1 point er alvor, og der bliver ikke lavet sjov.
// De to første ord i hvert hul får alle gæster at se, så ingen er bagud på forhånd. Resten er lodtrukket.
const HULLER = [
  'stjerne | Der er kommet mange breve til slottet om {}. | Jeg har svaret på tre. | Verden=verden, Beredskab=beredskab, Havet=havet, Politiet=politiet, 2026, 2027, Værnepligt=værnepligt, Nytårsaften=nytårsaften, Forældre=forældre, Mindretal=mindretal',
  'stjerne | Talen er læst igennem af {}. | Så nu må den være god nok. | Dronning Mary=dronning |Mary, Familie=familien, Kronprinsen=kronprinsen, Isabella, Unge=de |unge, Børn=børnene, Grønlændere=en |grønlænder, Soldater=to |soldater, Generationer=tre |generationer, Folket=hele |folket',
  'raket | Under middagen talte vi længe om {}. | Ingen blev klogere. | NATO, Royal Run, Kunstig intelligens=kunstig intelligens, EU, Økonomi=økonomi, Algoritmer=algoritmer, Klima=klimaet, Droner=droner, Pension=pension, Norge, Demokrati=demokrati, Vejr=vejret, Håndbold=håndbold, H.C. Andersen, Tasmanien, Kloden=kloden',
  'stjerne | I aften skal vi også tale om {}. | Det skylder vi hinanden. | Krig=krig, Fred=fred, Ukraine, Frihed=frihed, Sikkerhed=sikkerhed, Forsvaret=forsvaret, Udsendte=de |udsendte, Kongeriget Danmark',
  'kanon | Rigets højeste orden går i år til {}. | Det er velfortjent. | Bornholm, Svinemælk=svinemælken, Kænguru=en |kænguru, Sardiner=sardinerne, Birthe Kjær, AGF, Larven fra helvede=larven fra helvede, MobilePay, Søens folk=søens folk, Problemulv=ulven, Mors dreng=mors dreng, Randers, Kongelig undersøger=den |kongelige undersøger, Isbjørn=en |isbjørn',
  'stjerne | Man kan komme langt med {}. | Resten klarer man med en god frakke. | Glæde=glæde, Stolthed=stolthed, Håb=håb, Styrke=styrke, Taknemmelighed=taknemmelighed, Fællesskab=fællesskab, Arbejde=arbejde, Ansvar=ansvar, Tro=tro',
  'raket | Fjernbetjeningen derhjemme tilhører {}. | Det er ikke til forhandling. | Mor=min |mor, Dronning Margrethe=dronning |Margrethe, Vincent, Josephine, Tvillingerne=tvillingerne, Prins Joachim=prins |Joachim, Prinsesse Benedikte=prinsesse |Benedikte, Christian, Bror=min |bror, Statsministeren=statsministeren, Hjemmeværnet, Livgarden, Ældre=de |ældre, Børnebørn=vores |børnebørn, Regering=regeringen',
  'stjerne | Kronen ligger vist stadig {}. | Finderen må gerne ringe. | Grønland=i |Grønland, Færøerne=på |Færøerne, Australien=i |Australien, Europa=i |Europa, Sydslesvig=i |Sydslesvig, Arktis=i |Arktis, Østersøen=ved |Østersøen, Herhjemme=herhjemme',
  'raket | Næste år vil jeg bruge mindre tid på {}. | Jeg begynder i morgen. | Hverdag=hverdagen, Traditioner=traditioner, Sociale medier=sociale medier, Telefon=telefonen, Skærm=skærme, Folketinget, Bøger=bøger, Jul=julen, Kunst=kunst, Hygge=hygge, Nytårsforsæt=nytårsforsætter, Gamere=gaming, Dans=dans, OL, Kongeskibet=kongeskibet, Konfirmation=konfirmationer',
  'kanon | Nu må I have mig undskyldt. Dronningen venter med {}. | Man lader ikke en dronning vente. | Solformørkelse=en |solformørkelse, Flæskesteg=flæskesteg, Kransekage=kransekage, Champagne=champagne, GTA 6, Fyrværkeri=fyrværkeri, Pokémon, Beskyttelsesbriller=beskyttelsesbriller, Kaffe=kaffe, Fredagsøl=fredagsøl, Rensdyr=et |rensdyr, Hyrox, Skål=en |skål, Kaffemik=kaffemik, Varmerekord=en |varmerekord, TikTok',
];
const ID = new Map(ORD.map(m => [m.name, m.id]));
const saetning = s => { const [foer, slut] = s.split('{}'); return { foer, slut }; };
export const HUL = HULLER.map(h => {
  const [type, s, efter, ord] = h.split(' | ');
  return { type, ...saetning(s), efter, ord: ord.split(', ').map(o => { const [n, f = n] = o.split('='), [foran, ordet] = f.includes('|') ? f.split('|') : ['', f]; return { id: ID.get(n), navn: n, foran, ord: ordet }; }) };
});
// Ord, gæsten selv finder, har intet hul. De får en sætning om selve ordet, så grammatikken altid passer.
const FRI = [['Der står »{}« i mit manuskript.', 'Jeg læser bare op.'], ['Nogen har skrevet »{}« i margenen.', 'Det var ikke mig.'], ['Jeg har øvet mig i at sige »{}«.', 'Det gik bedst i bilen.'], ['Dronningen har forbudt mig at sige »{}«.', 'Så nu er det sagt.']];
const NOEGTERN = [['Jeg vil ikke springe »{}« over.', 'Det hører med i aften.'], ['Der er også et ord som »{}«.', 'Det skal siges højt.']];
export const ALVOR = new Set('Krig, Ukraine, Fred, Udsendte, Soldater, Kong Harald, Kong Haakon, Svigerfar, Far, Prins Henrik, Dronning Margrethe, Zelenskyj, Rusland, Våben, Våbenhvile, Veteraner, Hybridkrig, Trusler, Cyberangreb, Mellemøsten, Gaza, Israel, Iran, Cuba, Kyiv, Sikkerhedsrådet, Sorg, Savn, Trøst, Omsorg, Frygt, Uro, Utryghed, Usikkerhed, Sygdom, Ensomhed, Mobning, Trivsel, Polarisering, Antisemitisme, Flygtninge, Røde Kors, Medmenneskelighed, Kirken, Tro, Gud bevare Danmark'.split(', ').map(n => ID.get(n)));

/** Hvilket ord står i hvilket hul? Først de ord, der hører til i et hul, og så de andre i de huller, der er tilbage. */
export function fordel(picks) {
  const ud = HUL.map(h => picks.find(id => h.ord.some(o => o.id === id)) ?? null);
  for (const id of picks) if (!ud.includes(id)) { const n = HUL.findIndex((h, i) => ud[i] === null && h.type === BY_ID.get(id).type); if (n >= 0) ud[n] = id; }
  return ud;
}
/** Sætningen i hul n, som den lyder med netop det ord. */
export function linje(n, id) {
  const h = HUL[n], o = h.ord.find(o => o.id === id); if (o || !id) return { ...h, ...o, id };
  const l = ALVOR.has(id) ? NOEGTERN : FRI, [s, efter] = l[n % l.length]; return { type: h.type, ...saetning(s), efter, id, foran: '', ord: BY_ID.get(id).name };
}
/** Fire ord til hullet: to, som alle får, og to af gæstens egne. Så er chancerne omtrent lige, uden at bordet ender med de samme ord. */
export function bud(n, gaest, blad = 0, optaget = []) {
  let f = Number(gaest) * 97 + n * 7919 | 0; const r = () => { f = f + 0x6D2B79F5 | 0; let t = Math.imul(f ^ f >>> 15, 1 | f); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
  const o = HUL[n].ord, b = bland(o.slice(2), r), l = [...bland([...o.slice(0, 2), ...b.slice(0, 2)], r), ...b.slice(2)].filter(o => !optaget.includes(o.id)); return Array.from({ length: Math.min(4, l.length) }, (_, i) => l[(blad * 4 + i) % l.length]);
}
/** Den ene sætning, gæsten skal læse højt. De vilde kommer oftest, naboer ved bordet får hver sin, og alvor bliver aldrig læst op for sjov. */
export function hoejt(picks, gaest) {
  const v = fordel(picks), R = [4, 9, 2, 6, 8, 7, 1, 4, 9, 5, 2, 6, 8, 0];
  for (let i = 0; i < R.length; i++) { const n = R[(Number(gaest) + i) % R.length]; if (v[n] && !ALVOR.has(v[n])) return linje(n, v[n]); }
  return linje(4, v[4]);
}
/** Kongen skriver selv resten. */
export function resten(picks) { const ud = [...picks]; for (let n; (n = fordel(ud).indexOf(null)) >= 0;) ud.push(bland(HUL[n].ord.filter(o => !ud.includes(o.id)))[0].id); return ud; }
export const FULDT = Object.values(TYPER).reduce((a, t) => a + t.antal * t.point, 0);
