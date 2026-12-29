// Ordene og oddsene. Ét ord pr. linje: Navn | former, der tæller | odds
// Former adskilles af komma. Uden former tæller kun navnet selv. Store og små bogstaver er ligegyldige.
// Odds er sat 29. december 2026 ud fra bookmakernes odds, talerne i 2024 og 2025 og årets begivenheder. Se README.
const RAW = {
  'Kongefamilien': `
Dronning Mary | dronning mary | 1.10
Mary | mary | 1.03
Dronning Margrethe | dronning margrethe | 1.65
Kronprinsen | kronprinsen | 1.20
Christian | christian | 1.50
Isabella | isabella | 1.30
Vincent | vincent | 2.50
Josephine | josephine | 2.50
Tvillingerne | tvillingerne, tvillinger | 3.50
Konfirmation | konfirmation, konfirmationen, konfirmeret, konfirmationer | 2.75
Student | student, studenter, studenten, studenterhue | 2.75
Prins Joachim | prins joachim | 1.90
Prinsesse Marie | prinsesse marie | 2.25
Prinsesse Benedikte | prinsesse benedikte | 7
Mor | mor | 1.80
Far | far | 2.50
Bror | bror | 3
Børnebørn | børnebørn | 3.50
Svigerfar | svigerfar, svigerfars | 6
Kong Harald | kong harald, harald | 5
Kongehuset | kongehus, kongehuset | 4
Kongeskibet | kongeskibet | 4
Tronen | tronen, trone | 12
Grev Nikolai | nikolai | 25
Grev Felix | felix | 20
Komtesse Athena | athena | 60
`,
  'Rigsfællesskabet': `
Grønland | grønland, grønlands | 1.06
Grønlændere | grønlænder, grønlændere, grønlænderne, grønlændernes | 1.60
Færøerne | færøerne, færøernes | 1.05
Rigsfællesskabet | rigsfællesskab, rigsfællesskabet | 1.80
Kongeriget Danmark | kongeriget danmark, kongeriget danmarks | 1.70
Sydslesvig | sydslesvig | 1.65
Mindretal | mindretal, mindretallet | 1.70
Nordatlanten | nordatlanten | 3
Arktis | arktis, arktisk, arktiske | 1.60
Nuuk | nuuk | 3
Kaffemik | kaffemik | 15
Isbjørn | isbjørn, isbjørne, isbjørnen | 20
Siriuspatruljen | siriuspatruljen, sirius | 4
Dannebrog | dannebrog | 3.25
Selvstyre | selvstyre, selvstyret, selvbestemmelse | 5
Bornholm | bornholm | 12
Jylland | jylland | 10
Aarhus | aarhus, århus | 10
Lystrup | lystrup | 100
Sønderjylland | sønderjylland | 9
`,
  'Krig og sikkerhed': `
Krig | krig, krigen, krige | 1.05
Fred | fred, freden | 1.15
Frihed | frihed, friheden | 1.35
Ukraine | ukraine, ukrainerne, ukrainere, ukrainske, ukraines | 1.08
Forsvaret | forsvaret | 1.12
Forsvar | forsvar | 1.25
Sikkerhed | sikkerhed, sikkerheden | 1.50
Beredskab | beredskab, beredskabet | 1.20
Udsendte | udsendte | 1.12
Soldater | soldat, soldater, soldaterne | 1.40
Politiet | politi, politiet | 1.30
NATO | nato | 1.75
Allierede | allierede | 2.50
Værnepligt | værnepligt, værnepligten | 2
Værnepligtige | værnepligtige | 1.65
Hybridkrig | hybridkrig, hybridkrigen | 3
Droner | drone, droner, dronerne | 3.50
Trusler | trussel, truslen, trusler, truslerne | 2.75
Cyberangreb | cyberangreb, hackerangreb | 4.50
Hjemmeværnet | hjemmeværnet | 7
Zelenskyj | zelenskyj, zelensky | 2.75
Rusland | rusland, russiske, russisk | 4
Putin | putin | 25
Våben | våben | 9
Besættelse | besættelse, besættelsen | 10
Prepper | prepper, preppe, prepping | 10
Suverænitet | suverænitet, suveræniteten | 4
`,
  'Verden omkring os': `
Verden | verden | 1.06
Europa | europa, europas | 1.08
Norden | norden, nordiske, nordisk | 1.85
Australien | australien, australiens, australske, australsk | 1.20
Tasmanien | tasmanien | 3
Litauen | litauen | 2.75
Estland | estland | 3.50
Letland | letland | 5
Finland | finland | 6
Norge | norge, norges, norske, nordmænd, nordmændene | 2.25
Sverige | sverige | 9
Island | island | 15
Østersøen | østersøen, østersøregionen, østersølandene | 1.60
Mellemøsten | mellemøsten | 2.25
Gaza | gaza | 8
Israel | israel | 4
Iran | iran | 3
USA | usa | 4.50
Amerikanske | amerikansk, amerikanske, amerikanerne | 4
Trump | trump | 12
EU | eu | 3
Tyskland | tyskland | 10
Frankrig | frankrig | 4
Polen | polen | 4.50
Kina | kina | 5
FN | fn | 6
Told | told, toldkrig | 12
Kyiv | kyiv, kyjiv, kiev | 12
Stormagter | stormagt, stormagter, stormagterne | 5.50
`,
  'Følelser og værdier': `
Sammen | sammen | 1.02
Glæde | glæde, glæder, glæden | 1.06
Taknemmelighed | taknemmelig, taknemmelige, taknemmelighed, taknemlig, taknemlighed | 1.35
Stolthed | stolt, stolte, stolthed | 1.20
Håb | håb, håbet | 1.40
Mod | mod, modet | 1.05
Styrke | styrke, styrken | 1.40
Kærlighed | kærlighed, kærligheden | 1.90
Ansvar | ansvar, ansvaret | 1.65
Pligt | pligt, pligten, pligter | 1.90
Forpligtet | forpligtet, forpligtede | 1.75
Forbundne | forbundne, forbundet | 2.25
Respekt | respekt, respekten | 2.40
Tillid | tillid, tilliden | 1.90
Fællesskab | fællesskab, fællesskabet, fællesskaber | 1.45
Samhørighed | samhørighed, samhørigheden | 2.75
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
Fordragelighed | fordragelighed, fordragelige | 3
Tvivl | tvivl, tvivlen | 4
Humor | humor, humoren | 7
Hygge | hygge, hyggen, hyggelig | 7
`,
  'Samfund og hverdag': `
Folket | folk, folket | 1.05
Børn | børn, børnene, børns | 1.10
Forældre | forældre, forældrene | 1.35
Familie | familie, familien, familier | 1.04
Generationer | generation, generationer, generationen | 1.55
Ældre | ældre | 2.25
Hverdag | hverdag, hverdagen | 1.90
Dagligdag | dagligdag, dagligdagen | 2.50
Arbejde | arbejde, arbejdet | 1.45
Demokrati | demokrati, demokratiet, demokratiske, demokratisk | 2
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
Landmænd | landmand, landmænd, landmændene, landbrug, landbruget | 8
Økonomi | økonomi, økonomien, økonomisk, økonomiske | 3.75
Kultur | kultur, kulturen | 3.50
Kunst | kunst, kunsten, kunstnere | 3
Historie | historie, historien, historier | 2
Traditioner | tradition, traditionen, traditioner, traditionerne | 1.75
Kirken | kirke, kirken, kirker | 6
Tro | tro, troen | 1.60
Polarisering | polarisering, polariseret | 5
Antisemitisme | antisemitisme, jøder, jødiske | 4.50
Flygtninge | flygtning, flygtninge | 5
Pension | pension, pensionister | 7
`,
  'Unge og skærme': `
Unge | unge | 1.12
Ungdommen | ungdom, ungdommen | 2
Kunstig intelligens | kunstig intelligens | 2.10
AI | ai | 4
Teknologi | teknologi, teknologien, teknologier, teknologiske | 2.75
Digital | digital, digitale, digitalt | 2.50
Sociale medier | sociale medier | 2.75
Skærm | skærm, skærme, skærmen, skærmene | 3
Telefon | telefon, telefonen, telefoner, mobil, mobilen | 5
Algoritmer | algoritme, algoritmer, algoritmerne | 7
Ensomhed | ensom, ensomme, ensomhed, ensomheden | 3
Mistrivsel | mistrivsel, mistrives | 4.50
Trivsel | trivsel, trives | 3.50
Mobning | mobning, mobbet, mobbe | 7
Gamere | gamer, gamere, gaming | 3.50
Influencere | influencer, influencere | 11
ChatGPT | chatgpt | 12
TikTok | tiktok | 15
Deepfake | deepfake, deepfakes | 40
Efterskole | efterskole, efterskoler | 9
`,
  'Natur og klima': `
Natur | natur, naturen, naturens | 1.90
Klima | klima, klimaet | 1.90
Klimaforandringer | klimaforandringer, klimaforandringerne, klimaændringer | 3.50
Havet | hav, havet, havets | 1.55
Jorden | jord, jorden, jordens | 2.50
Kloden | klode, kloden, klodens | 5
Skov | skov, skoven, skove | 4.50
Vejr | vejr, vejret | 5.50
Varme | varme, varmen | 2.25
Sommer | sommer, sommeren, sommerens | 1.75
Forår | forår, foråret | 1.90
Efterår | efterår, efteråret | 2.50
Vinter | vinter, vinteren, vinterens | 2.50
Sne | sne, sneen | 6
Stjerner | stjerne, stjerner, stjernerne, stjernehimmel | 8
Bæredygtighed | bæredygtig, bæredygtige, bæredygtighed | 6
Grøn omstilling | grøn omstilling, grønne omstilling | 8
Fiskere | fisker, fiskere, fiskerne, fiskeri | 6
Problemulv | ulv, ulve, ulven, ulvene, problemulv | 25
`,
  'Nytår og ritualer': `
Nytår | nytår | 1.02
Nytårsaften | nytårsaften | 1.40
Nytårshilsen | nytårshilsen, nytårshilsener | 1.45
Nytårstale | nytårstale, nytårstalen | 1.90
Gud bevare Danmark | gud bevare danmark | 1.01
2026 | 2026 | 1.60
2027 | 2027 | 1.65
Jul | jul, julen, juleaften | 3
Nytårsforsæt | nytårsforsæt, nytårsforsætter | 8
Rådhusklokkerne | rådhusklokkerne, rådhusklokker | 6
Fyrværkeri | fyrværkeri, fyrværkeriet, raketter | 11
Beskyttelsesbriller | beskyttelsesbriller | 15
Champagne | champagne, champagnen, bobler | 35
Kransekage | kransekage, kransekagen | 25
Amalienborg | amalienborg | 5.50
Balkonen | balkon, balkonen | 9
Jubilæum | jubilæum, jubilæer, jubilæet | 8
Fødselsdag | fødselsdag, fødselsdage | 3
Søens folk | søens folk | 15
Sømænd | sømand, sømænd, søfolk, søfarende | 6
`,
  'Sport og folkefest': `
Royal Run | royal run | 1.45
Løb | løb, løbe, løber, løbere | 1.65
Idræt | idræt, idrætten | 4.50
Sport | sport, sporten, sportsfolk | 3.50
Håndbold | håndbold, håndboldlandsholdet, herrelandsholdet | 7
Landsholdet | landshold, landsholdet | 8
Guld | guld, guldet, guldmedalje | 7
Fodbold | fodbold, fodboldlandsholdet | 15
VM | vm | 13
OL | ol | 8
Tour de France | tour de france | 25
Vingegaard | vingegaard | 45
Gidsel | gidsel | 40
Alle elsker Rasmus | alle elsker rasmus, rasmus | 40
Musik | musik, musikken | 4
Dans | dans, danse, dansen, danser | 3.75
Sang | sang, sange, sangen, synge | 3.50
H.C. Andersen | h.c. andersen, hc andersen, h. c. andersen | 5
Roskilde Festival | roskilde festival, smukfest | 25
Folkemødet | folkemøde, folkemødet | 30
`,
  'Ønsketænkning': `
Mors dreng | mors dreng | 50
Six seven | six seven, 6-7, seks syv, 67 | 60
Skibidi | skibidi | 100
Rizz | rizz | 100
Aura | aura | 40
Cooked | cooked | 100
Woke | woke | 80
Fredagsøl | fredagsøl, øl | 40
Kondisko | kondisko, kondiskoene, løbesko, løbeskoene | 25
Den store bagedyst | den store bagedyst, bagedyst | 60
GTA VI | gta vi, gta 6, gta | 100
FCK | fck, fc københavn | 100
AGF | agf | 25
Brøndby | brøndby | 100
Bitcoin | bitcoin | 20
Krypto | krypto, kryptovaluta | 12
Novo Nordisk | novo nordisk, novo | 25
Slankekur | slankekur, wegovy, ozempic | 60
Svinemælk | svinemælk | 100
Dåsemakrel | dåsemakrel, makrel | 75
Padel | padel | 75
Dolly Parton | dolly parton | 80
Pokémon | pokémon, pokemon | 25
Labubu | labubu, labubuer | 100
37 grader | 37 grader | 20
Leverpostej | leverpostej | 60
Elbil | elbil, elbiler | 12
Kisser | kisser | 75
Abdicere | abdicere, abdicerer, abdikation, abdicerede | 30
Vibecoding | vibecoding, vibe-coding, vibekodning | 100
`,
};
const slug = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rows = t => t.trim().split('\n').map(l => l.split('|').map(x => x.trim()));
// Odds afgør kun, hvilken slags fyrværkeri et ord er. Spillerne ser aldrig tallet.
export const TYPER = {
  stjerne: { navn: 'Stjernekaster', flere: 'stjernekastere', antal: 5, point: 1, om: 'Næsten sikre ord.' },
  raket: { navn: 'Raket', flere: 'raketter', antal: 3, point: 3, om: 'Det kunne han godt finde på.' },
  kanon: { navn: 'Kanonslag', flere: 'kanonslag', antal: 2, point: 10, om: 'Det siger han aldrig. Medmindre.' },
};
const type = odds => odds <= 1.7 ? 'stjerne' : odds < 10 ? 'raket' : 'kanon';
export const ORD = [];
for (const [cat, text] of Object.entries(RAW)) for (const [name, forms, odds] of rows(text))
  ORD.push({ id: slug(name), name, cat, forms: forms.split(',').map(f => f.trim()), type: type(Number(odds)) });
