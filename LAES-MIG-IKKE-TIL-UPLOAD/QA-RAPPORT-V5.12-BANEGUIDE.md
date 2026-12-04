# QA-RAPPORT – LYG-Begynder V5.12 »Baneguide« (uafhængig test)

Testet: /tmp/v59 (index.html, sw.js, 18 baneguide-billeder, 9-hulsbanen-Baneguide.pdf). Ingen filer i /tmp/v59 er ændret. Test mod egen server (port 8851 = uændret v59; port 8852 = kopi i /tmp/qa512/copy59, kun brugt til SW-versionsskift). Scripts og skærmbilleder: /tmp/qa512 (t*.mjs, shots/).
Metode: Playwright/Chromium (emuleret mobil/touch, CDP Input.dispatchTouchEvent til pinch/swipe). Eksterne requests blev aborteret; 0 nye eksterne kald fra baneguiden. Pop-ups slået fra via routing ved funktionstest (rå side testet separat).

## Samlet vurdering
Baneguiden er funktionelt solid: alle data og billeder er korrekte, offline virker, ingen JS-fejl, ingen horisontal scroll, alle knapper >=44 px, og forsiden/øvrige sider er byte-identiske med V5.8-markup. Jeg fandt ingen blokerende fejl. 2 reelle småfejl (F1, F2), 1 UX-svaghed (F3) og nogle lavprioritets-observationer. Kan frigives efter stillingtagen til F1-F3.

## Skelnen: emuleret vs. fysisk
- AUTOMATISERET/EMULERET (udført): alt nedenfor markeret BESTÅET/FEJLET.
- KUN PÅ FYSISKE ENHEDER (IKKE testet, må ikke regnes for bestået): iPhone Safari + hjemmeskærm-PWA (SW/Cache API-kvote, 7-dages iOS-oprydning af script-skrevet lager, PDF i ny fane i standalone uden tilbage-knap), Android Chrome (hardware-tilbageknap lukker ikke zoom – ikke håndteret i koden, men uafprøvet), ægte multitouch-pinch/træghed/momentum, Safari-specifik touch-action/overscroll, safe-area (hak/home-indikator) på zoomlinjen, faktisk ydeevne på ældre telefoner, VoiceOver/TalkBack, faktisk lysstyrke/udendørs kontrast, GitHub Pages-hosting (sti-scope /LYG-Begynder/, cache-headers).

## (1) Data- og billedverifikation – BESTÅET
| Test | Resultat | Evidens |
|---|---|---|
| Par + Hcp for 9 huller mod PDF-tekst | BESTÅET | pdftotext -layout side 1-9: Par/Hcp = 4/5, 4/2, 3/8, 4/4, 3/7, 4/1, 3/9, 4/6, 4/3 – identisk med BANEGUIDE_CONFIG |
| 45 afstande (9 huller x 5 tee 19/21/22/24/26) | BESTÅET | script /tmp/qa512/cmp.py parser PDF-tekst med koordinater (pdftotext -bbox, tee-label -> nærmeste tal på samme linje) og sammenligner med config: 9/9 huller identiske, 0 afvigelser (også hul 7, hvor PDF-tekstlaget er splittet) |
| Visuel kontrol mod renderede PDF-sider (pdftoppm -r 120) | BESTÅET (stikprøve+montage) | Hul 7 set i fuld størrelse; alle 9 sider set samlet i montage (/tmp/qa512/pdf-montage.jpg): tal i højre kolonne svarer til config. NB: de 9 sider er ikke gennemset hver for sig i fuld størrelse – tallene er sikret via tekstlaget (ovenfor) + montage |
| App-DOM viser config-værdierne for hvert hul | BESTÅET | gennemklik 1-9 med Næste: par, hcp, 5 tee-rækker, alt-tekst og billed-URL udskrevet pr. hul; svarer til config/PDF |
| Banetegning/green for hul N er hul N | BESTÅET | pixel-sammenligning af de billeder, der er indlejret i PDF-side N (pdfimages), mod baneguide-hulN-bane/green.jpg: bedste match er altid hul N (gennemsnitlig afvigelse 0,9-2,3 mod >=18 for ethvert andet hul). Ingen forvekslede billeder. Alle 18 = 984x1938 / 984x984, progressive JPEG |
| App-DOM: billeder der vises for hul N | BESTÅET | src indeholder hulN for både bane og green ved alle 9 (også efter 12 hurtige tryk på Næste: hul 9, bane 9, green 9, localStorage 9) |
| Optimeret PDF = original | BESTÅET | 9 sider, samme tekst (md5 af pdftotext identisk), sidegengivelse afviger <0,6 (JPEG-støj); 5,39 MB mod 41 MB; serveres som application/pdf. Ingen forfatter-/personmetadata i PDF eller JPG (kun XMP-datoer + uuid) |
| Kun 9-hulsbanen, ingen GPS/GolfBox-integration | BESTÅET | kodegennemgang: ingen geolocation, ingen fetch ud over egne billeder |

