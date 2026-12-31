// Den engelske udgave. Hver dansk tekst på gæsternes sider har en linje her: dansk = engelsk. Retter du en dansk tekst, så ret også linjen her.
// Tekster med navne og tal i står som mønstre længere nede. Mangler en tekst, bliver den stående på dansk, og test/engelsk.mjs siger til.
import { ORD } from './ord.js';
const par = s => new Map(s.trim().split('\n').filter(l => l.includes(' = ')).map(l => { const i = l.indexOf(' = '); return [l.slice(0, i).trim(), l.slice(i + 3).trim()]; }));

/* Ordene bliver på dansk, for det er dem, kongen siger. Her er forklaringen under dem. */
const ORDBOG = par(`
Dronning Mary = Queen Mary
Dronning Margrethe = Queen Margrethe
Kronprinsen = The Crown Prince
Tvillingerne = The twins
Konfirmation = Confirmation
Student = Upper secondary graduate
Prins Joachim = Prince Joachim
Prinsesse Marie = Princess Marie
Prinsesse Benedikte = Princess Benedikte
Mor = Mother
Far = Father
Bror = Brother
Børnebørn = Grandchildren
Svigerfar = Father-in-law
Kong Harald = King Harald
Kongehuset = The Royal House
Kongeskibet = The Royal Yacht
Tronen = The throne
Grev Nikolai = Count Nikolai
Grev Felix = Count Felix
Kong Haakon = King Haakon
Løjtnant = Lieutenant
Gardehusar = Guard hussar
Regent = Monarch
Livgarden = The Royal Life Guards
Onkel = Uncle
Prins Henrik = Prince Henrik
Grønland = Greenland
Grønlændere = Greenlanders
Færøerne = The Faroe Islands
Rigsfællesskabet = The Danish Realm
Kongeriget Danmark = The Kingdom of Denmark
Sydslesvig = South Schleswig
Mindretal = Minority
Nordatlanten = The North Atlantic
Arktis = The Arctic
Kaffemik = Greenlandic coffee party
Isbjørn = Polar bear
Siriuspatruljen = The Sirius sledge patrol
Hundeslæde = Dog sled
Dannebrog = The Danish flag
Selvstyre = Self-government
Jylland = Jutland
Sønderjylland = Southern Jutland
Herhjemme = Here at home
Aftale = Agreement
Selvstændighed = Independence
Krig = War
Fred = Peace
Frihed = Freedom
Forsvaret = The armed forces
Forsvar = Defence
Sikkerhed = Security
Beredskab = Emergency services
Udsendte = Deployed personnel
Soldater = Soldiers
Politiet = The police
Allierede = Allies
Værnepligt = Conscription
Kaserne = Barracks
Hybridkrig = Hybrid warfare
Droner = Drones
Trusler = Threats
Cyberangreb = Cyber attack
Hjemmeværnet = The Home Guard
Zelenskyj = Zelensky
Rusland = Russia
Våben = Weapons
Suverænitet = Sovereignty
Våbenhvile = Ceasefire
Veteraner = Veterans
Verden = The world
Europa = Europe
Norden = The Nordic countries
Australien = Australia
Tasmanien = Tasmania
Litauen = Lithuania
Estland = Estonia
Letland = Latvia
Norge = Norway
Sverige = Sweden
Island = Iceland
Østersøen = The Baltic Sea
Mellemøsten = The Middle East
Amerikanske = American
Tyskland = Germany
Frankrig = France
Polen = Poland
Kina = China
FN = The UN
Stormagter = Great powers
Baltikum = The Baltic states
Tunesien = Tunisia
Sikkerhedsrådet = The Security Council
Sammen = Together
Glæde = Joy
Hjertet = The heart
Nysgerrighed = Curiosity
Taknemmelighed = Gratitude
Stolthed = Pride
Håb = Hope
Muligheder = Opportunities
Modet = Courage
Styrke = Strength
Kærlighed = Love
Ansvar = Responsibility
Pligt = Duty
Forpligtet = Committed
Forbundne = Connected
Respekt = Respect
Tillid = Trust
Fællesskab = Community
Samhørighed = Belonging together
Sammenhold = Solidarity
Tryghed = Feeling safe
Utryghed = Feeling unsafe
Usikkerhed = Uncertainty
Uro = Unrest
Frygt = Fear
Sorg = Grief
Savn = Loss
Trøst = Comfort
Omsorg = Care
Nærvær = Being present
Medmenneskelighed = Compassion
Gæstfrihed = Hospitality
Mangfoldighed = Diversity
Fordragelighed = Getting along
Tvivl = Doubt
Humor = Humour
Hygge = Cosiness
Folket = The people
Børn = Children
Forældre = Parents
Familie = Family
Generationer = Generations
Ældre = Older people
Hverdag = Everyday life
Dagligdag = Daily life
Arbejde = Work
Demokrati = Democracy
Folketinget = The Danish Parliament
Folketingsvalg = General election
Statsministeren = The Prime Minister
Regering = Government
Frivillige = Volunteers
Foreningsliv = Clubs and associations
Uddannelse = Education
Skole = School
Lærere = Teachers
Sygeplejersker = Nurses
Sygdom = Illness
Håndværk = Craftsmanship
Landmænd = Farmers
Økonomi = Economy
Kultur = Culture
Kunst = Art
Historie = History
Traditioner = Traditions
Kirken = The Church
Tro = Faith
Polarisering = Polarisation
Antisemitisme = Antisemitism
Flygtninge = Refugees
Røde Kors = Red Cross
Bøger = Books
Broen = The bridge
Storstrømsbroen = The Storstrøm Bridge
Brev = Letter
Drikkevand = Drinking water
Strømafbrydelse = Power cut
Regeringsdannelse = Forming a government
Kongelig undersøger = Royal investigator, who leads talks on a new government
Unge = Young people
Ungdommen = Youth
Kunstig intelligens = Artificial intelligence
Teknologi = Technology
Sociale medier = Social media
Skærm = Screen
Telefon = Phone
Algoritmer = Algorithms
Ensomhed = Loneliness
Trivsel = Wellbeing
Mobning = Bullying
Gamere = Gamers
Influencere = Influencers
Efterskole = Boarding school for teenagers
Menneskeskabt = Man-made
Maskiner = Machines
Datacenter = Data centre
Natur = Nature
Klima = Climate
Havet = The sea
Jorden = The Earth
Kloden = The planet
Skov = Forest
Hunde = Dogs
Vejr = Weather
Varme = Warmth
Sommer = Summer
Forår = Spring
Efterår = Autumn
Sne = Snow
Stjerner = Stars
Månen = The Moon
Jordskælv = Earthquake
Bæredygtighed = Sustainability
Grøn omstilling = Green transition
Fiskere = Fishermen
Problemulv = Problem wolf
Hedebølge = Heatwave
Solformørkelse = Solar eclipse
Snestorm = Blizzard
Nytår = New Year
Nytårsaften = New Year’s Eve
Nytårshilsen = New Year greeting
Nytårstale = New Year’s speech
Gud bevare Danmark = God save Denmark
Jul = Christmas
Nytårsforsæt = New Year’s resolution
Rådhusklokkerne = The City Hall bells
Fyrværkeri = Fireworks
Beskyttelsesbriller = Safety goggles
Kransekage = Almond ring cake
Statsbesøg = State visit
Sommertogt = Summer voyage
Kongerunde = The King’s round
Balkonen = The balcony
Jubilæum = Anniversary
Fødselsdag = Birthday
Søens folk = People of the sea
Sømænd = Sailors
Rekord = Record
Løbere = Runners
Idræt = Athletics and sport
Håndbold = Handball
Landsholdet = The national team
Guld = Gold
Sølv = Silver
Europamestre = European champions
Fodbold = Football
VM = World Championship
OL = The Olympics
Grøn trøje = Green jersey
Vingegaard = The cyclist
Gidsel = Hostage
Musik = Music
Dans = Dance
Sang = Song
Folkemødet = The People’s Meeting on Bornholm
Skøjter = Ice skates
Straffespark = Penalty kick
Mors dreng = Mummy’s boy
Fredagsøl = Friday beer
Kondisko = Trainers
AGF = Football club in Aarhus
Slankekur = Diet
Svinemælk = Pig’s milk
Sardiner = Sardines
Elbil = Electric car
Abdicere = Abdicate
Kænguru = Kangaroo
Pingvin = Penguin
Gravemaskine = Excavator
Grise = Pigs
Banke på = Knock knock
Kladdehæfte = Exercise book
Vikinger = Vikings
Rundetårn = The Round Tower
Flæskesteg = Roast pork
MobilePay = Payment app
Larven fra helvede = The caterpillar from hell
Birthe Kjær = Danish singer
Skål = Cheers
Kaffe = Coffee
Rensdyr = Reindeer
Benzinpriser = Petrol prices
`);

