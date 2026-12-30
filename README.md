# Nytårstalequiz

Selskabsleg til kongens nytårstale 31. december 2026 kl. 18.00. Hver gæst vælger ti ord. Siger kongen et af dem, ruller det ud af munden på ham på telefonen, og gæsten får point. Flest point vinder.

| Side | Adresse | Adgang |
|---|---|---|
| Spil | `/`, eller `/?b=KODE` til et bestemt bord | Alle |
| Fælles skærm, valgfri | `/tv`, eller `/tv?b=KODE` | Alle med bordkoden |
| Øvefinale | `/tv?demo` | Alle, bruger talen fra 2025 |
| Studiet | `/studie` | `HOST_PIN`, mindst 10 tegn |
| Test af genkendelsen | `/test` | Samme kode som studiet |

## Nytårsaften i studiet

Brug Chrome på en computer, der ikke går i dvale. Tre ting kræver en hånd: at dele fanen, at trykke Kongen taler nu, når han begynder, og at trykke Afgør.

1. **Kl. 17.50:** Åbn `/studie` og udsendelsen i hvert sit vindue ved siden af hinanden. Tryk Lyt til en fane, vælg udsendelsen, og slå lyd fra fanen til. Teksten skal begynde at løbe. Før kl. 18.00 bliver intet sendt ud.
2. **Kongen begynder:** Tryk Kongen taler nu. Studiet starter aldrig selv, og intet tæller, før du trykker. Tryk først efter kl. 18.00, for dér begynder studiet forfra. Trykkede du for sent, så vælg den rigtige linje under Begyndte kongen et andet sted.
3. **Undervejs:** Tryk på et ord for at tage det af. Søg for at tilføje et. Trykkede du for tidligt, så tryk Det var ikke kongen endnu, eller vælg den rigtige linje under Begyndte kongen et andet sted. Ord, der kun blev sagt før, tages af igen.
4. **Kongen slutter:** Studiet stopper selv ved »Gud bevare Danmark«, dog tidligst tre minutter efter starten, og du kan altid trykke Kongen er færdig. Nationalsangen og værten tæller ikke med. Siger han det ikke, stopper det efter 40 sekunder uden ord. Tog det fejl, så tryk Han taler stadig. Intet er tabt.
5. **Afgør:** Kig ordene igennem, og tryk Afgør nu. Resultatet skal ud inden for et minut. Den skrevne tale er kun reserve, hvis lytningen svigtede: Åbn Virkede lytningen ikke, og hent den, eller kopiér den ind. Resultatet kan trækkes tilbage.

**Øvelse før kl. 18:** Del en fane med en hvilken som helst dansk tale. Start, ord og stop virker som på aftenen, men intet sendes ud, og intet kan afgøres. Tryk Øv igen for at begynde forfra. Kl. 18 nulstiller studiet sig selv.

**Svigter lydtjenesten:** Tryk Stop lytningen og så Reserve: lyt med Chrome, og del den samme fane. Studiet fortsætter midt i talen, og ordene bliver stående. Chromes genkendelse er gratis og bruger ikke kvoten hos ElevenLabs.

**Prøv genkendelsen:** `/test` har samme kode som studiet. Vælg en nytårstale fra 2018 til 2025, og afspil den i en fane. Siden sammenligner ElevenLabs og Chrome med den skrevne tale på samme lyd. Den kan ikke sende noget ud.

**Virker lytningen slet ikke:** Tryk Afgør uden at lytte efter kl. 18. Hent så den skrevne tale, eller kopiér den ind.

**Går computeren ned:** Åbn `/studie` på en anden. Den fortsætter midt i talen.

## Med og uden fælles skærm

- **Uden:** Telefonerne klarer det hele. Efter talen trykker alle Åbn resultatet, helst samtidig. Ordene tælles op ét for ét, lige længe på alle telefoner, og til sidst bliver vinderen et skilt på dem alle.
- **Med:** Åbn `/tv` på skærmen, og tast bordkoden. Fra da af venter bordets telefoner med resultatet, til finalen har vist vinderen. Det sker kun ved et vindue på mindst 800 punkter, så en telefon på siden ikke tæller. Gæster kan altid vælge at se resultatet på telefonen, og bordet kan slå skærmen fra igen.
- **Alene:** Vælg Spil alene mod Danmark. Når talen er afgjort, siger kongen ens placering i hele landet. Landet er kun tal, aldrig navne.
- **Hver for sig:** Alle sidder ved samme bord via linket. Den, der ser talen et andet sted, kan stille sin egen forsinkelse.

**Med ét tv:** Vis spillet før talen, skift til kongen kl. 18, og skift tilbage bagefter. `/tv` åbnes på en computer, der er koblet til tv'et, eller i tv'ets egen browser. Telefonen forklarer det under Vis det på tv'et.

