# AI videndeling — design

Dato: 2026-12-03 · Repo: `arma-dania/ai-videndeling` · Udgangspunkt: `arma-dania/Videndeling`

## Hvorfor

En gruppe undervisere arbejder mere med AI end deres kolleger og skal hjælpe
dem videre med AI. Gruppen skal **inspirere hinanden** med det, de selv har
lavet med AI. Det kan være til undervisningen eller til deres egen
forberedelse. I dag deles det tilfældigt i Teams og går tabt. Platformen
samler det i ét katalog, hvor man kan søge.

Indholdet er to slags:

- **Videoer**, som typisk ligger i Panopto (bruges sammen med Moodlerooms),
  men også kan ligge på YouTube, i Teams/Stream, på Loom el.lign. AI'en kan
  hverken se eller høre en video, og Panopto og Teams ligger bag skolens login.
- **Websites**, som kollegerne har lavet med AI, fx små læringssider på
  Netlify. De er offentlige. AI'en kan læse dem, og kollegerne kan selv klikke
  ind og afprøve dem.

## Mål

1. Man kan dele en video eller et website på under et par minutter.
2. Man finder inspiration **ud fra formålet først** (hvad det skal bruges til),
   derefter efter værktøj og fag.
3. Er der lyst til det, kan man vise *hvordan* noget er lavet, så andre kan
   gøre det samme.
4. Siden er lukket for alle andre end gruppen med én fælles kode.

## Ikke-mål (i første version)

- Adgang for de øvrige kolleger. Platformen er kun for gruppen til at starte
  med.
- Kommentarer og likes. Samtalen foregår i Teams.
- Personlige logins.
- Upload eller vedhæftning af filer, Teams-mappen og udtræk af tekst fra
  PowerPoint, Word og PDF. Disse dele af Videndeling fjernes.
- Flytning af data fra Videndeling. Kataloget starter tomt.

## Anti-mål (fejl, selv om siden virker)

- At dele føles tungt, så folk opgiver det.
- At AI'en **finder på** indhold om en video, den ikke har set.
- At den eksisterende Videndeling bliver ændret eller brudt.

## Fremgangsmåde

Overvejet:

- **A. Kopiér Videndeling til et nyt repo og tilpas det.** Valgt. Det er
  hurtigt, bygger på kode, der kører i drift, og Videndeling bliver ikke rørt.
  Ulempen er, at fejlrettelser skal laves to steder.
- **B. Én fælles kodebase med en indstillingsfil for hver platform.** Fravalgt.
  Videndeling skulle ombygges, mens den er i brug, og de to grupper har
  allerede forskellige behov.
- **C. Én statisk HTML-fil uden server (som PESTLE-værkstedet).** Fravalgt.
  Den kan ikke have en fælles database eller en skjult API-nøgle.

## Hvad der genbruges fra Videndeling

Kopiér hele `arma-dania/Videndeling` som udgangspunkt (Vite + React,
Netlify Functions og Netlify Blobs) og behold:

- `netlify/functions/ai.mjs` (samme model og loft; websøgning er ikke
  nødvendig, men må blive),
- `netlify/functions/lager.mjs` og `src/lager.js` (nyt præfiks og butiksnavn,
  se nedenfor),
