# QA-rapport: LYG-Begynder V5.9 (uafhængig test, 30.11.2026)

Metode: Chromium (Playwright) mod egen server på localhost:8841, alle eksterne kald aborteret/stubbet, Date overstyret via init-script. Ingen filer i /tmp/v59 er ændret. Testscripts ligger i /tmp/qa59/t_*.mjs, skærmbilleder i /tmp/qa59/s_*.png.

**Alle tests nedenfor er AUTOMATISEREDE, EMULEREDE tests i desktop-Chromium med viewport/touch-emulering.** Intet er testet på fysiske enheder (se afsnit "Kun på fysiske enheder").

## Samlet konklusion
- 2 reelle fejl/afvigelser (1 synlig layoutfejl, 1 cache-bust), samt 4 mindre bemærkninger.
- Julehilsen, Stableford, service worker, GDPR og AI-knap/stemme (mock) består.
- Anbefaling: ret F1 (HERO_CONFIG) og F2 (v=5.9 på chat-filer) før upload.

## FEJL

### F1 (middel, synlig): Siden "Registrér din score" viser det gamle hero-blok øverst
- Evidens: `HERO_CONFIG.sider` (index.html ca. linje 5553) indeholder ikke `'score'`. Når `skiftSide('score')` kører, får body ikke klassen `hero-paa`. Derfor vises `.hero-gammel` (display:block, 260 px høj, top=62) og `#hs-top` skjules. Øvrige Oversigt-sider (kontakt, faq, links, naeste, ekstra, medlemskab) har `body.hero-paa` og det nye hero (`#hs-top`, 195 px).
- Resultat: Score-siden starter først ved y=503 px (iPhone 390x844), efter en gammel hero med "Velkommen til banen", knapper, "Se den korte velkomst" og to kort. Se /tmp/qa59/s_score_top.png og s_top_score.png (sammenlign s_top_kontakt.png).
- Reproduktion: Åbn app, afslut pop op, Oversigt, "Registrér din score", scroll til toppen.
- Forslag: tilføj `'score'` til `HERO_CONFIG.sider`. Gælder også evt. fremtidige nye sider.

### F2 (lav-middel): Cache-bust ikke hævet til 5.9 for chat-filerne
- Evidens: golfstart-widget.js indlæser `golfstart-chat.html?v=5.8`; golfstart-chat.html indlæser `golfstart-chat.js?v=5.8` og `golfstart-voice.js?v=5.8`. golfstart-chat.js er ændret i V5.9 (5 nye FAQ-fallbacks).
- Risiko: Brugere der opgraderer fra 5.8 og endnu ikke har den nye service worker som controller (første besøg efter opdatering) kan få den gamle chat.js fra HTTP-cachen uden de nye scorekort-svar. SW'en henter .html/.js med `cache:'no-cache'`, så problemet er begrænset til første besøg efter opgradering.
- Forslag: hæv `?v=` til 5.9 på de tre referencer.

