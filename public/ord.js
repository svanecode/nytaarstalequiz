if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value(i) { return this[i < 0 ? this.length + i : i]; } }); // Ældre tv-browsere.
// Ordene og oddsene. Ét ord pr. linje: Navn | former, der tæller | odds
// Former er ordet selv, dets bøjninger, andre stavemåder og andre navne for præcis det samme. Beslægtede ord tæller ikke.
// Former adskilles af komma. Uden former tæller kun navnet selv. Store og små bogstaver er ligegyldige.
// Odds er sat 29. december 2026 ud fra bookmakernes odds, talerne i 2024 og 2025 og årets begivenheder. Se README.
const RAW = {
  'Kongefamilien': `
Dronning Mary | dronning mary, dronning marys, mary, marys | 1.03
Dronning Margrethe | dronning margrethe, dronning margrethes | 1.80
Kronprinsen | kronprinsen, kronprinsens, kronprins | 1.20
Christian | christian, christians | 2.2
Isabella | isabella, isabellas | 1.20
Vincent | vincent, vincents | 2.50
Josephine | josephine, josephines | 2.50
Tvillingerne | tvillingerne, tvillinger, tvillingernes | 3
Konfirmation | konfirmation, konfirmationen, konfirmeret, konfirmationer, konfirmander | 2.50
Student | student, studenter, studenten, studenterhue, studenterhuen | 2.50
Prins Joachim | prins joachim | 1.90
Prinsesse Marie | prinsesse marie | 2.25
Prinsesse Benedikte | prinsesse benedikte | 7
Mor | mor | 1.80
Far | far | 2.2
Bror | bror | 3
Børnebørn | børnebørn | 3.50
Svigerfar | svigerfar, svigerfars | 6
Kong Harald | kong harald, kong haralds, harald, haralds | 2.6
Kongehuset | kongehus, kongehuset | 4
Kongeskibet | kongeskibet | 4
Tronen | tronen, trone | 12
Grev Nikolai | nikolai | 25
Grev Felix | felix | 20
Kong Haakon | haakon, haakons | 4.5
Løjtnant | løjtnant, løjtnanten, sekondløjtnant | 4
Gardehusar | gardehusar, gardehusarer, gardehusarerne, gardehusarregimentet | 12
Regent | regent, regenten, regenter | 9
Livgarden | livgarden, livgardens | 7
Onkel | onkel, onkels | 10
Prins Henrik | prins henrik, prins henriks | 12
`,
  'Rigsfællesskabet': `
Grønland | grønland, grønlands | 1.06
Grønlændere | grønlænder, grønlændere, grønlænderne, grønlændernes, grønlandsk, grønlandske | 1.40
Færøerne | færøerne, færøernes, færøsk, færøske, færinger | 1.05
Rigsfællesskabet | rigsfællesskab, rigsfællesskabet | 3.5
Kongeriget Danmark | kongeriget danmark, kongeriget danmarks | 1.70
Sydslesvig | sydslesvig | 1.9
Mindretal | mindretal, mindretallet | 1.9
Nordatlanten | nordatlanten | 3
Arktis | arktis, arktisk, arktiske | 1.8
Nuuk | nuuk | 3
Kaffemik | kaffemik | 15
Isbjørn | isbjørn, isbjørne, isbjørnen | 20
Siriuspatruljen | siriuspatruljen, siriuspatruljens, sirius | 4
Hundeslæde | hundeslæde, hundeslæden, hundeslæder, hundeslæderne, hundeslædetur, hundeslædeturen | 6
Dannebrog | dannebrog | 3.25
Selvstyre | selvstyre, selvstyret | 5
Bornholm | bornholm | 12
Jylland | jylland | 10
Aarhus | aarhus, århus | 10
Sønderjylland | sønderjylland | 9
Herhjemme | herhjemme | 1.30
Aftale | aftale, aftalen, aftaler | 4
Selvstændighed | selvstændighed, selvstændigheden | 4
Odense | odense | 6
Holbæk | holbæk | 9
Grenaa | grenaa, grenå | 9
Randers | randers | 15
`,
  'Krig og sikkerhed': `
Krig | krig, krigen, krigens, krige, krigene | 1.05
Fred | fred, freden | 1.15
Frihed | frihed, friheden | 1.35
Ukraine | ukraine, ukrainerne, ukrainere, ukrainske, ukraines, ukrainsk | 1.08
Forsvaret | forsvaret, forsvarets | 1.12
Forsvar | forsvar | 1.25
Sikkerhed | sikkerhed, sikkerheden | 1.50
Beredskab | beredskab, beredskabet | 1.20
Udsendte | udsendte | 1.12
Soldater | soldat, soldater, soldaterne | 1.40
Politiet | politi, politiet | 1.30
NATO | nato | 1.75
Allierede | allierede | 2.50
Værnepligt | værnepligt, værnepligten, værnepligtig, værnepligtige | 1.40
Kaserne | kaserne, kasernen | 6
Hybridkrig | hybridkrig, hybridkrigen | 3
Droner | drone, droner, dronerne | 3.50
Trusler | trussel, truslen, trusler, truslerne | 2.75
Cyberangreb | cyberangreb, hackerangreb | 4.50
Hjemmeværnet | hjemmeværnet | 7
Zelenskyj | zelenskyj, zelenskyjs, zelensky, zelenskys | 2
Rusland | rusland, russiske, russisk | 4
Våben | våben | 9
Suverænitet | suverænitet, suveræniteten | 4
Våbenhvile | våbenhvile, våbenhvilen | 5
Veteraner | veteran, veteraner, veteranerne | 6
`,
  'Verden omkring os': `
Verden | verden | 1.06
Europa | europa, europas | 1.08
Norden | norden, nordiske, nordisk | 1.85
Australien | australien, australiens, australske, australsk | 1.20
Uluru | uluru, ayers rock | 14
Tasmanien | tasmanien, tasmaniens | 3
Hobart | hobart | 15
Litauen | litauen | 2.75
Estland | estland | 3.50
Letland | letland | 5
Finland | finland, finlands, finsk, finske, finnerne | 5
Norge | norge, norges, norsk, norske, nordmænd, nordmændene | 2.6
Sverige | sverige | 9
Island | island | 15
Østersøen | østersøen, østersøregionen, østersølandene | 1.60
Mellemøsten | mellemøsten | 2.25
Gaza | gaza | 8
Israel | israel | 3
Iran | iran | 3
USA | usa | 4.50
Amerikanske | amerikansk, amerikanske, amerikanerne | 4
EU | eu | 3
Tyskland | tyskland | 10
Frankrig | frankrig | 6
Polen | polen | 4.50
Kina | kina | 5
FN | fn | 6
Kyiv | kyiv, kyjiv, kiev | 12
Stormagter | stormagt, stormagter, stormagterne | 5.50
Baltikum | baltikum, baltiske | 4
Cuba | cuba, cubas, cubanske | 4
Vietnam | vietnam, vietnams, vietnamesiske | 8
Tunesien | tunesien | 11
Sikkerhedsrådet | sikkerhedsråd, sikkerhedsrådet | 12
`,
  'Følelser og værdier': `
Sammen | sammen | 1.02
Glæde | glæde, glæder, glæden | 1.06
Hjertet | hjerte, hjertet, hjerter, hjerterne | 2.2
Nysgerrighed | nysgerrig, nysgerrige, nysgerrighed, nysgerrigheden | 4
Taknemmelighed | taknemmelig, taknemmelige, taknemmelighed, taknemlig, taknemlighed | 1.35
Stolthed | stolt, stolte, stolthed | 1.20
Håb | håb, håbet | 1.40
Muligheder | mulighed, muligheder, mulighederne | 2.50
Modet | modet, modig, modige, modigt | 1.50
Styrke | styrke, styrken | 1.40
Kærlighed | kærlighed, kærligheden | 1.90
Ansvar | ansvar, ansvaret | 1.8
Pligt | pligt, pligten, pligter | 1.90
Forpligtet | forpligtet, forpligtede | 1.6
Forbundne | forbundne, forbundet | 2.25
Respekt | respekt, respekten | 2.40
Tillid | tillid, tilliden | 1.90
Fællesskab | fællesskab, fællesskabet, fællesskaber | 1.8
Samhørighed | samhørighed, samhørigheden | 2.2
Sammenhold | sammenhold, sammenholdet | 2.75
Tryghed | tryg, trygge, trygt, tryghed, trygheden | 2.25
Utryghed | utryg, utrygge, utryghed, utrygheden | 3
Usikkerhed | usikker, usikre, usikkerhed, usikkerheden | 2.50
Uro | uro, uroen, urolig, urolige | 1.75
Frygt | frygt, frygten | 2.75
Sorg | sorg, sorgen, sorger | 2
Savn | savn, savnet, savner | 2.25
Trøst | trøst, trøste | 5
Omsorg | omsorg, omsorgen | 2.25
Nærvær | nærvær, nærværet | 4
Medmenneskelighed | medmenneske, medmennesker, medmenneskelighed | 2.50
Gæstfrihed | gæstfri, gæstfrihed, gæstfriheden | 3
Tolerance | tolerance, tolerant | 8
Mangfoldighed | mangfoldighed, mangfoldig, mangfoldige | 4.50
Fordragelighed | fordragelighed, fordragelige | 6
Tvivl | tvivl, tvivlen | 4
Humor | humor, humoren | 7
Hygge | hygge, hyggen, hyggelig | 7
`,
  'Samfund og hverdag': `
Folket | folk, folket | 1.05
Børn | børn, børnene, børns | 1.10
Forældre | forældre, forældrene | 1.35
Familie | familie, familien, familier | 1.04
Generationer | generation, generationer, generationen, generationerne | 1.55
Ældre | ældre | 2.25
Hverdag | hverdag, hverdagen | 1.7
Dagligdag | dagligdag, dagligdagen | 2.50
Arbejde | arbejde, arbejdet | 1.45
Demokrati | demokrati, demokratiet, demokratiske, demokratisk | 2.6
Folketinget | folketinget | 7
Folketingsvalg | folketingsvalg, folketingsvalget | 10
Statsministeren | statsminister, statsministeren | 5
Regering | regering, regeringen | 5
Frivillige | frivillig, frivillige, frivillighed | 2.25
Foreningsliv | foreningsliv, foreningslivet, foreninger, foreningerne | 4
Uddannelse | uddannelse, uddannelser, uddannelsen | 3.75
Skole | skole, skolen, skoler, folkeskolen | 3
Lærere | lærer, lærere, lærerne | 6
Sygeplejersker | sygeplejerske, sygeplejersker, sygeplejerskerne | 7
Sygdom | syg, syge, sygdom, sygdomme | 3
Håndværk | håndværk, håndværket, håndværkere, håndværker | 4.50
Landmænd | landmand, landmænd, landmændene, landmanden | 8
Økonomi | økonomi, økonomien, økonomisk, økonomiske | 3.75
Kultur | kultur, kulturen | 3.50
Kunst | kunst, kunsten, kunstnere | 3
Historie | historie, historien, historier | 3
Traditioner | tradition, traditionen, traditioner, traditionerne | 1.75
Kirken | kirke, kirken, kirker | 6
Tro | tro, troen | 2
Polarisering | polarisering, polariseret | 5
Antisemitisme | antisemitisme, antisemitismen, antisemitisk, antisemitiske | 4.50
Flygtninge | flygtning, flygtninge | 5
Pension | pension, pensionister | 7
Røde Kors | røde kors | 5
Bøger | bog, bogen, bøger, bøgerne | 6
Broen | bro, broen, broer | 6
Storstrømsbroen | storstrømsbroen, storstrømsbro | 12
Brev | brev, brevet, breve, brevene | 9
Drikkevand | drikkevand, drikkevandet | 14
Strømafbrydelse | strømafbrydelse, strømafbrydelsen, strømafbrydelser, strømsvigt | 14
Regeringsdannelse | regeringsdannelse, regeringsdannelsen | 14
Kongelig undersøger | kongelig undersøger, kongelige undersøger | 25
`,
  'Unge og skærme': `
Unge | unge | 1.12
Ungdommen | ungdom, ungdommen | 2
Kunstig intelligens | kunstig intelligens | 2.10
AI | ai | 4
ChatGPT | chatgpt | 9
Teknologi | teknologi, teknologien, teknologier, teknologiske | 2.75
Digital | digital, digitale, digitalt | 2.50
Sociale medier | sociale medier | 2.75
Skærm | skærm, skærme, skærmen, skærmene | 3
Telefon | telefon, telefonen, telefoner, mobil, mobilen, mobiltelefon, mobiltelefonen, mobiltelefoner | 5
Algoritmer | algoritme, algoritmer, algoritmerne | 7
Ensomhed | ensom, ensomme, ensomhed, ensomheden | 3
Trivsel | trivsel, trives, trivslen | 3.50
Mobning | mobning, mobbet, mobbe | 7
Gamere | gamer, gamere, gaming | 9
Influencere | influencer, influencere | 11
TikTok | tiktok | 15
Efterskole | efterskole, efterskoler | 9
Menneskeskabt | menneskeskabt, menneskeskabte | 9
Maskiner | maskine, maskinen, maskiner, maskinerne | 8
Datacenter | datacenter, datacentre, datacentret, datacentrene | 21
`,
  'Natur og klima': `
Natur | natur, naturen, naturens | 1.90
Klima | klima, klimaet, klimaets, klimaforandringer, klimaforandringerne, klimaændringer, klimakrise, klimakrisen | 1.90
Havet | hav, havet, havets | 1.55
Jorden | jord, jorden, jordens | 2.2
Kloden | klode, kloden, klodens | 5
Skov | skov, skoven, skove | 4.50
Hunde | hund, hunde, hundene | 9
Vejr | vejr, vejret | 5.50
Varme | varme, varmen | 2.25
Sommer | sommer, sommeren, sommerens | 1.75
Forår | forår, foråret | 1.90
Efterår | efterår, efteråret | 2.50
Vinter | vinter, vinteren, vinterens | 2.50
Sne | sne, sneen | 6
Stjerner | stjerne, stjerner, stjernerne, stjernehimmel | 8
Månen | månen, måne, månens | 9
Jordskælv | jordskælv, jordskælvet, jordskælvene | 13.5
Bæredygtighed | bæredygtig, bæredygtige, bæredygtighed | 6
Grøn omstilling | grøn omstilling, grønne omstilling | 8
Fiskere | fisker, fiskere, fiskerne, fiskeri | 6
Problemulv | problemulv, problemulven, problemulve, problemulvene | 25
Hedebølge | hedebølge, hedebølgen, hedebølger | 8
Solformørkelse | solformørkelse, solformørkelsen | 12
Snestorm | snestorm, snestormen, snestorme | 20
`,
  'Nytår og ritualer': `
Nytår | nytår | 1.02
Nytårsaften | nytårsaften | 1.40
Nytårshilsen | nytårshilsen, nytårshilsener, nytårshilsner | 1.45
Nytårstale | nytårstale, nytårstalen | 1.90
Gud bevare Danmark | gud bevare danmark | 1.01
2026 | 2026 | 4
2027 | 2027 | 4
Jul | jul, julen, juleaften | 3
Nytårsforsæt | nytårsforsæt, nytårsforsætter | 8
Rådhusklokkerne | rådhusklokkerne, rådhusklokker | 6
Fyrværkeri | fyrværkeri, fyrværkeriet | 11
Beskyttelsesbriller | beskyttelsesbriller | 15
Champagne | champagne, champagnen | 35
Kransekage | kransekage, kransekagen | 25
Amalienborg | amalienborg | 5.50
Statsbesøg | statsbesøg, statsbesøget | 4
Sommertogt | sommertogt, sommertogtet, sommertogter | 7
Kongerunde | kongerunde, kongerunden | 15
Balkonen | balkon, balkonen | 9
Jubilæum | jubilæum, jubilæer, jubilæet | 8
Fødselsdag | fødselsdag, fødselsdage | 3
Søens folk | søens folk | 15
Sømænd | sømand, sømænd, søfolk, søfarende | 6
`,
  'Sport og folkefest': `
Royal Run | royal run | 1.6
Rekord | rekord, rekorden, rekorder, deltagerrekord | 7
Løbere | løbere, løberne | 4
Idræt | idræt, idrætten | 4.50
Sport | sport, sporten, sportsfolk | 3.50
Håndbold | håndbold, håndboldlandsholdet, håndbolden | 7
Landsholdet | landshold, landsholdet | 8
Guld | guld, guldet, guldmedalje, guldmedaljer, em-guld, ol-guld, vm-guld | 7
Sølv | sølv, sølvet, sølvmedalje | 15
Europamestre | europamester, europamestre, europamestrene, europamesterskabet | 9
Fodbold | fodbold, fodboldlandsholdet | 15
VM | vm, vm-guld | 13
OL | ol, vinter-ol, ol-guld | 8
Tour de France | tour de france | 25
Grøn trøje | grøn trøje, grønne trøje, pointtrøjen | 23
Vingegaard | vingegaard | 45
Gidsel | gidsel | 40
Musik | musik, musikken | 4
Dans | dans, danse, dansen, danser | 3.75
Sang | sang, sange, sangen, synge | 3.50
H.C. Andersen | h.c. andersen, hc andersen, h. c. andersen, h.c. andersens | 5
Roskilde Festival | roskilde festival | 25
Folkemødet | folkemøde, folkemødet | 30
Skøjter | skøjter, skøjteløb, skøjteløber | 30
Straffespark | straffespark, straffesparket | 60
`,
  'Ønsketænkning': `
Mors dreng | mors dreng | 50
Six seven | six seven, six-seven | 60
Aura | aura | 40
Fredagsøl | fredagsøl, fredagsøllen, fredagsøllet, fredagsøllene | 40
Kondisko | kondisko, kondiskoene | 25
GTA 6 | gta 6, gta vi, gta seks | 100
AGF | agf | 14
Novo Nordisk | novo nordisk, novo | 25
Slankekur | slankekur, slankekuren, slankekure | 60
Svinemælk | svinemælk, svinemælken | 100
Sardiner | sardin, sardiner, sardinerne | 75
Pokémon | pokémon, pokemon | 25
Elbil | elbil, elbiler | 12
Abdicere | abdicere, abdicerer, abdikation, abdicerede | 30
Kænguru | kænguru, kænguruen, kænguruer, kænguruerne | 30
Pingvin | pingvin, pingvinen, pingviner, pingvinerne | 50
Gravemaskine | gravemaskine, gravemaskinen, gravemaskiner | 30
Grise | gris, grise, grisen, grisene, svin, svinene, svinevalg, svinevalget | 30
Banke på | banke banke på, banke på | 50
Kladdehæfte | kladdehæfte, kladdehæftet, kladdehæfter, kladdehæfterne | 30
Sauna | sauna, saunaen, saunaer | 60
Toilet | toilet, toilettet, toiletter | 100
Vikinger | viking, vikinger, vikingerne | 23
Rundetårn | rundetårn, rundetaarn | 30
Flæskesteg | flæskesteg, flæskestegen | 50
MobilePay | mobilepay | 100
Larven fra helvede | larven fra helvede, larver fra helvede, egeprocessionsspinder, egeprocessionsspinderen | 100
Birthe Kjær | birthe kjær | 100
Skål | skål | 15
Kaffe | kaffe, kaffen | 15
Rensdyr | rensdyr, rensdyret, rensdyrene | 40
Benzinpriser | benzinpris, benzinpriser, benzinpriserne | 60
`,
};
const slug = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rows = t => t.trim().split('\n').map(l => l.split('|').map(x => x.trim()));
// Værdien følger oddsene, så det i snit kan betale sig nogenlunde lige godt at spille sikkert og at satse. Prøvet i simulering med syv slags spillere.
const VAERDI = [[1.3, 2], [1.75, 3], [2.4, 4], [3.5, 6], [5.5, 8], [8.5, 10], [13, 15], [22, 20], [45, 30], [Infinity, 50]];
const vaerdi = odds => VAERDI.find(([op]) => odds < op)[1];
export const VAERDIER = VAERDI.map(v => v[1]);
export const ANTAL = 10;
// Farven følger værdien: gul siger han nok, rød siger han måske, blå siger han næppe.
export const TYPER = { stjerne: 'Det siger han nok', raket: 'Det siger han måske', kanon: 'Det siger han næppe' };
export const slags = point => point <= 3 ? 'stjerne' : point < 15 ? 'raket' : 'kanon';
export const ORD = [];
for (const [cat, text] of Object.entries(RAW)) for (const [name, forms, odds] of rows(text))
  ORD.push({ id: slug(name), name, cat, forms: forms.split(',').map(f => f.trim()), point: vaerdi(Number(odds)), type: slags(vaerdi(Number(odds))) });