- `netlify/functions/hent-side.mjs` (henter offentlige websider til AI'en),
- `netlify/lib/adgang.mjs` (kodetjek på serveren med `VIDENDELING_KODE`).
  *(Mit valg:)* Den nye kopi lukker helt, når variablen mangler: svar 500 med
  "VIDENDELING_KODE mangler" i stedet for at lukke alle ind.
- semantisk søgning: man skriver sit behov som en sætning, og AI'en finder
  opslagene og begrunder kort hvert fund, med almindelig tekstsøgning som
  reserve,
- hvert opslag under sin egen nøgle, sletning som markering, **Fortryd** og
  **Slettede opslag** med gendannelse,
- redigering af opslag (alle i gruppen må rette og slette alle opslag),
- links åbner i ny fane (siden skal kunne stå i en Teams-fane).

Fjern: filvedhæftning (`jszip`, `pdfjs-dist`, `læsFil` m.m.), Teams-mappen
(`VITE_TEAMS_MAPPE`), den faste navneliste (`STANDARDNAVNE`,
`vidensdeling:navne`), flytningen af det gamle katalog (`flytGammeltKatalog`)
og de faste fagområder for Markedsføringsøkonom.

## Landingsside og login

Den første side, man ser, så længe man ikke er logget ind:

```
AI videndeling

Her deler vi videoer og websites, vi selv har lavet med AI – til
undervisningen og til forberedelsen. Lad dig inspirere, og del det,
du selv har prøvet.

Dit navn   [                ]
Kode       [ ••••••         ]
           [ Gå ind ]

① Del et link   ② AI'en beskriver det   ③ Kollegerne finder det ved at søge
```

- **Navnet** skrives frit af den enkelte. Det gemmes i browseren
  (localStorage) og udfyldes automatisk i formularen, hvor det kan rettes.
  Der er ingen navneliste.
- **Koden** tjekkes på serveren. Ved forkert kode vises en tydelig fejl på
  landingssiden. Rigtig kode gemmes i browseren som i Videndeling, så man kun
  logger ind én gang pr. computer eller browser. Teams-fanen åbner derefter
  direkte i kataloget.
- Er koden gemt, men senere ændret i Netlify (svar 401), kommer man tilbage til
  landingssiden med navnet udfyldt.
- Et lille link "Log ud" eller "Skift navn" i toppen sletter den gemte kode og
  det gemte navn.

## Et opslag

| Felt | Indhold |
|---|---|
| `id` | som i Videndeling |
| `art` | `"Video"` eller `"Website"` |
| `titel` | kort titel |
| `beskrivelse` | 2–4 sætninger på dansk |
| `formaal` | `"Til undervisningen"` eller `"Til forberedelsen"` |
| `vaerktoejer` | liste af mærker, fx `["Claude", "Netlify"]` |
| `fag` | valgfri liste af mærker, fx `["Markedsføring"]` |
| `saadan` | valgfri tekst: "Sådan lavede jeg det" |
| `kilde` | det, den delende selv skrev: for video `{viser, brug}`, for website uden læsbar tekst `{om}`; ellers tom |
| `links` | liste af `{url, navn}`; første link er hovedlinket |
| `navn` | den, der deler (fritekst) |
| `dato` | ÅÅÅÅ-MM-DD |
| `slettet` | dato, hvis slettet |

Nøgler i Netlify Blobs: butikken `ai-videndeling`, opslag under
`aividendeling:opslag:<id>`. Lagerfunktionen afviser andre præfikser.

**Mærker (værktøj og fag):** Man skriver mærker frit. Mærker, der allerede er
brugt i kataloget, foreslås, mens man skriver, så "Claude" og "claude" ikke
bliver to mærker (sammenlign uden forskel på store og små bogstaver, og brug
den først brugte stavemåde). Som startforslag til værktøjer bruges Claude,
ChatGPT, Copilot, Gemini, NotebookLM, Canva og Netlify.

## Dele et website

1. Navn (udfyldt) og dato (i dag).
2. Link til websitet. Flere links er tilladt, som i Videndeling.
3. "Lad AI'en læse websitet": `hent-side` henter teksten, og AI'en foreslår
   titel, beskrivelse, formål, værktøjer og fag. Mærker, der allerede findes i
   kataloget, sendes med, så AI'en genbruger dem.
4. Man retter forslaget og kan udfylde "Sådan lavede jeg det" (valgfrit,
   foldet ud som et ekstra felt).
5. Gem.

Hvis websitet er bygget, så teksten først dukker op med JavaScript (typisk for
React-sider og nogle Claude-artifacts), får `hent-side` næsten ingen tekst
med. AI'en må så **ikke** gætte. Formularen beder i stedet om en eller to
sætninger om, hvad sitet gør, og AI'en bygger beskrivelsen på dem.

## Dele en video

1. Navn og dato.
2. Link til videoen. Alle videolinks er tilladt: Panopto, YouTube,
   Teams/Stream, Loom, Vimeo m.fl.
3. Tre korte felter:
   - **Hvad viser videoen?** (påkrævet)
   - **Hvilket AI-værktøj brugte du?** (mærker)
   - **Hvad kan man bruge det til?** (påkrævet)
4. Formål vælges, og fag kan tilføjes.
5. Knappen "Sæt det op" lader AI'en skrive titel og beskrivelse **kun ud fra
   det, der er skrevet i felterne**. Den henter aldrig selve videoen eller
   siden. For YouTube-links genbruges Videndelings opslag af videoens rigtige
   titel (`hentYouTubeInfo`), som AI'en må bruge til titlen. Beskrivelsen
   bygger alene på felterne. Man kan
   rette resultatet eller springe AI'en over og skrive titlen selv. Springes
   AI'en over, bliver `beskrivelse` de to svar sat sammen ("Videoen viser …
   Kan bruges til …").
   *(Mit valg:)* Svarene gemmes i `kilde`. Redigeringsformularen viser dem,
   og "Sæt det op" kan køres igen derfra. Søgningen bruger dem også.
6. "Sådan lavede jeg det" (valgfrit). Gem.

Formularen begynder med et valg: **Del en video** / **Del et website**.
Indsætter man et link fra en kendt videotjeneste (Panopto, YouTube,
Teams/Stream, Loom, Vimeo), skifter formularen selv til video, men man skal
kunne skifte tilbage.

## Kataloget

```
AI videndeling                                   [+ Del]   Log ud
─────────────────────────────────────────────────────────────────
Hvad leder du efter?  [ skriv det som en sætning …        ] [Søg]

[ Alle ]  [ Til undervisningen ]  [ Til forberedelsen ]
Aktivt mærkefilter: Claude ✕

03.12.26 · Arne                              Til undervisningen
PESTLE-værkstedet – interaktiv øveside til 2. semester
Studerende sorterer forhold, tager quiz og bygger egen analyse…
[Åbn website ↗]   ▸ Sådan lavede jeg det
Website · Claude · Netlify · Markedsføring
```

- **Formål** vises som faneknapper øverst og er hovedfiltret.
- Når man klikker på et mærke (værktøj eller fag) på et kort, filtreres der
  på det mærke. Mærkefiltret kan kombineres med formålsfiltret og fjernes med ✕.
- Sortering: nyeste først som standard. Sortering efter navn bevares fra
  Videndeling.
- Søgningen søger i titel, beskrivelse, mærker og "Sådan lavede jeg det", og
  søgeprompten omskrives til denne gruppe ("undervisere, der deler AI-eksempler
  med hinanden"). Eksempelsøgninger, fx "noget til at lave quizzer med AI",
  "hvordan forbereder andre sig med NotebookLM" og "en interaktiv øveside til
  de studerende".
- Knappen på kortet følger linket: "Se video i Panopto ↗", "Se video på
  YouTube ↗", "Se video i Teams ↗", "Se video på Loom ↗", ellers "Se video ↗"
  eller "Åbn website ↗".
- Tom tilstand: en venlig opfordring til at dele det første eksempel.

## Udseende

Samme udtryk som Videndeling (typografi, kort, knapper og layout), men med en
**anden accentfarve**, så de to Teams-faner kan skelnes. Det er op til
byggeren at vælge farven. Den skal have god kontrast på den lyse baggrund.
Formålene får hver deres dæmpede farve. Siden skal virke i en smal Teams-fane
og på mobil.

## Drift og opsætning

- *(Mit valg:)* Repoet starter med en frisk første commit. Commit-beskeden
  nævner, hvilken commit fra `arma-dania/Videndeling` det er kopieret fra.
  Repoet oprettes af Arne. Netlify-sitet opretter han selv efter READMEs
  vejledning, fordi denne session ikke har adgang til Netlify.
- Nyt Netlify-site koblet til `arma-dania/ai-videndeling`, gren `main`.
- Miljøvariabler: `ANTHROPIC_API_KEY` og `VIDENDELING_KODE` (gruppens kode).
- README på dansk efter samme skabelon som Videndeling: opsætning,
  Teams-fane, data og skift af kode.
- Siden må ikke sætte `X-Frame-Options` (den skal kunne vises i Teams).

## Overladt til byggeren

- Accentfarve og formålenes farver.
- Den præcise ordlyd i prompts og hjælpetekster (dansk, kort, i samme tone som
  Videndeling).
- Hvordan "Sådan lavede jeg det" foldes ud på kortet.
- Hvordan grænsen for "for lidt tekst fra websitet" sættes.
- Om koden tjekkes med et eget lille kald eller med første hentning af
  kataloget.