## (2) Funktion, layout og input
| Test | Resultat | Evidens |
|---|---|---|
| Ingen vandret scroll: 390x844, 320x568, 412x915, 820x1180, 1280x800, 844x390 | BESTÅET | scrollWidth == clientWidth på alle seks |
| Knapper >=44 px (vælger 46, Forrige/Næste 50, Zoom >=44, PDF 50, zoomlinje 48) | BESTÅET | målt på alle seks visninger: 0 for små |
| Intet overlap der gør Forrige/Næste/Zoom/PDF ubrugelige (bundnav, sponsorstribe, AI-knap) | BESTÅET med forbehold | elementFromPoint (15 punkter pr. knap): alle 7 kontroller 15/15 ramt når de scrolles til skærmens midte/øvre del på alle viewports. Forbehold: ved scrollY=0 på 390x844 dækker AI-knappen delvis »Næste hul« (10/15 punkter frie) – løses ved scroll; se F3. Nederst på siden når alle kontroller ovenfor bundnav |
| Zoom: knapper +, −, Nulstil, Luk | BESTÅET | skala 1->2,56->1,6; max 5, min 1 |
| Zoom: pinch ind/ud (CDP, to fingre) | BESTÅET (emuleret) | skala 1->4->1. Ægte fingre/træghed: fysisk test |
| Zoom: dobbelttryk ind/ud, mus-dblclick, hjul | BESTÅET | 1->2,5->1; hjul 2,5->2,875; siden bag scroller ikke ved hjul. Se F6 (følsom timing) |
| Zoom: pan-grænser | BESTÅET | ved skala 5 klemmes x til ±780 px (grænse); billedet kan ikke trækkes ud af visningen |
| Zoom: Escape, fokus ind/tilbage, fokusfælde (Tab/Shift+Tab), +/- taster, piletaster skifter ikke hul | BESTÅET | fokus på Luk ved åbning, tilbage på Zoom-knap ved lukning; Tab bliver i dialogen |
| Zoom: scroll-lås frigives | BESTÅET | html overflow 'hidden' mens åben, '' efter Luk/Escape; scrollY uændret |
| Zoom ved rotation mens åben (390->844x390) | BESTÅET | billedet passer (163x322 i 844x322 scene), knapper 48 px og synlige |
| Zoom viser 984-px original (bane + green) og kan åbnes ved tryk på billedet | BESTÅET | z-img = hulN-bane/green.jpg |
| Swipe: vandret venstre/højre skifter hul; grænser 1/9 | BESTÅET | CDP touch; ingen ombrydning ved 1 og 9 |
| Swipe: lodret, lille drift, kort (40 px), langsom (>700 ms), diagonal dy=150 skifter ikke | BESTÅET | hul uændret, lodret swipe scroller siden |
| Swipe i vælger-strimlen skifter ikke hul | BESTÅET | 10/10 swipes (skiftevis retning): 0 skift, strimlen scroller selv. (En tidlig kørsel gav et falsk skift pga. sideskrolle-træghed i min test; gentaget isoleret 10x uden fejl) |
| Swipe over banetegning/green virker; swipe i zoomvisning skifter ikke hul | BESTÅET | |
| Tastatur: piletaster, Enter/Space på knapper, Tab-rækkefølge | BESTÅET | pil skifter hul når fokus er i baneguiden; fokus bliver på knappen efter skift; Tab: 9 hulknapper > Forrige > Næste > Zoom > Zoom > Forrige > Næste > PDF |
| A11y: labels, aria-current, aria-disabled, alt | BESTÅET | »Hul N«-labels, kun ét aria-current, aria-disabled på Forrige(1)/Næste(9), alt på bane (inkl. par/tees) og green, dialog role/aria-modal/label |
| Kontrast (tekst) | BESTÅET | beregnet: brødtekst 5,3-12,2:1, guldtekst 5,6:1, aktiv knap 9,5:1, PDF-knap 6,3:1 (alt >=4,5) |
| Kontrast (fokusring/knapkant #c9a84c på creme #fbf6ea) | FEJLET (lav) | 2,12:1 < 3:1 (WCAG 1.4.11) – se F4 |
| Forrige/Næste-knap nederst + øverst, Forrige/Næste-hul tilstand | BESTÅET | |
| Proens anbefaling (BANEGUIDE_CONFIG.huller[].pro, PRO_NAVN, TEE_NAVNE) | BESTÅET | tom = skjult på alle huller; udfyldt hul 3 viser boksen med »Proens anbefaling – Morten«; HTML i feltet vises som ren tekst (textContent, ingen XSS: __xss=0); tee-navne virker |
| Design grønt/gyldent, mobilvenligt, ét hul ad gangen | BESTÅET (vurdering) | skærmbilleder shots/bgA-*.png, bgB-*.png |
| Åbn original PDF-knap | BESTÅET online / se F2 offline | href 9-hulsbanen-Baneguide.pdf, target=_blank, rel=noopener noreferrer, 200 application/pdf |

Bemærkning 844x390 (liggende): kun ca. 210 px er synligt mellem topbjælke og sponsor/bundnav (eksisterende layout) – brugbart via scroll og Zoom, men trangt.

## (3) Offline – BESTÅET (med F1/F2/F5)
| Test | Resultat | Evidens |
|---|---|---|
| SW registreret, styrer siden | BESTÅET | registration scope /, active; controller=true efter første indlæsning og efter reload |
| Cache »lyg-baneguide-1« med 18 billeder | BESTÅET | 18 nøgler, alle på formen hulN-bane/green.jpg?v=5.12 (præcis de URL'er siden bruger) |
| setOffline(true)+reload: app + alle 9 huller (bane+green) + zoom | BESTÅET | alle 18 naturalWidth 984 (bane 984x1938, green 984x984); zoom viser billedet |
| Offline kun fra baneguide-cachen (SW's egen cache renset for billeder) | BESTÅET | alle 18 vises stadig |
| Cache bevares ved SW-versionsskift | BESTÅET | VERSION 5.12->5.13: gammel »lyg-begynder-5.12« slettet, »lyg-baneguide-1« bevaret med 18 |
| Første besøg (SW ikke-blokerende) / uden SW | BESTÅET | baneguiden virker uden SW (kørt med serviceWorkers:'block'); cachen fyldes af siden selv (18 stk.) |
| Dataspar (navigator.connection.saveData=true) | BESTÅET | ingen baneguide-cache oprettes, intet statustekst; billeder hentes normalt |
| caches-API afviser/mangler | BESTÅET | ingen JS-fejl, appen og alle huller virker online; statustekst tom |
| Offline-meddelelse ved delvis fejl | FEJLET | F1 |
| Offline »Åbn original PDF« | FEJLET | F2 |

## (4) localStorage – BESTÅET
- Nøgle: kun 'lyg-baneguide-hul' oprettes (ingen andre nøgler, cookies eller sessionStorage fra baneguiden).
- Gemmer kun hultal 1-9 (som tekst). Ved indlæsning: '0','abc','99','-1','','NaN','1e1','10' -> hul 1 uden fejl og den ugyldige værdi overskrives med '1'. '9','1' -> korrekt. (F7: '5abc'->5, '4.7'->4, '  7'->7 accepteres af parseInt – harmløst, kun tal gemmes.)
- localStorage kaster (SecurityError på get/set): baneguiden virker (hul skifter, ingen fejl fra baneguiden). NB: i den test kaster eksisterende kode uden for baneguiden to ufangede 'denied'-fejl FØR baneguiden åbnes – eksisterende, ikke V5.12 (se F9).

## (5) Eksisterende funktioner
| Test | Resultat | Evidens |
|---|---|---|
| Forsiden og øvrige sider uændret | BESTÅET | /tmp/v58 er en ældre base (V5.8), så V5.11-forsiden kan ikke sammenlignes 1:1; men markup for #side-velkommen, forloeb, hold, tilmeld, kontakt, links, faq, naeste, ekstra, medlemskab er BYTE-IDENTISK mellem v58 og v59. Eneste markup-forskel uden for baneguiden: menu-ark (ny tile + grid-regel for 8. element) |
| Oversigt-arket: 9 felter | BESTÅET | Kontakt, Links, FAQ, Næste, Registrér din score, Baneguide, Drej & vind, Ekstra, Medlemskab (+ Send et forslag). Ark scroller (320x568: 726/432 px); alle 9 nås og er >=44 px på 320x568, 390x844, 844x390, 1280x800; Baneguide-tile åbner siden og lukker arket |
| Alle sider via skiftSide + bundnav (Velkommen/Forløbet/Hold/Tilmeld/Oversigt) | BESTÅET | alle 12 sider vises, ingen vandret scroll, bundnav 49 px, ingen links med tom/#/javascript:-href |
| Registrér din score, Holdplan, Mit hold/Næste, FAQ, kontakt, links, sponsor, GolfBox-links, lykkehjul-link | BESTÅET (røgtest) | sider åbner uden fejl, sponsorstribe synlig, lykkehjul.html findes; dybdetest af de enkelte funktioner er ikke udført (uændret kode) |
| AI-knap + chat-iframe | BESTÅET | knap åbner iframe golfstart-chat.html?v=5.9 (538 px høj) |
| Julehilsen, vinterintro/sne (rå side, dec 2026) | BESTÅET | intro med snefnug + vinterfoto, derefter julehilsen »4. december« med »Spring over« |
| Velkomstvideo | DELVIST | knappen findes; videoen peger på en ekstern github.io-URL (eksisterende) – aborteret i testen, ikke afspillet |
| Ingen JS-fejl i konsollen | BESTÅET | 0 pageerror/console.error i alle online-kørsler (offline-kørsler giver forventede net::ERR_*) |
| Ingen døde links/filer fra baneguiden | BESTÅET | alle lokale refs fra baneguiden findes: 18 JPG, PDF, sw.js, manifest, ikoner |
| Eksisterende dødt filhenvisning | OBSERVATION | CSS-variabel --foto-fairway: url('assets/hold/fairway.jpg') mangler (findes også i v58; ikke V5.12) |

## (6) GDPR / datasikkerhed / omkostninger – BESTÅET
- Ingen nye eksterne kald: 0 http(s)-URL'er i baneguide-blokken udover det eksisterende GolfBox-link på score-siden; alle fetches går til egen oprindelse. Ingen tredjepartsfonte/CDN/analytics.
- Eneste lagrede data: hultal 1-9 i localStorage; ingen personoplysninger, cookies eller identifikatorer. Pro-tekst gengives med textContent.
- Ingen ekstra drift/omkostning (statiske filer). SW kalder ikke Worker/GolfBox. Lager: ca. 5,5 MB (baneguide-cache) + evt. kopi i SW-cache (F5).

## Fejl og forslag
**F1 (lav-middel) – Offline-teksten lover for meget ved fejl.** Hvis nogle billeder ikke kunne gemmes (netværk, 404, kvote), står der alligevel »Baneguiden er gemt og kan bruges uden forbindelse.«
Reproduktion: blokér fx fetch af hul5-green.jpg/hul7-green.jpg og få hul3-bane.jpg til at give 404 (t16.mjs), åbn baneguiden og vent 5 s -> cachen har 15/18, teksten siger alligevel »gemt«. Samme ved caches.put-kvotefejl: 0 af 18 gemt, tekst siger »gemt« (t15.mjs).
Rettelse (index.html, funktionen offline()): `fetch(u).then(r=>{if(r&&r.ok)return c.put(u,r);fejl++}).catch(function(){fejl++})`, og afslut med at tælle nøglerne igen (`c.keys()`) og kun vise »gemt« hvis alle 18 findes; ellers tom tekst eller »Baneguiden er kun delvist gemt – åbn den igen med forbindelse«. Fejlede billeder forsøges automatisk ved næste besøg (logikken med `mangler` findes allerede).

**F2 (lav-middel) – Offline »Åbn original PDF« åbner appen i stedet for PDF'en.** Når PDF'en ikke har været åbnet før og der er ingen forbindelse, åbner target=_blank en ny fane med URL .../9-hulsbanen-Baneguide.pdf men indholdet er index.html (titel »LYG-Begynder«) – sw.js' fallback for navigations-requests returnerer index.html (t22.mjs).
Rettelse i sw.js catch: `if (req.mode==='navigate' && /\.pdf$/i.test(url.pathname)) return Response.error();` (eller en lille tekstside »PDF'en kræver forbindelse«) før index.html-fallbacken; evt. i baneguiden: hvis navigator.onLine===false, vis en kort tekst ved knappen i stedet for at åbne. Bemærk også at SW network-first cacher PDF'en (5,39 MB < MAX_BYTES 6 MB) når den først er åbnet – det er acceptabelt, men giver ekstra lager.

**F3 (UX, middel-lav) – Efter Forrige/Næste scrolles siden til toppen (hero), ikke til hullet.** gaa() kalder window.scrollTo(0,0). Siden har hero + fliser over baneguiden, så på 390x844 og 320x568 ligger hullets Par/Hcp/afstande under skærmbilledets nedre kant efter hvert skift (kun vælger + Forrige/Næste er synlige; AI-knappen dækker delvis Næste). Forslag: scroll til toppen af vælgeren/kortet i stedet (`$('bg-vaelg').scrollIntoView({block:'start'})` med margin for den faste topbjælke), så hullet er i synsfeltet efter hvert skift. (Ved skift via vælgerknap scrolles der ikke, hvilket er fint.)

**F4 (lav, a11y) – Fokusring/knapkanter #c9a84c på creme er 2,12:1** (kræver 3:1). Forslag: fokusring #1a3d1a eller #8a6d1a (>=3:1), evt. dobbelt ring (mørk + guld).

**F5 (lav, info) – Dobbelt lager og ingen oprydning af gamle billed-URL'er.** (a) Billederne ligger både i SW's egen cache (lyg-begynder-5.12, 23 poster) og i lyg-baneguide-1 – ca. 2x5,5 MB (+5,4 MB hvis PDF åbnes). (b) Ved nyt ?v= (VERSION) tilføjes 18 nye URL'er uden at de gamle slettes, medmindre OFFLINE_CACHE-navnet også skiftes manuelt (så ligger den gamle cache i evighed, da sw.js bevidst ikke sletter lyg-baneguide-*). Forslag: slet i offline() poster i cachen som ikke er på listen (`ks.filter(k=>!liste.includes(...)).forEach(c.delete)`), og/eller lad SW udelade /baneguide-hul*-filer fra sin egen cache.

**F6 (lav) – Gestus-detaljer.** (a) Dobbelttryk i zoom registreres ud fra tid mellem pointerdown (<320 ms) uden at tjekke afstand eller at forrige berøring var et tryk: et træk efterfulgt af tryk inden 320 ms toggler zoom (observeret i test). (b) Hul-swipe udløses ved dx>60 px og dx>1,8·dy, dvs. også ved ca. 29° skråt (dx 240/dy 80 skiftede hul); lodret scroll med lidt drift (dx 30/dy 400) skiftede ikke. Eventuelt skærp til 2,5 – afprøv på fysisk enhed.

**F7 (kosmetik) – parseInt accepterer '5abc'/'4.7'.** Kun tal gemmes af appen selv, så ingen risiko; evt. `/^[1-9]$/.test(v)` for strenghed.

**F8 (a11y, lav).** (a) aria-live="polite" ligger på hele kortet -> skærmlæser oplæser alt (hul, par, hcp, 5 tee, alt-tekster) ved hvert skift; overvej kun at annoncere »Hul N, par X, hcp Y« i et skjult live-område. (b) Sidetitlen »Baneguide · 9 huller« er en div (.sek-titel), ikke en overskrift; første overskrift i baneguiden er h3. (c) Siden bag zoom-dialogen er ikke inert (fokusfælde i koden dækker tastatur). (d) Piletaster virker kun når fokus er inde i baneguiden. Ingen af delene er blokerende.

**F9 (eksisterende, ikke V5.12).** Med localStorage der kaster fås to ufangede 'denied'-fejl ved start, før baneguiden åbnes (privat tilstand i visse browsere); manglende assets/hold/fairway.jpg (CSS-variabel); velkomstvideoen peger på ekstern github.io-URL i stedet for den lokale lyg-begynder-velkomst.mp4. Medtaget til orientering – uden for scope.

## Det jeg IKKE har testet
- Alle fysiske enheder (se øverst); ægte touch-træghed; hjemmeskærm-PWA; iOS lagerkvoter.
- Hash/historik/tilbage-knap i baneguiden; zoom + Android tilbage-knap.
- Dybdetest af eksisterende funktioner (score-guide, Holdplan, Mit hold, FAQ-søgning, forslagsformular, lykkehjul-spil, AI-svar, video-afspilning) – kun røgtest, da koden er uændret.
- Ydeevne på langsom forbindelse (ingen throttling-måling).