## Kuponen

Gæstens ti ord er en kupon. Det dyreste ord er det, gæsten satser på, og kongen siger det på telefonen. Fra kl. 17.50 til 18 viser telefonerne og den fælles skærm ét ord fra hver gæst, der har valgt ti. Resten er hemmeligt til kl. 18.

## Regler

- Man vælger ti ord helt frit fra én lang liste. Hvert ord har en værdi fra 2 til 50 point. Jo mindre sandsynligt, jo flere point.
- Farven følger værdien: 2 til 3 point siger han nok (`stjerne`), 4 til 10 måske (`raket`), 15 til 50 næppe (`kanon`).
- Kun hele ord i de viste former tæller. »NATO-landene« er ikke »NATO«. Beslægtede ord tæller ikke, og et ord inde i et længere navn gør heller ikke: »Novo Nordisk« er ikke »nordisk«.
- Ord om krig, sygdom, døde og ulykker giver point uden skål og papir. De er mærket `ALVOR` i `ord.js`.
- Flest point vinder. Står flere lige, deler de sejren.
- Er billedet bagud, kan bordet forsinke ordene og resultatet med op til 120 sekunder.

Ordene står i `public/ord.js`, ét pr. linje. Tallet yderst er odds fra bookmakerne eller et skøn og afgør ordets værdi efter trappen `VAERDI` samme sted. Ret odds for at ændre en værdi, men ret hverken navn eller værdi, når folk har valgt. `public/kupon.js` finder det ord, gæsten satser på, og springer ord om krig, sygdom og døde over, hvis der er andre.

## Opsætning

| Variabel | Krav | Til |
|---|---|---|
| `DATABASE_URL` | Ja | Postgres. Kør `server/schema.sql` først |
| `HOST_PIN` | Ja, mindst 10 tegn | Studiet. Ti forkerte forsøg spærrer adressen i et kvarter |
| `ELEVENLABS_API_KEY` | Til god genkendelse | Scribe v3 Live. Uden nøgle bruges Chromes egen genkendelse med mikrofon |
| `LOCK_AT` | Nej | Flytter lukketiden. Telefonernes tekster siger stadig kl. 18.00 |

Et skub til `main` går direkte i drift på Vercel. Andre grene giver kun en forhåndsvisning. En ændret variabel virker først efter et nyt byg. Alle navne og ord slettes 1. februar 2027 af et dagligt job (`/api/oprydning`). Gæster kan også slette sig selv.

Folk skriver til os på `/kontakt` og får en kode, som de henter svaret med. Læs og besvar beskeder på `/kontakt#svar` med studiekoden. Der kommer ingen mail, så kig selv efter. Beskeder slettes 1. marts 2027.

Gæsternes sider findes på dansk og engelsk. Knappen »English« øverst skifter, og `/?lang=en` åbner siden på engelsk. Dansk er siden selv, og engelsk er et lag ovenpå i `engelsk.js`, hvor hver dansk tekst har en linje. Retter du en dansk tekst, så ret linjen dér, og kør `npm run test:engelsk`, som finder det, der er glemt. `/studie` og `/tal` er kun på dansk.

Google finder siden gennem `robots.txt` og `sitemap.xml`. `/tv`, `/studie` og `/tal` er holdt ude med `noindex`.

Se tallene på `/tal` med studiekoden: åbninger, kilder, landsdele, byer, enheder, gæster, borde og ord. Tabellen `maal` rummer kun tællere. Del et link som `/?fra=reddit`, hvis du vil kende kilden, selv om appen skjuler den. Tallene slettes 1. februar 2027.

## Teknik

Statiske sider, én funktion og Postgres. Telefonen er `app.js`, `konge.js`, som tegner kongen og båndet med ordet, og `papir.js`, som er konfettien. Den fælles skærm er `tv.js`, `finale.js` og `lyd.js` og bruger samme konge. Studiets browser sender lyden direkte til ElevenLabs med en engangsnøgle og sender kun fundne ord og sendetiden til serveren. `sendetid.js` holder styr på, hvornår kongen taler, og `server/tale.js` henter den skrevne tale. Telefonerne henter status hvert tredje sekund under talen. Svaret er ens for alle og mellemlagres, og hver telefon regner selv point og landsplacering ud. Forbindelsen til databasen er krypteret, men certifikatet kontrolleres ikke (`sslmode=no-verify`).

`DATABASE_URL=… npm start`, `npm test`, `npm run test:browser` og `npm run test:engelsk`. Testene sletter tabellerne i den database, de får, så brug aldrig driftsdatabasen. Browsertesten efterligner lydtjenesten og siger derfor intet om, hvor godt den hører dansk.