const TEKST = par(`
Åbner … = Opening …
Kongen har talt = The King has spoken
Kongen er på = The King is on
Kongen har talt. = The King has spoken.
Vi ses næste nytår. = See you next time.
gættede med = played along
ord gav point = words scored
flest point = top score
Hver gæst valgte ti ord, før kongen talte. Jo skørere ord, jo flere point. = Each guest picked ten words before the King spoke. The wilder the word, the more points.
Spillede du med? Åbn siden på den telefon, du valgte ord på. = Did you play? Open the page on the phone you picked your words on.
Flest valgte = Most picked
Ordene, der gav point = The words that scored
Sagt = Said
Ikke sagt = Not said
Der er lukket for nye ord. Kig med hos sidemanden. Har du valgt ord på en anden telefon, så åbn siden dér. = It is too late to pick words. Follow along on someone else’s phone. If you picked words on another phone, open the page there.
Se en øvefinale = See a practice final
Du er inviteret til = You are invited to
Gæt kongens ord, = Beat the King
før han = to
siger dem. = his words.
Prøv et ord = Try a word
Vælg ti ord, du tror, han siger i nytårstalen kl. 18. Jo skørere ordet er, jo flere point. = Pick ten words you think he will say in his New Year’s speech at 6 pm. The wilder the word, the more points.
Pointene tikker ind på telefonen, mens han taler. = You score on your phone as he speaks.
Stor skærm i stuen? = Got a big screen?
Vis spillet på den = Show the game on it
, eller = , or
se en øvefinale = see a practice final
Gæt ti ord fra kongens nytårstale inden kl. 18. Vi tæller pointene for jer. = Guess ten words from the King’s New Year’s speech before 6 pm. We count the points for you.
Bordkode = Table code
Dit navn eller kaldenavn = Your name or nickname
Du spiller mod alle andre i landet. De kan ikke se dit navn. = You play against everyone else in Denmark. They cannot see your name.
Start selskabet = Start the party
Vælg mine ord = Pick my words
Tilbage = Back
Start et selskab = Start a party
Jeg har en kode = I have a code
Spil alene mod Danmark = Play solo against Denmark
Det er gratis, og du skal ikke oprette noget. = It’s free, and there is no sign-up.
Hov = Oops
Prøv igen = Try again
Et gratis hobbyprojekt. Kongehuset har ikke noget med det at gøre. = A free hobby project. The Royal House has nothing to do with it.
Sådan tæller vi point = How scoring works
Et ord giver kun point én gang, også selv om kongen siger det ti gange. I må gerne vælge det samme ord. = A word only scores once, even if the King says it ten times. Several of you may pick the same word.
Bøjninger tæller med. Det gør ord, der bare minder om det, ikke. Er du i tvivl, så søg på ordet i listen. Der står, hvad der tæller. = The King speaks Danish, so the Danish word is what counts. Other forms of the same word count too. Words that are merely similar do not. If in doubt, search for the word in the list to see what counts.
Du kan bytte ord helt frem til kl. 18. Når du ikke at vælge ti, spiller du bare med dem, du har. = You can swap words right up to 6 pm Danish time. If you don’t get to ten, you play with the ones you have.
En computer læser DR’s undertekster og lytter til talen, og værten lytter med og retter, hvis den hører forkert. Det afgør spillet, så resultatet kommer lige efter talen. Har flere lige mange point, deler de sejren. = A computer reads DR’s subtitles and listens to the speech, and the host listens along and corrects it if it mishears. That decides the game, so the result comes right after the speech. If several of you have the same number of points, you share the win.
Dine oplysninger = Your data
Jeg gemmer dit kaldenavn, dine ord og dit bord, for ellers kan spillet ikke køre. Loven kalder det legitim interesse. De andre ved bordet kan se dit navn. Fra kl. 17.50 ser de også det ord, du satser på, og fra kl. 18 resten. Alle andre i landet ser kun tal. = I store your nickname, your words and your table, because the game cannot run without them. The law calls it legitimate interest. The others at your table can see your name. From 5.50 pm they also see the word you are betting on, and from 6 pm the rest. Everyone else only sees numbers.
Jeg tæller også, hvor mange der åbner siden, hvornår de gør det, hvilken side de kommer fra, cirka hvilken by de er i, og om de sidder med en telefon eller en computer. Det er kun tællere uden navn og IP-adresse, så jeg kan ikke se, om to besøg er fra dig. Din telefon husker dig, så du kan finde tilbage til dine ord. Der er ingen cookies, og jeg følger dig ikke andre steder. = I also count how many people open the site, when they do it, which site they come from, roughly which town they are in, and whether they use a phone or a computer. These are only counters without names or IP addresses, so I cannot tell if two visits are yours. Your phone remembers you, so you can get back to your words. There are no cookies, and I don’t follow you anywhere else.
Taster nogen en forkert studiekode, gemmes en kodet udgave af IP-adressen. Data ligger hos Supabase i Frankfurt, og siden kører hos Vercel. De kan behandle tekniske data uden for EU. = If someone enters a wrong studio code, a coded version of the IP address is stored. Data is held by Supabase in Frankfurt, and the site runs on Vercel. They may process technical data outside the EU.
Det hele bliver slettet 1. februar 2027, og beskeder til mig 1. marts. Vil du slettes før, så tryk på »Slet mig«. = Everything is deleted on 1 February 2027, and messages to me on 1 March. If you want to be deleted sooner, press “Delete me”.
Et nytårsselskab = A New Year’s party
Jeg hedder Andreas Svane. Jeg har lavet spillet og er ansvarlig for dine data. = My name is Andreas Svane. I made the game and am responsible for your data.
Skriv til mig = Write to me
, hvis du vil se eller have rettet noget, eller hvis du ikke vil have, at jeg bruger det. Du kan også klage til Datatilsynet. = if you want to see or correct something, or if you don’t want me to use it. You can also complain to Datatilsynet, the Danish Data Protection Agency.
Kontakt = Contact
Skift til en anden telefon = Move to another phone
Slet mig = Delete me
Det siger han nok = He probably will
Det siger han måske = He might
Det siger han næppe = He hardly will
Året 2026 = The year 2026
Skub til siden = Swipe sideways
Statsbesøget i marts = State visit in March
Kongen og Sirius i april = The King and Sirius in April
Rundt om den i april = Around it in April
PostNord er holdt op = PostNord has stopped
Årets ord = Word of the year
Køge Bugt i maj = Køge Bay in May
Mestre efter 40 år = Champions after 40 years
Svinevalget = The “pig election”
Kongen prøvede en = The King tried one
Kongens vittighed = The King’s joke
Trumps, i Grønland = Trump’s, in Greenland
Den 12. august = 12 August
Det ord har vi ikke. Prøv et andet. = We don’t have that word. Try another.
Jeres bord = Your table
Inviter = Invite
Søg = Find
Søg efter et ord = Search for a word
ord valgt = words picked
Behold ordet = Keep the word
Se min kupon = See my slip
Se kuponen = See the slip
Vælg det sidste = Pick the last one
Vælg for mig = Pick for me
Du har ti ord. Tag et af, eller tryk på Se min kupon, og byt der. = You have ten words. Remove one, or press See my slip and swap there.
Dig = You
Vis spillet på tv’et = Show the game on the TV
Skærmen er koblet på. = The screen is connected.
Skift til kongen kl. 18, og skift tilbage til spillet efter talen. Finalen kører dér, og bagefter kommer resultatet her. = Switch to the King at 6 pm, and switch back to the game after the speech. The final runs there, and then the result appears here.
Åbn = Open
på en computer, der er koblet til tv’et, eller i tv’ets egen browser. Tast koden = on a computer connected to the TV, or in the TV’s own browser. Enter the code
Før talen = Before the speech
Koden, og hvem der er klar = The code, and who is ready
Kl. 17.50 = 5.50 pm
Det ord, hver af jer satser på = The word each of you is betting on
Under talen = During the speech
I ser kongen. Har I en ekstra skærm, viser den stillingen = You watch the King. If you have a spare screen, it shows the scores
Efter talen = After the speech
Finalen med vinderen = The final, with the winner
Vi bruger den ikke alligevel = We’re not using it after all
Intet tv? Telefonerne klarer det hele selv. = No TV? The phones can do it all.
Bordet satser på = The table is betting on
Du får point for hvert af dine ord, han siger. = You score for each of your words he says.
Dine ord er ikke sendt endnu. = Your words have not been sent yet.
Vi gemmer dine ord. = Saving your words.
De andre ord er hemmelige til kl. 18. = The other words are secret until 6 pm.
Så er du klar. = You’re all set.
Du mangler ord. = You need more words.
Kongen taler om = The King speaks in
Vælg ti ord = Pick ten words
Tryk på et ord for at bytte. = Tap a word to swap it.
Du har ikke valgt nogen ord endnu. = You haven’t picked any words yet.
Tilbage til ordlisten = Back to the word list
Vælg resten af ordene = Pick the remaining words
Dine ord følger med, hvis du flytter. = Your words come with you if you move.
Flyt derhen = Move there
Bliv, hvor jeg er = Stay where I am
Inviter gæster = Invite guests
Vis det på tv’et = Show it on the TV
Bordet = The table
Skan, eller sig koden højt = Scan, or say the code out loud
Gemmer = Saving
Klar = Ready
Vælger = Picking
Alle er klar. = Everyone is ready.
Dig mod hele Danmark = You against all of Denmark
Når talen er slut, siger kongen, hvor du ligger i landet. = When the speech is over, the King tells you where you rank in the country.
Er I flere? = Are there more of you?
Eller sæt dig ved et bord = Or join a table
Kode = Code
Sæt mig ved bordet = Join the table
Sådan gør du kl. 18 = What to do at 6 pm
Se eller hør talen, som I plejer. I behøver ikke være samme sted. = Watch or listen to the speech on DR or TV 2. It is in Danish. You don’t have to be in the same place.
Kl. 17.50 ser I, hvilket ord hver af jer satser på. Resten er hemmeligt til kl. 18. = At 5.50 pm you see which word each of you is betting on. The rest is secret until 6 pm.
Åbn siden lige før kl. 18, og læg telefonen foran dig. Den siger ikke en lyd. = Open the page just before 6 pm Danish time, and put your phone in front of you. It won’t make a sound.
Siger kongen et af dine ord, ruller det ud, og du får point af sig selv. = If the King says one of your words, it unrolls and you score automatically.
Gemt, 10 ord = Saved, 10 words
Ikke gemt endnu = Not saved yet
Gemmer … = Saving …
Klar til talen = Ready for the speech
Vi venter på, at kongen begynder. = Waiting for the King to begin.
Kongen taler = The King is speaking
Hør efter. = Listen closely.
Talen er slut = The speech is over
Vi tjekker ordene. Resultat hvert øjeblik. = We are checking the words. Result any moment now.
Vi kan ikke høre talen lige nu. Dine ord bliver talt op bagefter. = We can’t hear the speech right now. Your words will be counted afterwards.
Du nåede ikke at vælge ord. Hold øje med de andres. = You didn’t get to pick any words. Keep an eye on the others’.
Du nåede ikke at vælge ord. = You didn’t get to pick any words.
Sagt = Said
Din sidste ændring nåede ikke frem inden kl. 18. = Your last change didn’t arrive before 6 pm.
Det er ordene her på skærmen, der tæller. = The words on this screen are the ones that count.
Klokken blev 18, før du var færdig. = It turned 6 pm before you were done.
Du spiller med de ord, du nåede. = You play with the words you got to.
Stillingen ved bordet = Scores at the table
Foreløbige point. Resultatet kommer lige efter talen. = Provisional points. The result comes right after the speech.
Resultatet kommer lige efter talen. = The result comes right after the speech.
Kommer ordene før kongen? = Do the words arrive before the King says them?
Så er jeres billede bagud. = Then your picture is delayed.
Forsink hele bordet, til det passer. = Delay the whole table until it fits.
Forsink din telefon, til det passer. = Delay your phone until it fits.
Mindre forsinkelse = Less delay
Mere forsinkelse = More delay
Jeg ser talen et andet sted end de andre = I’m watching somewhere else than the others
Følg bordets forsinkelse igen = Follow the table’s delay again
Den har ingen af jer. = None of you has it.
Den har du ikke. = You don’t have it.
Op at stå, og hold telefonen i vejret. = Skål means cheers. Stand up and hold your phone in the air.
Sofaen er tilladt. = The sofa is allowed.
Du skal op at stå alligevel. = Skål means cheers. You still have to stand up.
Videre = Continue
Se på skærmen = Look at the screen
Talen er talt op. Skift fra kongen til spillet på tv’et, og kør finalen sammen. Resultatet kommer her bagefter. = The words are counted. Switch from the King to the game on the TV, and run the final together. The result appears here afterwards.
Tæl ned fra tre, og tryk på samme tid. Så ser I vinderen sammen. = Count down from three, and press at the same time. Then you see the winner together.
Tak, fordi du var med. Skål, og hav en dejlig aften. = Thank you for playing. Cheers, and have a lovely evening.
Dine ord skal tælles op. = Time to count your words.
Vi har ingen skærm, vis det her = We have no screen, show it here
Åbn resultatet = Open the result
Vi kører finalen på en fælles skærm = We’re running the final on a shared screen
Ikke i gang endnu? Åbn = Not started yet? Open
på skærmen, og tast koden = on the screen, and enter the code
point = points
Dine ord tælles op = Counting your words
Og vinderen er = And the winner is
Og vinderne er = And the winners are
Og du blev = And you came in
Ikke ét ord blev sagt = Not a single word was said
Ikke ét ord blev sagt. = Not a single word was said.
Kongen vandt. = The King won.
Kongen vandt = The King won
Skål alligevel. = Cheers anyway.
Hold telefonen i vejret, til nogen klapper. = Hold your phone in the air until someone claps.
Hold telefonerne i vejret. = Hold your phones in the air.
Klap pænt. = Clap politely.
Nogen skal jo holde bunden. = Well, someone has to come last.
Ingen forbindelse. = No connection.
Prøv igen om lidt. = Try again in a moment.
Vi prøver igen. = Trying again.
Dine ord er gemt. = Your words are saved.
Ordene ligger på telefonen og bliver sendt, så snart der er net. = Your words are on your phone and will be sent as soon as you are online.
Noget gik galt. Prøv igen. = Something went wrong. Try again.
Kopiér linket = Copy the link
Linket er kopieret = Link copied
Kopieret. Åbn linket på den nye telefon, og del det ikke = Copied. Open the link on the new phone, and don’t share it
Slet dit navn og dine ord? = Delete your name and your words?
Du er slettet. = You have been deleted.
Linket skifter telefonen til en anden gæst, og så kan du ikke længere se dine egne ord her. Vil du det? = This link switches the phone to another guest, and you will no longer see your own words here. Do you want that?
Bordet i linket findes ikke. Tjek koden, eller start et selskab. = The table in the link does not exist. Check the code, or start a party.
DU = YOU
VANDT = WON
DELT = SHARED
SEJR = WIN
Skriv dit navn. = Enter your name.
Vi kender dig ikke på denne telefon. Skriv dit navn igen. = We don’t recognise you on this phone. Enter your name again.
Kassen er lukket. Kongen er på. = Picks are closed. The King is on.
En bordkode er fem bogstaver. = A table code is five letters.
Bordet findes ikke. Tjek koden. = That table does not exist. Check the code.
Bordet er fuldt. Start et nyt. = That table is full. Start a new one.
Navnet er taget ved det bord. Find på et andet. = That name is taken at the table. Choose another.
Prøv igen. = Try again.
Et af ordene findes ikke. Genindlæs siden. = One of the words does not exist. Reload the page.
Du sidder ikke ved et bord. = You are not at a table.
Vælg mellem 0 og 120 sekunder. = Choose between 0 and 120 seconds.
Kunne ikke læses. = Could not be read.
Jeg hedder Andreas Svane. Jeg har lavet spillet og er ansvarlig for dine data. Skriv, hvis noget driller. Skriv også, hvis du vil se eller have rettet det, jeg har gemt om dig, eller hvis du ikke vil have, at jeg bruger det. = My name is Andreas Svane. I made the game and am responsible for your data. Write if something is not working. Also write if you want to see or correct what I have stored about you, or if you don’t want me to use it. English is fine.
Din besked = Your message
Skriv ikke CPR-nummer, helbredsoplysninger eller andet følsomt. Gælder det dine data, så skriv dit kaldenavn og jeres bordkode. = Don’t include your civil registration number, health information or anything else sensitive. If it is about your data, include your nickname and table code.
Websted = Website
Send besked = Send message
Hent dit svar = Get your reply
Jeg har ikke din mail, så du skal selv hente svaret her med din kode. = I don’t have your email address, so you need to collect the reply here with your code.
Din kode = Your code
Se svaret = See the reply
Jeg svarer, så hurtigt jeg kan, og senest inden for en måned. Beskeder og svar slettes 1. marts 2027. = I reply as soon as I can, and within a month at the latest. Messages and replies are deleted on 1 March 2027.
Der er ikke noget svar endnu. = There is no reply yet.
Beskeden er sendt = Message sent
Gem koden. Du skal bruge den for at læse svaret her på siden. = Save the code. You need it to read the reply on this page.
Denne telefon husker den også. = This phone remembers it too.
Kopiér koden = Copy the code
Kopieret = Copied
Skriv koden ned = Write the code down
Til spillet = To the game
Skriv en besked. = Write a message.
Indbakken er fuld lige nu. Prøv igen i morgen. = The inbox is full right now. Try again tomorrow.
Vi kender ikke koden. Tjek, at alle 16 bogstaver er med. = We don’t recognise the code. Check that all 16 letters are there.
Vis spillet på den store skærm = Show the game on the big screen
Tast jeres bordkode. Så kører finalen her, når kongen har talt. = Enter your table code. The final then runs here once the King has spoken.
Vis selskabet = Show the party
Vælg ti ord, du tror, kongen siger. Han går på om = Pick ten words you think the King will say. He is on in
Scan, eller åbn = Scan, or open
og tast koden = and enter the code
vælger = picking
De andre ord er hemmelige, til kongen går på om = The other words are secret until the King is on in
Du kan nå at være med. = There is still time to join.
Skift selv til kongen kl. 18, og kom tilbage efter talen. Finalen kører her. = Switch to the King yourselves at 6 pm, and come back after the speech. The final runs here.
Skift nu til den kanal, hvor I ser kongen. Ordene kommer på telefonerne, mens han siger dem. Skift tilbage hertil efter talen, så kører finalen her. = Now switch to the channel where you watch the King. The words appear on your phones as he says them. Switch back here after the speech, and the final runs here.
Vi tjekker ordene. Finalen er klar her hvert øjeblik. = We are checking the words. The final will be ready here any moment now.
Det havde ingen. = Nobody had it.
Saml alle foran skærmen, og skru op for lyden. = Gather everyone in front of the screen, and turn up the sound.
Øvefinale med talen fra 2025 og opdigtede gæster. = Practice final with the 2025 speech and made-up guests.
Kør finalen = Run the final
Bordet tælles op = Counting the table
De billigste først = The cheapest first
Delt sejr = Shared win
Det dyreste ord mangler = The most valuable word is left
De tre dyreste ord mangler = The three most valuable words are left
Så er det nu = This is it
Her kommer vinderens kupon. Kongen siger først navnet til sidst. = Here comes the winner’s slip. The King saves the name for last.
Vinderens kupon = The winner’s slip
Skål, og godt nytår. = Cheers, and Happy New Year.
Pause = Pause
Fortsæt = Continue
Til vinderen = Skip to the winner
Vis igen = Show again
Velkommen = Welcome
Godaften = Good evening
Er I klar? = Are you ready?
Vinderen = The winner
Godt nytår = Happy New Year
Fælles skærm, Nytårstalequiz = Shared screen, Nytårstalequiz
Kontakt, Nytårstalequiz = Contact, Nytårstalequiz
Nytårstalequiz: Gæt kongens ord i nytårstalen 2026 = Nytårstalequiz: Guess the King’s words in his 2026 New Year speech
`);

