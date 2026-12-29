// Kongens tale. Gæsten vælger ti ord helt frit, og hvert ord får sin egen sætning. Talen kan altid skrives igen ud fra ordene.
import { ORD, BY_ID, ANTAL } from './ord.js';
import { bland } from './common.js';
export const START = 'Godaften, Danmark.', SLUT = 'Tak for i aften.';
const linjer = t => t.trim().split('\n').map(l => { const [s, efter] = l.split(' | '), [foer, slut] = s.split('{}'); return { foer, slut, efter }; });

// Sætninger, der passer til næsten alt.
const TEMA = linjer(`
Der er kommet mange breve til slottet om {}. | Jeg har svaret på tre.
Under middagen talte vi længe om {}. | Ingen blev klogere.
Næste år vil jeg bruge mindre tid på {}. | Jeg begynder i morgen.
Dronningen har bedt mig om ikke at nævne {}. | Så nu er det sagt.
Talen skulle egentlig kun handle om {}. | Så var den slut nu.
Om natten ligger jeg vågen og tænker på {}. | Dronningen sover fint.
Hvis nogen spørger, har jeg fuldstændig styr på {}. | Spørg ikke nærmere.
Rigets højeste orden går i år til {}. | Det er velfortjent.
Min kammertjener har altid advaret mig mod {}. | Jeg skulle have lyttet.
Jeg har set en lang udsendelse om {}. | Jeg faldt i søvn.
`);
const SLAGS = {
  person: linjer(`
Talen er læst igennem af {}. | Så nu må den være god nok.
Fjernbetjeningen derhjemme tilhører {}. | Det er ikke til forhandling.
Den sidste småkage blev taget af {}. | Vi har beviser.
Jeg har tabt i kort til {}. | Vi taler ikke om det.
Mit slips er valgt af {}. | Klager sendes direkte.
`),
  sted: linjer(`
Kronen ligger vist stadig {}. | Finderen må gerne ringe.
Næste år holder vi ferie {}. | Familien er orienteret.
Jeg har en god cykel stående {}. | Den er ikke låst.
Talen blev skrevet færdig {}. | Klokken var mange.
Jeg er blevet væk to gange {}. | Begge gange med kort.
`),
  ting: linjer(`
Nu må I have mig undskyldt. Dronningen venter med {}. | Man lader ikke en dronning vente.
På Amalienborg har vi et helt skab til {}. | Nøglen er væk.
I julegave fik jeg {}. | Der var intet byttemærke.
Hofmarskallen har forbudt {} efter klokken ti. | Det gælder også mig.
`),
  vaerdi: linjer(`
Man kan komme langt med {}. | Resten klarer man med en god frakke.
Opskriften på et godt år er {}. | Og lidt smør.
Jeg ønsker jer alle {} i det nye år. | Og en god stol.
Man kan ikke købe {} på tilbud. | Jeg har spurgt.
`),
  // Krig, sygdom, sorg og døde. Her bliver der ikke lavet sjov.
  alvor: linjer(`
I aften skal vi også tale om {}. | Det skylder vi hinanden.
Mange har i år tænkt på {}. | Det har jeg også.
Vi kan ikke se tilbage på året uden at nævne {}. | Det hører med.
Det er ikke altid let at tale om {}. | Derfor gør vi det.
Nogle har spurgt mig om {}. | De fortjener et ærligt svar.
Der er sagt og skrevet meget om {} i år. | Det vigtigste er at lytte.
I det nye år må vi tale mere om {}. | Også når det er svært.
Jeg vil gerne bruge et øjeblik på {}. | Det kræver ro.
Mange af jer har skrevet til mig om {}. | Jeg har læst det hele.
Vi skal også huske at tale om {}. | Ikke kun i aften.
`),
};
// Ord, der kun giver mening i deres egen sætning.
const EGEN = {
  'Kong Harald': 'Vi har i år taget afsked med {}. | Æret være hans minde.', 'Svigerfar': 'Vi har i år sagt farvel til {}. | Æret være hans minde.', 'Skål': 'Jeg slutter, som man skal, med {}. | Dronningen skænker.',
  'Hjertet': 'Denne tale kommer lige fra {}. | Punktummerne kommer fra hofmarskallen.', 'Banke på': 'Børnene har lært mig legen {}. | Hvem der? Ingen svarer.',
  'Herhjemme': 'Det bedste sted at fejre nytår er {}. | Her kender jeg vejen til køkkenet.',
  'Sammen': 'Vi klarer det {}. | Ellers må vi prøve hver for sig.', 'Abdicere': 'Nej, jeg har ikke tænkt mig at {}. | Stolen er lige blevet betrukket.',
  'Forpligtet': 'Som konge er man {}. | Også om mandagen.', 'Forbundne': 'Vi er alle {}. | Også når nettet er nede.', 'Digital': 'Næste års tale bliver {}. | Papiret beholder jeg.',
  'Menneskeskabt': 'Krøllen på papiret er {}. | Det var mig.', 'Six seven': 'Børnene siger hele tiden {}. | Jeg har opgivet at spørge.', 'Aura': 'Børnene siger, at jeg har {}. | Jeg har bestilt tid hos lægen.',
  'Gud bevare Danmark': 'Jeg slutter, som jeg plejer, med {}. | Det kan ikke siges bedre.',
};
// Hvordan ordet står i sætningen. "Mor=min |mor": sætningen siger "min mor", og kun mor er gættet. Steder har også deres forholdsord.
const FORM = {
  person: 'Hunde=hundene, Europamestre=europamestrene, Dronning Mary=dronning |Mary, Dronning Margrethe=dronning |Margrethe, Kronprinsen=kronprinsen, Christian, Isabella, Vincent, Josephine, Tvillingerne=tvillingerne, Prins Joachim=prins |Joachim, Prinsesse Marie=prinsesse |Marie, Prinsesse Benedikte=prinsesse |Benedikte, Mor=min |mor, Bror=min |bror, Børnebørn=vores |børnebørn, Grev Nikolai=grev |Nikolai, Grev Felix=grev |Felix, Løjtnant=en |løjtnant, Livgarden, Onkel=min |onkel, Student=en |student, Politiet=politiet, Hjemmeværnet, Allierede=vores |allierede, Folket=hele |folket, Børn=børnene, Forældre=vores |forældre, Familie=familien, Generationer=tre |generationer, Ældre=de |ældre, Statsministeren=statsministeren, Regering=regeringen, Folketinget, Frivillige=de |frivillige, Lærere=lærerne, Sygeplejersker=sygeplejerskerne, Håndværk=en |håndværker, Landmænd=landmændene, Kongelig undersøger=den |kongelige undersøger, Unge=de |unge, Ungdommen=ungdommen, Gamere=en |gamer, Influencere=en |influencer, Fiskere=fiskerne, Sømænd=en |sømand, Søens folk=søens folk, Løbere=to |løbere, Landsholdet=landsholdet, Vingegaard, Gidsel, Birthe Kjær, Regent=en |regent, Gardehusar=en |gardehusar, Vikinger=vikingerne, Grise=grisene, Pingvin=en |pingvin, Kænguru=en |kænguru, Isbjørn=en |isbjørn, Problemulv=ulven, Rensdyr=et |rensdyr, Larven fra helvede=larven fra helvede, Mors dreng=mors dreng, AGF, Kongehuset=kongehuset, Amerikanske=amerikanerne, Siriuspatruljen, Maskiner=maskinerne, H.C. Andersen',
  sted: 'Storstrømsbroen=på |Storstrømsbroen, Uluru=ved |Uluru, Månen=på |månen, Rundetårn=i |Rundetårn, Sauna=i |saunaen, Hobart=i |Hobart, Kaserne=på |kasernen, Grønland=i |Grønland, Færøerne=på |Færøerne, Sydslesvig=i |Sydslesvig, Nordatlanten=i |Nordatlanten, Arktis=i |Arktis, Nuuk=i |Nuuk, Bornholm=på |Bornholm, Jylland=i |Jylland, Aarhus=i |Aarhus, Sønderjylland=i |Sønderjylland, Herhjemme=|herhjemme, Odense=i |Odense, Holbæk=i |Holbæk, Grenaa=i |Grenaa, Randers=i |Randers, Europa=i |Europa, Norden=i |Norden, Australien=i |Australien, Tasmanien=i |Tasmanien, Litauen=i |Litauen, Estland=i |Estland, Letland=i |Letland, Finland=i |Finland, Sverige=i |Sverige, Norge=i |Norge, Island=på |Island, Østersøen=ved |Østersøen, USA=i |USA, Tyskland=i |Tyskland, Frankrig=i |Frankrig, Polen=i |Polen, Kina=i |Kina, Baltikum=i |Baltikum, Vietnam=i |Vietnam, Tunesien=i |Tunesien, Amalienborg=på |Amalienborg, Balkonen=på |balkonen, Kongeskibet=på |Kongeskibet, Roskilde Festival=på |Roskilde Festival, Folkemødet=på |Folkemødet, Havet=ved |havet, Skov=i |skoven, Skole=i |skolen',
  ting: 'Brev=breve, Hundeslæde=hundeslæder, Gravemaskine=en |gravemaskine, Grøn trøje=en |grøn trøje, Kladdehæfte=kladdehæfter, Toilet=toiletter, ChatGPT, Sølv=sølv, Kaffemik=kaffemik, Champagne=champagne, Kransekage=kransekage, Flæskesteg=flæskesteg, Sardiner=sardiner, Svinemælk=svinemælk, Kaffe=kaffe, Skål=en |skål, Fredagsøl=fredagsøl, GTA 6, Pokémon, MobilePay, TikTok, Kondisko=nye |kondisko, Elbil=elbiler, Beskyttelsesbriller=beskyttelsesbriller, Fyrværkeri=fyrværkeri, Telefon=telefoner, Skærm=skærme, Bøger=bøger, Guld=guld, Skøjter=skøjter, Slankekur=en |slankekur, Datacenter=datacentre, Snestorm=snestorme, Nytårsforsæt=nytårsforsætter, Musik=musik, Sang=sang, Kunst=kunst, Stjerner=stjerner, Sne=sne, Droner=droner, Sociale medier=sociale medier',
  vaerdi: 'Nysgerrighed=nysgerrighed, Glæde=glæde, Taknemmelighed=taknemmelighed, Stolthed=stolthed, Håb=håb, Styrke=styrke, Kærlighed=kærlighed, Ansvar=ansvar, Respekt=respekt, Tillid=tillid, Fællesskab=fællesskab, Samhørighed=samhørighed, Sammenhold=sammenhold, Tryghed=tryghed, Nærvær=nærvær, Gæstfrihed=gæstfrihed, Tolerance=tolerance, Mangfoldighed=mangfoldighed, Fordragelighed=fordragelighed, Humor=humor, Hygge=hygge, Frihed=frihed, Arbejde=arbejde, Varme=varme, Dans=dans, Idræt=idræt',
  alvor: 'Demokrati=demokratiet, Mindretal=mindretallet, Grønlændere=grønlænderne, Krig=krig, Forsvaret=forsvaret, Forsvar=forsvar, Sikkerhed=sikkerhed, Værnepligt=værnepligten, Beredskab=beredskabet, NATO, Soldater=vores |soldater, Ukraine, Fred=fred, Udsendte=de |udsendte, Kong Harald=kong |Harald, Kong Haakon=kong |Haakon, Svigerfar=min |svigerfar, Far=min |far, Prins Henrik=prins |Henrik, Zelenskyj, Rusland, Våben=våben, Våbenhvile=våbenhvile, Veteraner=veteranerne, Hybridkrig=hybridkrig, Trusler=trusler, Cyberangreb=cyberangreb, Mellemøsten, Gaza, Israel, Iran, Cuba, Kyiv, Sikkerhedsrådet, Stormagter=stormagterne, Sorg=sorg, Savn=savn, Trøst=trøst, Omsorg=omsorg, Frygt=frygt, Uro=uro, Utryghed=utryghed, Usikkerhed=usikkerhed, Sygdom=sygdom, Ensomhed=ensomhed, Mobning=mobning, Trivsel=trivsel, Polarisering=polarisering, Antisemitisme=antisemitisme, Flygtninge=flygtninge, Røde Kors, Medmenneskelighed=medmenneskelighed, Kirken=kirken, Tro=tro, Suverænitet=suverænitet, Selvstyre=selvstyre, Selvstændighed=selvstændighed',
  tema: 'Hjertet=hjertet, Banke på=banke på, Rekord=rekorden, Regeringsdannelse=regeringsdannelsen, Jordskælv=jordskælvet, Drikkevand=drikkevandet, Strømafbrydelse=strømafbrydelsen, Sommertogt=sommertogtet, Muligheder=mulighederne, Statsbesøg=statsbesøget, Kongerunde=kongerunden, Solformørkelse=solformørkelsen, Konfirmation=konfirmationer, Kongeriget Danmark, Dannebrog, Aftale=aftalen, EU, FN, AI, VM, OL, 2026, 2027, Royal Run, Tour de France, Novo Nordisk, Økonomi=økonomien, Hverdag=hverdagen, Dagligdag=dagligdagen, Historie=historien, Foreningsliv=foreningslivet, Folketingsvalg=folketingsvalget, Teknologi=teknologien, Efterskole=efterskoler, Klima=klimaet, Vejr=vejret, Natur=naturen, Sommer=sommeren, Forår=foråret, Efterår=efteråret, Vinter=vinteren, Hedebølge=hedebølgen, Nytårshilsen=nytårshilsener, Nytårstale=nytårstalen, Jul=julen, Jubilæum=jubilæet, Fødselsdag=fødselsdage, Benzinpriser=benzinpriserne, Gud bevare Danmark=»|Gud bevare Danmark, Six seven=»|six seven, Straffespark=straffesparket',
};
const IKKE_PERSON = /mindre tid på|ligger jeg vågen|advaret mig/; // De tre lyder som en strid, når det er et menneske.
const ID = new Map(ORD.map(m => [m.name, m.id])), OM = new Map();
for (const [slags, t] of Object.entries(FORM)) for (const o of t.split(', ')) {
  const [n, f = n] = o.split('='), [foran, ord] = f.includes('|') ? f.split('|') : ['', f]; if (!ID.has(n) || OM.has(ID.get(n))) throw new Error(`tale.js: ${n}`); OM.set(ID.get(n), { slags, foran, ord });
}
for (const m of ORD) if (!OM.has(m.id)) OM.set(m.id, { slags: 'tema', foran: '', ord: m.name.toLowerCase() });
for (const [n, s] of Object.entries(EGEN)) { const o = OM.get(ID.get(n)); o.egen = linjer(s)[0]; if (o.foran === '»') o.egen.slut = '«' + o.egen.slut; }
export const alvor = id => OM.get(id)?.slags === 'alvor';
const drej = (l, id) => { let h = 7; for (const c of id) h = h * 31 + c.charCodeAt(0) >>> 0; return l.map((_, i) => l[(h + i) % l.length]); };