// Den lange liste: de sikreste øverst, de vildeste nederst.
const RISIKO = new Map(Object.values(RAW).flatMap(rows).map(([n, , o]) => [slug(n), Number(o)]));
export const LISTE = VAERDIER.map(point => ({ point, type: slags(point), ord: ORD.filter(m => m.point === point).sort((a, b) => RISIKO.get(a.id) - RISIKO.get(b.id)) }));
// Hylden øverst i listen: året, der gik, på tværs af værdierne. Id og en påmindelse. Kilder er noteret i docs/beslutninger.md.
export const AARET = [
  ['australien', 'Statsbesøget i marts'], ['hundeslaede', 'Kongen og Sirius i april'], ['maanen', 'Rundt om den i april'], ['brev', 'PostNord er holdt op'], ['menneskeskabt', 'Årets ord'], ['jordskaelv', 'Køge Bugt i maj'],
  ['agf', 'Mestre efter 40 år'], ['grise', 'Svinevalget'], ['gravemaskine', 'Kongen prøvede en'], ['banke-paa', 'Kongens vittighed'], ['pingvin', 'Trumps, i Grønland'], ['solformoerkelse', 'Den 12. august'],
];
export const BY_ID = new Map(ORD.map(m => [m.id, m]));
// Ord fra talerne i 2024 og 2025, slået op hos Danske Taler. Bruges kun til mærket "Sagt i …" og til øveafsløringen.
const SAID = {
  2024: 'modet, herhjemme, hunde, muligheder, balkonen, sygdom, polarisering, medmenneskelighed, uro, kloden, natur, stjerner, jorden, forbundne, mary, dronning mary, unge, sammen, mor, danmark, europa, frihed, dronning margrethe, kongeriget danmark, fred, sikkerhed, verden, glæder, håb, tilliden, samhørigheden, frivillighed, frivillige, børn, forældre, familie, sommer, nytår, nytårstale, folk, prins joachim, prinsesse marie, kronprinsen, grønland, færøerne, sydslesvig, mindretal, nordatlanten, ukraine, krigen, forsvaret, forsvar, beredskabet, politiet, nato, udsendte, norden, finland, sverige, mellemøsten, tryghed, stolte, taknemmelig, styrke, kærlighed, arbejde, hverdag, dagligdagen, generationer, omsorg, ungdommen, nytårsaften, løbe, royal run, forpligtet, tradition, havet, gud bevare danmark',
  2025: 'modet, hjertet, herhjemme, selvstændighed, løberuter, muligheder, europamestre, trusler, trøst, frygt, pligt, varme, arbejde, mary, dronning mary, kronprinsen, isabella, josephine, far, krig, fred, frihed, ukrainerne, forsvar, forsvaret, beredskabet, politiet, nato, allierede, udsendte, værnepligt, værnepligtige, droner, sikkerhed, suverænitet, europa, finland, letland, grønland, grønlænderne, færøerne, arktis, østersøregionen, kongeriget danmark, dannebrog, danmark, sammen, glæde, sorger, taknemmelighed, stolte, mod, styrke, ansvar, forpligtet, respekt, tillid, fællesskabet, samhørighed, gæstfrihed, trygge, usikkerhed, utryghed, uro, familie, forældre, børn, generationer, hverdag, folk, besættelse, håndværk, historie, unge, hav, jorden, foråret, vinterens, nytår, nytårshilsen, verden, kunsten, løbe, danse, gud bevare danmark',
};
for (const m of ORD) m.said = Object.keys(SAID).filter(y => { const w = SAID[y].split(', '); return m.forms.some(f => w.includes(f)); });
export const PLADSER = 40;
export const LOCK = '2026-12-31T17:00:00Z';
export const OPLAES = 600000; // Bordets tale læses op de sidste ti minutter.
/** Krig, sygdom, døde og ulykker. De giver point som alle andre, men uden skål og papir, og helst ikke som det, en gæst satser på. */
const ALVOR = 'Far, Svigerfar, Kong Harald, Prins Henrik, Krig, Ukraine, Soldater, Veteraner, Udsendte, Hybridkrig, Trusler, Cyberangreb, Våben, Våbenhvile, Gaza, Israel, Iran, Mellemøsten, Kyiv, Rusland, Sikkerhedsrådet, Gidsel, Jordskælv, Usikkerhed, Utryghed, Uro, Sorg, Savn, Trøst, Frygt, Sygdom, Antisemitisme, Flygtninge, Ensomhed, Mobning'.split(', ');
for (const n of ALVOR) BY_ID.get(slug(n)).alvor = true;