/* Hjælpere til mønstrene */
const tal = s => s.replace(/(\d)\.(?=\d{3})/g, '$1,'); // 1.234 bliver til 1,234.
const ord = n => ORDBOG.has(n) ? `${n} (${ORDBOG.get(n)})` : n, citat = n => ORDBOG.has(n) ? `“${n}” (${ORDBOG.get(n)})` : `“${n}”`;
/** »Du, Ida og 2 til« og andre opremsninger. */
const navne = (s, du = 'You') => s.replace(/^du(?=,| og |$)/i, du).replace(/^dig(?=,| og |$)/, 'you').replace(/ og (\d+) til$/, ' and $1 more').replace(/ og (?=[^,]*$)/, ' and ');
const flertal = s => /^You$/.test(s) || / and |,/.test(s);
const nte = n => { n = tal(n); const a = n.slice(-1), b = n.slice(-2); return n + (/^1\d$/.test(b) ? 'th' : a === '1' ? 'st' : a === '2' ? 'nd' : a === '3' ? 'rd' : 'th'); };
const HVOR = { nok: 'probably', 'måske': 'maybe', 'næppe': 'hardly' }, TAL = { To: 'Two', Tre: 'Three', Fire: 'Four', Fem: 'Five' }, MDR = { januar: 'January', februar: 'February', december: 'December', marts: 'March' };
// Rækkefølgen tæller: det første mønster, der passer, bruges.
const MOENSTRE = [
  [/^(\d+) d\. (\d+) t\.$/, (_, d, h) => `${d} d ${h} h`],
  [/^(\d+) point$/, (_, n) => `${n} points`], [/^(\d+) point\.$/, (_, n) => `${n} points.`], [/^op til (\d+) point$/, (_, n) => `up to ${n} points`], [/^med (\d+) point\.?$/, (_, n) => `with ${n} points.`],
  [/^(nok|måske|næppe), (\d+) point$/, (_, h, n) => `${HVOR[h]}, ${n} pts`],
  [/^Gå til (\d+) point$/, (_, n) => `Go to ${n} points`],
  [/^Tæller som (.+)$/, (_, f) => `Counts as ${f}`], [/^Sagt i (24 og 25|\d+)$/, (_, å) => `Said in ${å.replace('og', 'and')}`],
  [/^(\d+) gæster$/, (_, n) => `${n} guests`], [/^(.+) var det vildeste ord, han sagde\. Det gav (\d+) point\.$/, (_, n, p) => `${ord(n)} was the wildest word he said. It gave ${p} points.`],
  [/^(\d+) af (\d+)$/, (_, a, b) => `${a} of ${b}`],
  [/^Vælg et ord i stedet for (.+)\.$/, (_, n) => `Pick a word to replace ${ord(n)}.`], [/^Du har allerede »(.+)«\.$/, (_, n) => `You already have ${citat(n)}.`],
  [/^(.+) giver$/, (_, n) => `${ord(n)} gives`], [/^, hvis han siger det\.$/, () => ' if he says it.'], [/^(.+) giver (\d+) point, hvis han siger det\.$/, (_, n, p) => `${ord(n)} gives ${p} points if he says it.`],
  [/^Du har (\d+) ord\. Vælg (\d+) til\.$/, (_, a, b) => `You have ${a} ${a === '1' ? 'word' : 'words'}. Pick ${b} more.`], [/^Du har (\d+) ord\. Vælg dem, du tror på\.$/, (_, a) => `You have ${a} words. Pick the ones you believe in.`],
  [/^Vælg ti ord frit\. De sikre giver (\d+) point, de vildeste (\d+)\.$/, (_, a, b) => `Pick any ten words. Safe ones give ${a} points, the wildest ${b}.`],
  [/^Vælg de sidste (\d+)$/, (_, n) => `Pick the last ${n}`], [/^(.+) er taget af\.$/, (_, n) => `${n} removed.`],
  [/^(.+), (\d+) point\. Byt ordet$/, (_, n, p) => `${ord(n)}, ${p} points. Swap the word`],
  [/^(.+) satser på (.+)\.$/, (_, n, o) => `${n} is betting on ${ord(o)}.`], [/^(\d+) point, hvis kongen siger det\.$/, (_, n) => `${n} points if the King says it.`],
  [/^Højst (\d+) point, hvis han siger det hele\.$/, (_, n) => `Up to ${n} points if he says them all.`], [/^Højst ([\d.]+) tegn\.$/, (_, n) => `At most ${tal(n)} characters.`],
  [/^Mangler (\d+) ord$/, (_, n) => `${n} ${n === '1' ? 'word' : 'words'} to go`], [/^(.+?)(?:s|’) kupon$/, (_, n) => `${n}’s slip`],
  [/^Nytår hos (.+)$/, (_, n) => `New Year with ${n}`], [/^Du er inviteret til (.+)$/, (_, b) => `You are invited to ${oversaet(b)}`], [/^Du sidder ved (.+)\.$/, (_, b) => `You are at ${b === 'et andet bord' ? 'another table' : oversaet(b)}.`],
  [/^([\d.]+) er med indtil nu\.$/, (_, n) => `${tal(n)} have joined so far.`], [/^(\d+) sek\.$/, (_, n) => `${n} sec.`],
  [/^Du mod ([\d.]+) (?:anden|andre)$/, (_, n) => `You against ${tal(n)} ${n === '1' ? 'other' : 'others'}`],
  // Stillingen
  [/^(\d+) deler føringen med (\d+)$/, (_, n, p) => `${n} share the lead with ${p}`], [/^(.+) fører med (\d+)$/, (_, n, p) => { n = navne(n); return `${n} ${flertal(n) ? 'lead' : 'leads'} with ${p}`; }],
  [/^(.+) er (\d+) efter$/, (_, n, p) => n === 'Du' ? `You are ${p} behind` : `${n} is ${p} behind`],
  // Ord, der falder
  [/^(\d+) point til alle$/, (_, p) => `${p} points to everyone`], [/^(\d+) point til (.+?)(\.?)$/, (_, p, n, s) => `${p} points to ${navne(n)}${s}`],
  [/^(?:Kongen|Han) sagde »(.+)«(\.?)$/, (h, n, s) => `${h.startsWith('Han') ? 'He' : 'The King'} said ${citat(n)}${s}`], [/^Kongen sagde (.+)\.$/, (_, n) => `The King said ${ord(n)}.`],
  [/^Vi hørte forkert\. (.+) er taget af igen\.$/, (_, n) => `We misheard. ${n} has been removed again.`],
  [/^Kun du har »(.+)«\. Det giver (\d+) point\.$/, (_, n, p) => `Only you have ${citat(n)}. It gives ${p} points.`], [/^(.+) er alene om »(.+)«\.$/, (_, g, n) => `Only ${g} has ${citat(n)}.`], [/^I har alle »(.+)«\.$/, (_, n) => `You all have ${citat(n)}.`], [/^Du og (.+) har begge »(.+)«\.$/, (_, g, n) => `You and ${g} both have ${citat(n)}.`],
  [/^(.+) får (\d+) point\.$/, (_, n, p) => { n = navne(n); return `${n} ${flertal(n) ? 'get' : 'gets'} ${p} points.`; }],
  [/^Kongen siger (.+)\. Det siger han (nok|måske|næppe), og det giver (\d+) point\.$/, (_, n, h, p) => `The King says ${ord(n)}. ${{ nok: 'He probably will', 'måske': 'He might', 'næppe': 'He hardly will' }[h]}, and it gives ${p} points.`],
  // Finalen
  [/^\. Du fik (\d+)\.$/, (_, n) => `. You got ${n}.`], [/^med (\d+) point\. Du fik (\d+)\.$/, (_, p, n) => `with ${p} points. You got ${n}.`], [/^med (\d+) point\. Klap, skål, og godt nytår\.$/, (_, p) => `with ${p} points. Applause, cheers, and Happy New Year.`], [/^Du fik (\d+)\.$/, (_, n) => `You got ${n}.`],
  [/^(.+), du fik$/, (_, n) => `${n}, you got`], [/^Nr\. ([\d.]+) af ([\d.]+) i hele landet$/, (_, a, b) => `${nte(a)} of ${tal(b)} in the whole country`], [/^Nr\. ([\d.]+)$/, (_, a) => nte(a)], [/^NR\. ([\d.]+)$/, (_, a) => `NO. ${tal(a)}`],
  [/^(\d+) blev ikke sagt$/, (_, n) => `${n} not said`], [/^(\d+) ord blev sagt\.$/, (_, n) => `${n} ${n === '1' ? 'word was' : 'words were'} said.`], [/^»(.+)« gav (\d+)\.$/, (_, n, p) => `${citat(n)} gave ${p}.`],
  [/^(\d+) (?:deler|delte) sejren$/, (_, n) => `${n} share the win`], [/^(\d+) vindere$/, (_, n) => `${n} winners`], [/^(.+) vandt(\.?)$/, (_, n, s) => `${navne(n)} won${s}`], [/^(.+) fik (\d+) point$/, (_, n, p) => `${navne(n)} got ${p} points`],
  [/^(\d+) point, side om side$/, (_, p) => `${p} points, side by side`], [/^(\d+) point\. Flest i hele landet$/, (_, p) => `${p} points. The most in the whole country`], [/^(\d+) point\. ([\d.]+) var med i hele landet$/, (_, p, n) => `${p} points. ${tal(n)} took part`],
  [/^Du deler sejren med ([\d.]+)\.$/, (_, n) => `You share the win with ${tal(n)}.`], [/^Du klarede dig bedre end (\d+) % af landet\.$/, (_, n) => `You did better than ${n}% of the country.`], [/^Du slog ([\d.]+) (?:anden|andre)\.$/, (_, n) => `You beat ${tal(n)} ${n === '1' ? 'other' : 'others'}.`],
  [/^Vi tjekker ordene\. Resultat om (\d+) sekund(?:er)?\.$/, (_, n) => `We are checking the words. Result in ${n} ${n === '1' ? 'second' : 'seconds'}.`], [/^Vi tjekker ordene\. Finalen er klar her om (\d+) sekund(?:er)?\.$/, (_, n) => `We are checking the words. The final will be ready here in ${n} ${n === '1' ? 'second' : 'seconds'}.`],
  [/^(\d+) er klar$/, (_, n) => `${n} are ready`], [/^(.+) er klar$/, (_, n) => `${n} is ready`], [/^(\d+) ord på én gang$/, (_, n) => `${n} words at once`], [/^Og (\d+) til\.$/, (_, n) => `And ${n} more.`], [/^(\S+) kuponer deler førstepladsen\.$/, (_, n) => `${TAL[n] ?? n} slips share first place.`],
  [/^(?:Én mangler|(\d+) mangler) stadig ord\.$/, (_, n) => n ? `${n} still need words.` : 'One still needs words.'], [/^Scan, eller åbn (\S+) og tast$/, (_, a) => `Scan, or open ${a} and enter`],
  [/^(Du skrev|Svar) (\d+)\. (\p{L}+) kl\. (\d+)\.(\d+)$/u, (_, h, d, m, t, i) => `${h === 'Svar' ? 'Reply' : 'You wrote'} ${d} ${MDR[m] ?? m} at ${t}:${i}`],
  [/^Hvad tror du, kongen siger i nytårstalen\? .* Vi sidder ved bord (\w+)\.$/, (_, c) => `What do you think the King of Denmark will say in his New Year’s speech? Pick ten words before 6 pm Danish time on New Year’s Eve, and we’ll see who knows him best. We are at table ${c}.`],
];
const hel = s => { if (TEKST.has(s)) return TEKST.get(s); for (const [m, f] of MOENSTRE) if (m.test(s)) return s.replace(m, f); if (!s.endsWith('.')) return null; const u = hel(s.slice(0, -1)); return u === null ? null : u + '.'; };
const saetninger = s => { const ud = []; let b = ''; for (const x of s.split(/(\s+)/)) if (/^\s+$/.test(x) && /[.!?]$/.test(b) && !/\b(?:kl|Nr|d)\.$/.test(b)) { ud.push(b, x); b = ''; } else b += x; return [...ud, b]; };
/** Dansk ind, engelsk ud. Flere sætninger tages én ad gangen, hvis den kender dem alle. Kender den ikke teksten, kommer den uændret tilbage. */
export function oversaet(s) {
  const kerne = String(s).replace(/\s+/g, ' ').trim(); if (!kerne) return s; const [foer] = /^\s*/.exec(s), [efter] = /\s*$/.exec(s); let ud = TEKST.get(kerne);
  if (ud === undefined) { const dele = saetninger(s.trim()), l = dele.map((d, i) => i % 2 ? d : hel(d.trim())); ud = dele.length < 2 || l.includes(null) ? hel(kerne) : l.join(''); if (ud === null) return s; }
  return foer + ud + efter;
}

/** Oversætter alt på siden og alt, der kommer til. Ændringen sker, før browseren tegner, så det danske aldrig ses. Det, folk selv skriver i beskeder, røres ikke. */
export function start() {
  for (const m of ORD) if (ORDBOG.has(m.name)) m.en = ORDBOG.get(m.name);
  const ATT = ['aria-label', 'placeholder'];
  const tekst = n => { if (n.parentElement?.closest('.brev, script, style, textarea, .sprog')) return; const s = n.data, u = oversaet(s); if (u !== s) n.data = u; };
  const alt = n => { if (n.nodeType === 3) return tekst(n); if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('*')]) { for (const a of ATT) { const s = e.getAttribute(a); if (s) { const u = oversaet(s); if (u !== s) e.setAttribute(a, u); } } for (const c of [...e.childNodes]) if (c.nodeType === 3) tekst(c); } };
  document.documentElement.lang = 'en'; document.title = oversaet(document.title); alt(document.body);
  new MutationObserver(l => { for (const m of l) if (m.type === 'characterData') tekst(m.target); else if (m.type === 'attributes') alt(m.target); else m.addedNodes.forEach(alt); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATT });
}
/** Til testen. */
export const ORDENE = ORDBOG;
