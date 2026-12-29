# Hofbookmakeren

Betting med legedaler på kongens nytårstale 31. december 2026 kl. 18.00. Ét link, alle kan spille med, og hvert selskab har sit eget bord.

| Side | Adresse | Adgang |
|---|---|---|
| Spil | `/`, eller `/?b=KODE` til et bestemt bord | Alle |
| Tv | `/tv?b=KODE` | Alle med bordkoden |
| Øveafsløring | `/tv?demo` | Alle, bruger talen fra 2025 |
| Afgør spillet | `/afgoer` | `HOST_PIN` i Vercel |

## Nytårsaften

1. Kl. 18.00 lukker serveren selv for nye bud, og bordets kuponer åbnes.
2. Når den skrevne tale ligger på kongehuset.dk, åbnes `/afgoer`. Indsæt talen, gennemse listen, og tryk Afgør. Er teksten forsinket, kan ordene krydses af i hånden.
3. Tryk Start afsløringen på tv-siden.

Et resultat kan trækkes tilbage eller afgøres igen fra samme side.

## Regler

- 1.000 daler, 50 til 250 pr. ord. Udbetaling = indsats x odds, afrundet pr. ord. Ubrugte daler er tabt.
- Kun hele ord i de viste former tæller. »NATO-landene« er ikke »NATO«.
- Delt sidsteplads: færrest rigtige ord, derefter den, der kom sidst til bordet.

## Odds

Ord og odds står i `public/markets.js`, ét ord pr. linje. De er faste og sat i hånden 29. december 2026 ud fra:

- Bookmakernes odds, samlet hos odds.dk, 7.dk, spilxperten.com, monetosbetting.dk og unibet.dk. Ligger de spredt, er et tal imellem valgt.
- Talerne i 2024 og 2025 fra dansketaler.dk. Bookmakerne tæller oftest kun én form. Vi tæller flere, så de odds er sat ned.
- Året 2026: besøg i Grønland, Litauen og Australien, konfirmation, Isabellas studentereksamen og værnepligt, dødsfald i familie og kreds, folketingsvalg og EM-guld i håndbold.

Ord uden odds hos bookmakerne er skøn. Ret ikke et ords navn eller fjern det, når folk har spillet, for kuponerne henviser til navnet. Et ændret odds gælder også for bud, der allerede er sat.

## Teknik

Statiske sider, én funktion (`api/index.js`) og Postgres i Supabase-projektet `hofbookmakeren`. Tabellerne ligger i skemaet `spil`, ejet af brugeren `hofbook`, så Supabases offentlige API ikke kan nå dem. Forbindelsen går gennem transaktionspoolen (port 6543) og er krypteret, men certifikatet kontrolleres ikke (`sslmode=no-verify`).

Vercel udruller fra grenen `nytaarstalen`, ikke fra `main`.

 Kræver `DATABASE_URL` og `HOST_PIN`. `LOCK_AT` kan flytte lukketiden. Skemaet står i `server/schema.sql`.

`DATABASE_URL=… npm start`, `npm test` og `npm run test:browser`. Testene sletter tabellerne i den database, de får, så brug aldrig driftsdatabasen.
