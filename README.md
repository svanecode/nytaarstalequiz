# Nytårstalequiz

Selskabsleg til kongens nytårstale 31. december 2026 kl. 18.00. Hver gæst pakker ti ord som fyrværkeri. Siger kongen ordet, ryger det til vejrs på telefonen.

| Side | Adresse | Adgang |
|---|---|---|
| Spil | `/`, eller `/?b=KODE` til et bestemt bord | Alle |
| Fælles skærm, valgfri | `/tv`, eller `/tv?b=KODE` | Alle med bordkoden |
| Øvefinale | `/tv?demo` | Alle, bruger talen fra 2025 |
| Studiet | `/studie` | `HOST_PIN`, mindst 10 tegn |

## Nytårsaften i studiet

Brug Chrome på en computer. Prøv det hele dagen før med talen fra 2025: Før kl. 18.00 vises fundne ord kun i studiet.

1. **Kl. 17.50:** Åbn `/studie` og udsendelsen i hver sit vindue. Slå undertekster til i udsendelsen, helst i fuld skærm. Tryk Lyt til en fane, vælg udsendelsen, og slå lyd fra fanen til. Teksten skal begynde at løbe i begge felter. Lad musen være væk fra udsendelsen, for afspillerens knapper dækker underteksterne.
2. **Når kongen begynder:** Tryk Kongen taler nu. Alt før det tæller ikke, så værtens snak giver ingen point.
3. **Undervejs:** Tryk på et ord for at tilføje eller fjerne det. Går lyden ned, kan hele spillet køres sådan.
4. **Når han er færdig:** Tryk Kongen er færdig.
5. **Afgør:** Indsæt den skrevne tale fra kongehuset.dk, tryk Sammenlign, gennemse, og tryk Afgør. Er teksten forsinket, gælder ordene fra lytningen. Resultatet kan trækkes tilbage.

### Underteksterne

Studiet læser også underteksterne i den fane, du deler. Det sker på din egen computer, og billedet sendes ingen steder hen. Et ord skal ses i to aflæsninger, før det tæller. Lyd og undertekster lægger ord i samme kø og virker uafhængigt af hinanden, så det ene kan falde ud, uden at det andet stopper.

- **Uden ELEVENLABS_API_KEY** giver en delt fane kun underteksterne.
- **Kommer teksten før talen,** så skriv ventetiden i sekunder i studiet. Ellers lad feltet stå på 0.
- **Driller det,** så fjern fluebenet. Lyden kører videre.

## Med og uden fælles skærm

- **Uden:** Telefonerne klarer det hele. Efter talen trykker alle Åbn resultatet, helst samtidig. Kassen gøres op ord for ord, vinderens telefon bliver et skilt, og den med flest fusere får talen på sin.
- **Med:** Åbn `/tv` på skærmen, og tast bordkoden. Fra da af venter bordets telefoner med resultatet, til finalen har vist vinderen. Det sker kun ved et vindue på mindst 800 punkter, så en telefon på siden ikke tæller. Gæster kan altid vælge at se resultatet på telefonen, og bordet kan slå skærmen fra igen.
- **Hver for sig:** Alle sidder ved samme bord via linket. Den, der ser talen et andet sted, kan stille sin egen forsinkelse.

## Regler

- 5 stjernekastere til 1 point, 3 raketter til 3 og 2 kanonslag til 10.
- Kun hele ord i de viste former tæller. »NATO-landene« er ikke »NATO«.
- Den med flest fusere holder talen, dog aldrig vinderen. Ved lighed: færrest point, derefter den, der kom sidst.
- Er billedet bagud, kan bordet forsinke sit fyrværkeri med op til 120 sekunder.

Ordene står i `public/ord.js`, ét pr. linje. Tallet yderst er odds fra bookmakerne eller et skøn og afgør kun ordets type. Ret ikke et ords navn, når folk har pakket.

## Opsætning

| Variabel | Krav | Til |
|---|---|---|
| `DATABASE_URL` | Ja | Postgres. Kør `server/schema.sql` først |
| `HOST_PIN` | Ja, mindst 10 tegn | Studiet. Ti forkerte forsøg spærrer adressen i et kvarter |
| `ELEVENLABS_API_KEY` | Til god genkendelse | Scribe v3 Live. Uden nøgle bruges Chromes egen genkendelse med mikrofon |
| `KONTAKT` | Bør sættes | Kontaktadresse i sidefoden |
| `LOCK_AT` | Nej | Flytter lukketiden. Telefonernes tekster siger stadig kl. 18.00 |

Et skub til `main` går direkte i drift på Vercel. Andre grene giver kun en forhåndsvisning. En ændret variabel virker først efter et nyt byg. Alle navne og ord slettes 1. februar 2027 af et dagligt job (`/api/oprydning`). Gæster kan også slette sig selv.

## Teknik

Statiske sider, én funktion og Postgres. Telefonen er `app.js`, `kasse.js`, `telefonhimmel.js` og `streg.js`, som er alfabetet, stjernekasteren skriver med. Den fælles skærm er `tv.js`, `gade.js`, `finale.js` og `lyd.js`. Studiets browser sender lyden direkte til ElevenLabs med en engangsnøgle og sender kun fundne ord til serveren. Underteksterne findes af `maske.js` og `undertekst-worker.js` og læses af Tesseract.js 7.0.0 med dansk sprogfil. Alt ligger i `public/ocr` og er under Apache 2.0 eller MIT. Kun den mappe må køre WebAssembly efter reglerne i `vercel.json`. Telefonerne henter status hvert tredje sekund under talen. Svaret er ens for alle og mellemlagres, og hver telefon regner selv point og landsplacering ud. Forbindelsen til databasen er krypteret, men certifikatet kontrolleres ikke (`sslmode=no-verify`).

`DATABASE_URL=… npm start`, `npm test` og `npm run test:browser`. Testene sletter tabellerne i den database, de får, så brug aldrig driftsdatabasen. Browsertesten kræver Playwright. Den efterligner lydtjenesten og den delte fane og siger derfor intet om, hvor godt studiet hører dansk eller læser DR's rigtige undertekster.