/** Én sætning pr. ord, i den rækkefølge de er valgt. Ingen sætning bliver brugt to gange. */
export function tale(picks) {
  const brugt = new Set();
  return picks.filter(id => BY_ID.has(id)).map(id => {
    const { slags, foran, ord, egen } = OM.get(id), sted = slags === 'sted', valg = egen ? [egen] : [...drej(SLAGS[slags] ?? [], id), ...slags === 'alvor' ? [] : drej(TEMA, id).filter(s => slags !== 'person' || !IKKE_PERSON.test(s.foer))];
    const s = valg.find(s => !brugt.has(s)) ?? valg[0]; brugt.add(s); return { ...s, id, type: BY_ID.get(id).type, foran: sted && TEMA.includes(s) ? '' : foran, ord };
  });
}
/** Den ene sætning, gæsten skal læse højt: et af de vildeste ord, og aldrig alvor for sjov. */
export function hoejt(picks, gaest) {
  const t = tale(picks), l = t.filter(x => !alvor(x.id)).sort((a, b) => BY_ID.get(b.id).point - BY_ID.get(a.id).point).slice(0, 3); return l[Number(gaest) % l.length] ?? t[0];
}
/** Bordets tale: den bedste linje fra hver gæst, der er klar. To gæster får aldrig samme ord eller samme sætning, når det kan undgås. */
export function bordtale(gaester) {
  const ord = new Set(), saet = new Set();
  return gaester.filter(g => g.picks.length === ANTAL).map(g => {
    const t = tale(g.picks), foerst = hoejt(g.picks, g.id), l = [foerst, ...t.filter(x => x !== foerst && !alvor(x.id)).sort((a, b) => BY_ID.get(b.id).point - BY_ID.get(a.id).point)], s = l.find(x => !ord.has(x.id) && !saet.has(x.foer + x.slut)) ?? foerst;
    ord.add(s.id); saet.add(s.foer + s.slut); return { gaest: g.id, ...s };
  });
}
/** Kongen vælger selv resten: fire sikre, fire midt imellem og to vilde. */
export function resten(picks) {
  const ud = [...picks], tag = (t, n) => { for (const m of bland(ORD.filter(m => m.type === t && !ud.includes(m.id)))) if (ud.length < 10 && ud.filter(id => BY_ID.get(id).type === t).length < n) ud.push(m.id); };
  tag('stjerne', 4); tag('raket', 4); tag('kanon', 2); tag('stjerne', 10); return ud;
}