## BEMÆRKNINGER (ikke blokerende)
- B1: `scorePoint`/`scoreTildelt` returnerer NaN ved ugyldig værdi (fx `<option value="abc">` indsat via DOM giver "NaN" i point og slag). Kan ikke opstå via UI (kun select med faste værdier), kun ved DOM-manipulation. Forslag: `if (isNaN(slag)) return 0;`.
- B2: Øvelsen er fast 9 huller (SCORE_CONFIG.huller). 12- og 18-hullers beregning er kun testet på funktionsniveau (scoreTildelt), ikke i UI. Ses som tilsigtet.
- B3: Hold-siden viser "Program kommer i november 2026" for Begynderhold/Turbo 2027, men i dag er 30. november. Tekst bør opdateres/formuleres uafhængigt af måned.
- B4: Første besøg efter installation af SW cacher ikke noget (SW'en tager først kontrol efter første indlæsning, og der er ingen precache). Offline virker først fra andet besøg. Cachen indeholder kun index.html, graduation-golf.png, widget og sponsor-strip (+ det man har åbnet online med SW aktiv); chat-iframe og guide-billeder er offline kun tilgængelige, hvis de er hentet efter SW-aktivering. Eksisterende design (netværk først), ikke en regression.
- B5: Mange eksterne links har `target="_blank"` uden `rel="noopener"` (eksisterende sider; nye V5.9-links har det). Moderne browsere håndterer det implicit; kosmetisk.
- Eksterne links kan ikke verificeres for oppetid (intet netværk). Kun struktur kontrolleret: ingen tomme `#`/javascript-links, ingen døde `#`-ankre.

## RESULTATER PR. TEST

### 1. Julehilsen (dato/tidszone). Alle BESTÅET
Tid måles fra sidestart; velkomstanimationen (ca. 6,3 s) går forud. Vist = #julehilsen får klassen `vis`.

| Test (dansk tid) | Forventet | Resultat |
|---|---|---|
| 28/11 12:00 | ingen | BESTÅET (ingen, pop op ved 7,5 s) |
| 28/11 23:30 (UTC 22:30 28/11) | ingen | BESTÅET |
| 29/11 00:30 (UTC 23:30 28/11, UTC-grænse) | ja | BESTÅET ("29. november") |
| 29/11 12:00 | ja | BESTÅET |
| 15/12 | ja | BESTÅET ("15. december") |
| 31/12 23:30 (UTC 22:30) | ja | BESTÅET ("31. december") |
| 1/1-2027 00:30 (UTC 31/12 23:30, UTC-grænse) | nej | BESTÅET (ingen) |
| 1/1-2027 12:00 | nej | BESTÅET |
| Systemtidszone Pacific/Auckland og America/Los_Angeles (samme absolutte tidspunkter) | uændret | BESTÅET (følger Europe/Copenhagen, ikke enhedens zone) |
| Varighed | ca. 5,5 s | BESTÅET (målt 5,41 til 5,57 s) |
| Pop op efter julehilsen | vinter-pop op | BESTÅET (vises ca. 1,0 s efter luk; 420 ms luk + 600 ms forsinkelse) |
| Skip-knap | lukker straks | BESTÅET (skjult efter 123 ms, pop op efter 1,15 s) |
| Escape | lukker | BESTÅET |
| Pop op-rotation | skifter budskab | BESTÅET (slide 0 til 1 efter 4,6 s) |
| Velkomstanimation springes over, derefter julehilsen | ja | BESTÅET |
| prefers-reduced-motion | stadig ca. 5,5 s, ingen snefnug | BESTÅET (5,50 s) |
| Åbning kl. 23:59:55 og midnat nås under intro | julehilsen sprunget over, pop op vises | BESTÅET (genkontrol i `vis()`) |
| Billedet 404 | springer direkte videre, ingen hængende skærm | BESTÅET |
| Retur fra lykkehjul.html (referrer) | hverken julehilsen eller pop op | BESTÅET |
| Ingen JS-fejl, ingen eksterne kald | | BESTÅET |

Bemærk: Julehilsen vises ved hver åbning/genindlæsning i perioden (tilsigtet jf. kommentar i koden). Auto-fra 1. jan 2027 virker via datotjek, ingen manuel rettelse nødvendig.

Julehilsen-layout (kugle, dato, "Spring over" inde i viewport, ingen vandret scroll): iPhone 390x844, SE 320x568, iPad 820x1180, Android 412x915, desktop 1280x800. Alle BESTÅET (globe og skip-knap inden for viewport; dato `scrollWidth` = bredde, ingen afklipning). Se s_jul_*.png.

### 2. Registrér din score. BESTÅET (bortset fra F1 og B1)
- Åbning via Oversigt-ark: BESTÅET. Arket har 8 felter: Kontakt, Links, FAQ, Næste, Registrér din score, Drej & vind, Ekstra, Medlemskab.
- Billedguide: 3 billeder (golfbox-guide-1/2/3.jpg), alle hentes (naturalWidth 640) og vises 316 px bredt på iPhone. BESTÅET.
- Link til GolfBox: `https://www.golfbox.dk/`, `target=_blank`, `rel=noopener noreferrer`. BESTÅET.
- Faner (Billedguide/Øv dig/Forklaring): klik og piletaster (ArrowRight flytter fokus og fane), `aria-selected` skifter. BESTÅET.
- Forklaring: 7 `details` åbner/lukker. BESTÅET.
- Stableford i UI: 276 tilfældige kombinationer (handicap 0..45 alle tal, 6 slag-mønstre hver med tomme felter, "Strøg" og slag 1..12) sammenholdt med uafhængig reference: Point, slag og huller udfyldt samt sum af rækkepoint stemte i alle 276 (0 fejl). BESTÅET.
- Tildelte slag, prikker: hcp 20 giver 2 slag på de fleste huller og 3 på index 1 og 2 (hul 6 og 7). Korrekt.
- Funktionsniveau 9/12/18 huller: summen af `scoreTildelt` over alle huller = handicap for 0..54 for N=9, 12 og 18 (0 afvigelser). Punktværdier: par 4/slag 4 giver 2; par 3/slag 2 giver 4; for høje slag giver 0; Strøg giver 0. BESTÅET.
- Tom input: 0 point, "0/9", ingen målbesked. BESTÅET. Ugyldig input (kun via DOM): se B1. "-5" via DOM giver formelt mere point (kun via DOM).
- Målbesked (18 point): "Du har nået 18 point" / "Der mangler 15 point...". BESTÅET.
- Nulstil: handicap tilbage til 18, alle felter tomme, 0 point, 0/9, "Øvelsen er nulstillet." BESTÅET.
- Intet gemmes/sendes: localStorage/sessionStorage/cookies tomme efter brug, ingen netværkskald fra siden. BESTÅET.
- Layout: score-siden ingen vandret scroll og ingen overlap med bundnav på alle 5 viewports (se punkt 6). Selve siden har dog gammel hero, se F1.

### 3. golfstart-chat.js: 5 nye FAQ-fallbacks. BESTÅET
Testet i iframe med Worker-kald aborteret (fallback aktiv):
- "Hvordan registrerer jeg min score?" giver GolfBox-trin 1 til 5. OK
- "Hvad er Stableford?" giver Stableford-forklaring med formel. OK
- "Hvad er tildelte slag og hulindex?" giver par/hulindex/tildelte slag. OK
- "Hvor finder jeg øvelsesscorekortet?" giver sti Oversigt, Registrér din score, Øv dig. OK
- "Tæller en runde på vinterbanen til handicap?" og "Hvad er en handicapregulerende runde?" giver handicapregulerende/vinterbane-svar (hedged). OK
- Eksisterende: "Hvornår starter Holdplan 2027?" giver 2027-svar. OK
Se dog F2 (cache-bust).

### 4. AI-knap og stemme (mock). BESTÅET
- Knappen hedder "Spørg Golf AI" (undertekst "Din personlige golfassistent"). BESTÅET.
- Mock SpeechRecognition: mikrofonknap vises, samtykke ("Start mikrofon"/"Annuller") vises før første brug, transskription lander i inputfelt ("hvordan registrerer jeg min score"). BESTÅET.
- Mock speechSynthesis med dansk stemme: "Oplæsning" Fra/Til skifter, svaret læses i bidder à under 180 tegn. BESTÅET.
- Lagring: kun `lyg-gs-oplaes` (Til/Fra) i localStorage og `lyg-gs-mic-ok` i sessionStorage; ingen personoplysninger. BESTÅET.
- Worker-kald (POST til workers.dev) fejler pænt og falder tilbage til FAQ; konsol-"errors" er kun de aborterede netværkskald fra min stub (forventet).

### 5. Eksisterende funktioner. BESTÅET (automatiseret røgtest)
- Bundnavigation (Velkommen, Forløbet, Hold, Tilmeld, Oversigt) og alle 12 sider åbner (kun én `.side.vis` ad gangen, ingen JS-fejl).
- Holdplan 2027: sektion "Begynderhold 2027" med 2 kort (Begynderhold, Turbo-forløb); 2026-sektion med 12+2 kort. Se B3 om teksten "november 2026".
- Vej til golfkortet (7 trin), Begyndermix, 18 Stableford-point-mål, Mit hold/Næste (Næste-siden med "Tillykke, du har bestået", hold-vælger åbner med 3 valg), Kontakt (mentorer/Brasserie/tlf./mail), FAQ, Links (GolfBox, DGU, apps m.m.): findes og er intakte.
- Velkomstvideo: `lyg-begynder-velkomst.mp4` åbner, readyState 4, varighed 12,0 s, ingen fejl.
- Sponsorstribe (GolfBox, Brasseriet, Golfeksperten, Lyngbygaard Golf): vises over bundnav, ingen overlap.
- Lokale ressourcer: alle refererede lokale filer findes (billeder, ikoner, js, mp4, manifest). Alle `onclick`-funktioner er defineret.
- Lykkehjul: kun eksisterende lykkehjul.html via Oversigt ("Drej & vind"); ingen Lykkehjul/Fastholdelse 365-funktion fundet (søgning efter "Fastholdelse" giver 0 hits i index.html og golfstart-chat.js). BESTÅET.

### 6. Viewports (ingen vandret scroll, ingen overlap med bundnav). BESTÅET
For hver af 11 sider ved iPhone 390x844, SE 320x568, iPad 820x1180, Android 412x915 og desktop 1280x800: `scrollWidth - innerWidth` = 0 og indholdets bund ligger mindst 247 px over bundnavigationen når der er scrollet til bund. AI-knappen overlapper ikke bundnav (afstand 64 px) på nogen viewport. Konsol: ingen fejl. Pop op-skærmbilleder: s_pop_*.png.

### 7. Service worker. BESTÅET
- Registrering: scope `/`, `sw.js` aktiv og controller efter reload. BESTÅET.
- Cache-navn: kun `lyg-begynder-5.9`. BESTÅET.
- Gammel cache slettes ved aktivering (test med 5.8-SW opdateret til 5.9: 5.8 slettet). BESTÅET.
- Offline-fallback (andet besøg): /index.html og / giver 200 og fuld app inkl. score-siden; ukendt URL under navigation giver index.html. BESTÅET. Se B4 for første besøg.
- Ingen POST/eksterne kald i cache (0 ikke-GET/eksterne poster); POST bliver ikke opfanget af SW. BESTÅET.
- Manifest: 200, 3 ikoner (192, 512, 512 maskable, korrekte pixelstørrelser; apple-touch-icon 180x180). BESTÅET.

### 8. GDPR/datasikkerhed/omkostninger. BESTÅET
- localStorage-nøgler i koden: valgt hold-id, `lyg_pwa_vist`, `lyg_video_set`, `lyg-gs-oplaes` (+ testtid kun ved ?pilot=1). Ingen navne, e-mails, telefonnumre eller scores. Efter normal brug var localStorage tomt (inden valg af hold).
- Registrér din score: intet gemt, intet sendt (verificeret).
- Ingen nye eksterne kald i V5.9: eneste hosts i koden er eksisterende (golfbox.dk, lyg.dk, DGU m.fl. links og de to eksisterende workers.dev-endpoints). Julehilsen-billedet og guide-billeder er lokale. Ingen eksterne requests ved sidens indlæsning (0 blokerede ved normal brug).
- Ingen API-nøgler i frontend (Worker-URL'er er offentlige endpoints; "Ingen API-nøgler i frontend" står i kommentar; ingen nøgler fundet).
- Tilmeldingsformularen bruger `mailto:` (eksisterende, intet backend).
- Nye løbende omkostninger: ingen (statiske filer, ingen ny tjeneste). Den eksisterende Worker/AI-brug er uændret.
- Nordic Operations-credit i footer findes (© 2026 Nordic Operations).

## Kun på fysiske enheder (IKKE testet her)
Følgende kan ikke afgøres i emulering og skal testes manuelt:
- iPhone Safari og installeret PWA (Add to Home Screen): safe-area/hak-håndtering på julehilsen, 100svh/adresselinje, SW-registrering i PWA-tilstand, ikon (apple-touch-icon) og splash, video-afspilning/playsinline, snefnug-ydelse (canvas, batteri).
- Android Chrome: installationsprompt/ikon (maskable), SW-opdatering ved genåbning, ydelse.
- Rigtig mikrofon og rigtig Web Speech: tilladelsesdialog, dansk genkendelse, iOS' stemmer/oplæsning (kun mock testet her).
- Rigtig AI-Worker (svar fra Cloudflare) og eksterne links (GolfBox, DGU, lyg.dk, Facebook m.fl.) kunne ikke kaldes uden netværk.
- Rigtig tilstand "lav strøm"/reduceret bevægelse på enhed (emuleret her).