export const BY_ID = new Map(ORD.map(m => [m.id, m]));
// De udvalgte vises først. Resten findes under "Find flere ord". Cirka halvdelen af raketterne blev sagt i hver af talerne i 2024 og 2025. Resten er årets emner.
export const UDVALGT = {
  stjerne: 'Dronning Mary, Isabella, Dronning Margrethe, Grønland, Færøerne, Ukraine, Krig, Fred, Familie, Børn, Unge, Sammen, Verden, Royal Run',
  raket: 'NATO, Finland, Hverdag, Mor, Far, Droner, Dannebrog, Prinsesse Marie, Sommer, Kærlighed, Kunstig intelligens, Konfirmation, Kong Harald, Tasmanien',
  kanon: 'Mors dreng, Tronen, Svinemælk, Aarhus, Dåsemakrel, Bornholm, Kransekage, Folketingsvalg, AGF, Fodbold, Skibidi, Fyrværkeri, Dolly Parton, Søens folk', // Halvt tænkelige, halvt til grin.
};
for (const [t, navne] of Object.entries(UDVALGT)) UDVALGT[t] = navne.split(', ').map(slug);
// Ord fra talerne i 2024 og 2025, slået op hos Danske Taler. Bruges kun til mærket "Sagt i …" og til øveafsløringen.
const SAID = {
  2024: 'modet, balkonen, sygdom, polarisering, medmenneskelighed, uro, kloden, natur, stjerner, jorden, forbundne, mary, dronning mary, unge, sammen, mor, danmark, europa, frihed, dronning margrethe, kongeriget danmark, fred, sikkerhed, verden, glæder, håb, tilliden, samhørigheden, frivillighed, frivillige, børn, forældre, familie, sommer, nytår, nytårstale, folk, prins joachim, prinsesse marie, kronprinsen, grønland, færøerne, sydslesvig, mindretal, nordatlanten, ukraine, krigen, forsvaret, forsvar, beredskabet, politiet, nato, udsendte, norden, finland, sverige, mellemøsten, tryghed, stolte, taknemmelig, styrke, kærlighed, arbejde, hverdag, dagligdagen, generationer, omsorg, ungdommen, nytårsaften, løbe, royal run, forpligtet, tradition, havet, gud bevare danmark',
  2025: 'trusler, trøst, frygt, pligt, varme, arbejde, mary, dronning mary, kronprinsen, isabella, josephine, far, krig, fred, frihed, ukrainerne, forsvar, forsvaret, beredskabet, politiet, nato, allierede, udsendte, værnepligt, værnepligtige, droner, sikkerhed, suverænitet, europa, finland, letland, grønland, grønlænderne, færøerne, arktis, østersøregionen, kongeriget danmark, dannebrog, danmark, sammen, glæde, sorger, taknemmelighed, stolte, mod, styrke, ansvar, forpligtet, respekt, tillid, fællesskabet, samhørighed, gæstfrihed, trygge, usikkerhed, utryghed, uro, familie, forældre, børn, generationer, hverdag, folk, besættelse, håndværk, historie, unge, hav, jorden, foråret, vinterens, nytår, nytårshilsen, verden, kunsten, løbe, danse, gud bevare danmark',
};
for (const m of ORD) m.said = Object.keys(SAID).filter(y => { const w = SAID[y].split(', '); return m.forms.some(f => w.includes(f)); });
export const PLADSER = 40;
export const LOCK = '2026-12-31T17:00:00Z';
