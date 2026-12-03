# AI videndeling – byggeplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mål:** Et lukket katalog, hvor AI-gruppen deler videoer og websites, de har lavet med AI. Opslagene inddeles efter formål, værktøj og fag.

**Arkitektur:** Kopi af `arma-dania/Videndeling` (Vite + React, Netlify Functions, Netlify Blobs). Den gamle `src/App.jsx` på 1.900 linjer deles op. Rene funktioner flyttes til `src/model.js` og `src/prompts.js`, så de kan testes med `node --test`. Komponenterne kommer i hver sin fil.

**Tech stack:** React 18, Vite 5, @netlify/blobs, Node 22 (`node --test`), Playwright (forudinstalleret) til slut-tjek.

**Spec:** `docs/superpowers/specs/2026-12-03-ai-videndeling-design.md`

## Globale krav

- Al tekst på siden er på dansk. Sidens navn er **AI videndeling**.
- Blobs-butik `ai-videndeling`; nøglepræfiks `aividendeling:`; opslag under `aividendeling:opslag:<id>`.
- Browsernøgler: `aividendeling:kode`, `aividendeling:navn`.
- Formål: præcis `"Til undervisningen"` og `"Til forberedelsen"`.
- `art`: præcis `"Video"` og `"Website"`.
- Startforslag til værktøjer: Claude, ChatGPT, Copilot, Gemini, NotebookLM, Canva, Netlify.
- Accentfarve `#1D5C87` (dyb `#123F5E`, lys `#EAF2F8`) i stedet for Videndelings rød. Formålsfarver: undervisning `#A8621B`, forberedelse `#5B4B8A`.
- Kun `http(s)`-links må gemmes og vises (`erWebadresse`). Alle links åbner i en ny fane.
- Ingen `X-Frame-Options`, så siden kan ligge i en Teams-fane.
- AI'en må aldrig beskrive en video ud fra andet end det, den delende har skrevet.
- Der arbejdes på grenen `claude/serene-pascal-ahezue`. `main` røres først, når Arne har sagt ja.

## Fokus for review

1. Mærker med forskellige store og små bogstaver ("claude" / "Claude ") skal blive ét mærke med den først brugte stavemåde. Testes i opgave 2.
2. Et website, hvor `hent-side` giver under 200 tegn (React-side eller Claude-artifact), skal vise feltet "Hvad gør sitet?" og må ikke sende en prompt uden kilde. Testes i opgave 3 (prompt) og opgave 6 (e2e).
3. Mangler `VIDENDELING_KODE` på serveren, skal svaret være 500 og ikke adgang. Testes i opgave 1.
4. Gemt kode, der er blevet ugyldig (401 ved indlæsning), skal sende brugeren tilbage til landingssiden med navnet udfyldt. Testes i opgave 6 (e2e).
5. Et videolink fra en ukendt tjeneste (fx `vimeo.com` eller en `.mp4`) skal stadig kunne deles som video, med knappen "Se video ↗". Testes i opgave 2.

---

### Opgave 1: Grundlag – kopi, oprydning og lukket adgang

**Filer:**
- Kopiér alt fra `arma-dania/Videndeling` undtagen `.git` og `README.md`.
- Ret: `package.json` (navn `ai-videndeling`; fjern `jszip` og `pdfjs-dist`; script `"test": "node --test tests/"`).
- Ret: `index.html` (`<title>AI videndeling</title>`) og `public/favicon.svg` (accentfarve).
- Ret: `netlify/lib/adgang.mjs` (lukker, når koden mangler).
- Ret: `netlify/functions/lager.mjs` (`BUTIK = "ai-videndeling"`, `NØGLEPRÆFIKS = "aividendeling:"`).
- Ret: `src/lager.js` (`KODENOEGLE = "aividendeling:kode"`, headeren uændret).
- Test: `tests/adgang.test.js`.

**Grænseflader:**
- Leverer: `adgangNægtet(request: Request): Response | null`. Uden `VIDENDELING_KODE` giver den status 500 med `{fejl: "VIDENDELING_KODE mangler. Sæt den i Netlify under Environment variables."}`.

- [ ] Skriv `tests/adgang.test.js` med tre tests:
  - `uden kode på serveren → 500`
  - `forkert kode → 401`
  - `rigtig kode med æøå (URI-kodet header) → null`
  
  Sæt og nulstil `process.env.VIDENDELING_KODE` i hver test.
- [ ] Kør `npm test`. Forventet: FAIL, fordi "uden kode" giver `null`.
- [ ] Ret `adgangNægtet`.
- [ ] Kør `npm install && npm test && npm run build`. Forventet: testene består, og bygningen lykkes. `App.jsx` er stadig den gamle, så den må gerne importere de fjernede pakker indtil opgave 4. Er det et problem, så fjern de to importlinjer og `læsFil`-afsnittet allerede her.
- [ ] Commit "Grundlag kopieret fra Videndeling (<commit-sha>); adgang lukker uden kode".

### Opgave 2: `src/model.js` – rene hjælpefunktioner

**Filer:** Opret `src/model.js`. Test: `tests/model.test.js`.

Flyt disse uændret fra Videndelings `App.jsx`: `erWebadresse`, `normaliserUrl`, `pænUrl`, `linksFor`, `rensLinks`, `udtrækJson`, `idag`, `visDato`, `ER_YOUTUBE`.

**Grænseflader (leverer):**
- `FORMAAL = ["Til undervisningen", "Til forberedelsen"]`
- `ARTER = ["Video", "Website"]`
- `STARTVAERKTOEJER: string[]` (listen fra Globale krav)
- `videoTjeneste(url): "Panopto" | "YouTube" | "Teams" | "Loom" | "Vimeo" | null`
  - Panopto: `panopto` i værtsnavnet.
  - Teams: `teams.microsoft`, `sharepoint.com` med `/:v:/`, eller `stream`.
- `erVideoLink(url): boolean`. Sand ved en kendt tjeneste eller en endelse `.mp4`/`.mov`/`.m4v`.
- `knapTekst(link: {url, navn}, art): string`
  - Har linket et navn: `"Åbn <navn> ↗"`.
  - Video: `"Se video i Panopto ↗"`, `"Se video på YouTube ↗"`, `"Se video i Teams ↗"`, `"Se video på Loom ↗"`, `"Se video på Vimeo ↗"`, ellers `"Se video ↗"`.
  - Website: `"Åbn website ↗"`.
- `rensMærker(input: string[], kendte: string[]): string[]`
  - Trimmer hvert mærke og fjerner tomme.
  - Fjerner dubletter uden forskel på store og små bogstaver.
  - Findes mærket i `kendte` (uden forskel på store og små bogstaver), bruges stavemåden fra `kendte`.
- `alleMærker(opslag, felt: "vaerktoejer" | "fag"): string[]`
  - Kun aktive opslag. Første stavemåde vinder, sorteret med `localeCompare(…, "da")`.
- `filtrerOpslag(opslag, {formaal?: string, maerke?: string}): Opslag[]`
  - Fjerner slettede opslag.
  - `maerke` matcher både `vaerktoejer` og `fag`, uden forskel på store og små bogstaver.
- `søgetekst(post): string`
  - Titel, beskrivelse, formål, mærker, `saadan` og alle værdier i `kilde` sat sammen med små bogstaver.
- `forfiltrer(q, opslag)`
  - Som i Videndeling (grænse 150), men point beregnes ud fra `søgetekst`.
- `nytOpslag(felter): Opslag`
  - Sætter `id` (`Date.now().toString(36)` + tilfældige tegn), `dato = idag()` hvis den mangler, `url = links[0].url`, `vaerktoejer = []`, `fag = []`, `saadan = ""` og `kilde = {}` som standard.

- [ ] Skriv `tests/model.test.js`. Mindst disse påstande:
  - `videoTjeneste("https://dania.cloud.panopto.eu/Panopto/Pages/Viewer.aspx?id=x")` → `"Panopto"`.
  - `videoTjeneste("https://youtu.be/abc")` → `"YouTube"`.
  - `videoTjeneste("https://www.loom.com/share/x")` → `"Loom"`.
  - `videoTjeneste("https://pestle-overblik.netlify.app")` → `null`.
  - `erVideoLink("https://x.dk/film.mp4")` → `true`.
  - `knapTekst({url: "https://x.dk/film.mp4", navn: ""}, "Video")` → `"Se video ↗"`.
  - `knapTekst({url: "https://x.netlify.app", navn: ""}, "Website")` → `"Åbn website ↗"`.
  - `rensMærker([" claude", "Claude", "", "chatgpt"], ["ChatGPT"])` → `["claude", "ChatGPT"]`.
  - `alleMærker` på to opslag med `"Claude"` og `"claude"` → `["Claude"]`.
  - `alleMærker` springer et slettet opslag over.
  - `filtrerOpslag(..., {formaal: "Til forberedelsen", maerke: "notebooklm"})` rammer kun et opslag med formålet forberedelse og værktøjet `"NotebookLM"`.
  - `søgetekst` indeholder teksten fra `kilde.viser` og `saadan`.
  - `rensLinks([{url: "javascript:alert(1)"}]).fejl` er sand.
- [ ] Kør `npm test`. Forventet: FAIL (modulet findes ikke).
- [ ] Implementér `src/model.js`.
- [ ] Kør `npm test`. Forventet: PASS.
- [ ] Commit "model.js: links, videotjenester, mærker og filtre".

### Opgave 3: `src/prompts.js` – AI-prompts

**Filer:** Opret `src/prompts.js`. Test: `tests/prompts.test.js`.

Alle prompts beder om svar **kun** som JSON uden markdown, som i Videndeling. Tonen er "Du hjælper en gruppe undervisere på et dansk erhvervsakademi, som deler det, de har lavet med AI, for at inspirere hinanden."

**Grænseflader (leverer):**
- `websitePrompt({links: {url, navn}[], sider: {url, titel, tekst}[], om: string, vaerktoejer: string[], fag: string[]}): string`
  - Kilden er `sider` (hver højst 10.000 tegn) og/eller `om` (den delendes egne sætninger).
  - Beder om `{"titel", "beskrivelse" (2–4 sætninger), "formaal" (et af FORMAAL), "vaerktoejer" (liste), "fag" (liste, må være tom)}`.
  - Kendte mærker sendes med, og der står, at de skal genbruges, når de passer.
  - Der står, at AI'en ikke må gætte ud over kilden.
  - **Kaster** `Error("ingen kilde")`, hvis både `sider` og `om` er tomme.
- `videoPrompt({viser, brug, vaerktoejer: string[], ytTitel?: string}): string`
  - Beder om `{"titel", "beskrivelse"}`.
  - Der står, at beskrivelsen **kun** må bygge på de to svar.
  - Indeholder aldrig videoens URL.
- `søgePrompt(q: string, katalog: {id, titel, beskrivelse, formaal, vaerktoejer, fag, saadan}[]): string`
  - Samme opbygning som Videndeling: højst 8 resultater, svaret er `[{id, begrundelse}]`.
  - Konteksten er gruppen, der deler AI-eksempler.
- `videoTekstUdenAI({viser, brug}): string`
  - Giver `"Videoen viser <viser>. Kan bruges til <brug>."` og retter dobbelt punktum.

- [ ] Skriv tests:
  - `websitePrompt` med tom `sider` og tom `om` kaster en fejl.
  - Med `om: "Et quizspil om moms"` indeholder prompten den sætning og `"Til forberedelsen"`.
  - `videoPrompt({viser: "Jeg bygger en quiz", brug: "repetition", vaerktoejer: ["Claude"]})` indeholder begge svar og ingen `http`.
  - `videoTekstUdenAI({viser: "en quiz.", brug: "repetition"})` → `"Videoen viser en quiz. Kan bruges til repetition."`.
  - `søgePrompt` indeholder behovet og `JSON.stringify(katalog)`.
- [ ] Kør `npm test`. Forventet: FAIL.
- [ ] Implementér.
- [ ] Kør `npm test`. Forventet: PASS.
- [ ] Commit "prompts.js: website, video og søgning".

### Opgave 4: Landingsside, login og datalag

**Filer:**
- Opret: `src/stil.js` (Videndelings `STIL` med accentfarven skiftet, `--rod*` omdøbt til `--acc*`, og nye klasser til landingsside, faner, mærker og foldefelt).
- Opret: `src/data.js`.
- Opret: `src/Landing.jsx`.
- Erstat: `src/App.jsx`. Den bliver nu en tynd skal: landingsside eller katalog. Kataloget er foreløbig en enkel liste af titler, så opgaven kan afprøves.
- Ret: `src/lager.js` (`hentNavn()`, `gemNavn(navn)`, `glemAlt()`).

**Grænseflader:**
- `data.js` leverer:
  - `hentOpslag(): Promise<Opslag[]>`. Kaster fejlen videre med `status` fra `lager.js`.
  - `gemOpslag(post): Promise<void>`.
  - `spørgClaude(prompt: string): Promise<string>`. Uden websøgning; fejlen bærer `detalje` som i Videndeling.
  - `hentSideTekst(url)`. Returnerer `{titel, tekst}` eller `null`, når teksten er under 200 tegn.
  - `hentYouTubeInfo(url)`.
  - `medDetalje(tekst, e)`.
- `Landing` får `{navn: string, fejl: string, onGåInd(navn, kode): Promise<"ok" | "forkert" | "fejl">}`.
  - Layout og tekst præcis som skitsen i specifikationen.
  - Begge felter skal være udfyldt.
  - Ved `"forkert"` vises "Koden er forkert."
  - Ved `"fejl"` vises "Siden kunne ikke kontakte serveren. Prøv igen om lidt."
- Login-flow i `App`:
  - Koden tjekkes ved at kalde `hentOpslag()` med den nye kode (ingen ekstra funktion).
  - Ved `"ok"` gemmes navn og kode.
  - En 401 ved senere indlæsning viser landingssiden med navnet udfyldt.
  - "Log ud" i toppen kalder `glemAlt()`.

- [ ] Implementér filerne ovenfor.
- [ ] Kør `npm test && npm run build`. Forventet: testene består, og bygningen lykkes.
- [ ] Commit "Landingsside med navn og kode".

### Opgave 5: Kataloget – kort, faner, mærkefilter, søgning, redigering og papirkurv

**Filer:**
- Opret: `src/Opslag.jsx` (kort og redigering).
- Opret: `src/MaerkeFelt.jsx`.
- Opret: `src/Katalog.jsx`.
- Ret: `src/App.jsx`, så den bruger `Katalog`.

**Grænseflader:**
- `MaerkeFelt({vaerdi: string[], forslag: string[], onChange(string[]), etiket: string})`
  - Mærkerne vises som små chips med ✕.
  - Man tilføjer med Enter eller komma.
  - Forslag vises fra `forslag`, filtreret efter det, man skriver (`<datalist>` er nok).
  - `onChange` får altid resultatet af `rensMærker(ny, forslag)`.
- `Opslag({post, begrundelse, ny, onSlet, onRet, onMaerke(m)})`
  - Kortet viser: hovedlinjen `dato · navn` + formålschip i formålets farve, titel (link), begrundelse, beskrivelse (foldes som i Videndeling), knapper via `knapTekst`, og "▸ Sådan lavede jeg det" (`<details>`), når `saadan` ikke er tom.
  - Nederst: `art` og mærkerne som knapper, der kalder `onMaerke`, og derefter Redigér og Slet.
  - Redigering omfatter titel, beskrivelse, formål, `MaerkeFelt` til værktøjer og fag, `saadan`, navn (fritekst), dato og links.
  - For video vises også `kilde.viser` og `kilde.brug` med knappen "Sæt det op igen". Den kalder `videoPrompt` og fylder titel og beskrivelse.
- `Katalog({opslag, navn, onGem, onRet, onSlet, onGendan, onNy})`
  - Søgefelt + Søg, som i Videndeling, med `søgePrompt` og almindelig tekstsøgning via `søgetekst` som reserve.
  - Faner: Alle / Til undervisningen / Til forberedelsen.
  - Aktivt mærkefilter vises med ✕.
  - Sorteringen (dato / navn) bevares.
  - Tælleren viser "x af y opslag".
  - Eksempelsøgningerne er de tre fra specifikationen.
  - Tom tilstand: "Her er ingen opslag endnu. Del det første eksempel på noget, du har lavet med AI." med knappen "+ Del".
  - Papirkurv, Fortryd og beskeder som i Videndeling.

- [ ] Implementér.
- [ ] Kør `npm test && npm run build`. Forventet: testene består, og bygningen lykkes.
- [ ] Commit "Kataloget: faner, mærker, søgning og redigering".

### Opgave 6: Formularen – del en video eller et website

**Filer:**
- Opret: `src/Formular.jsx`.
- Opret: `tests/e2e.mjs` (Playwright-script, ikke en del af `npm test`).
- Ret: `package.json` (script `"e2e": "node tests/e2e.mjs"`).

**Grænseflader:**
- `Formular({navn, opslag, onGem(post), onAnnuller})`
  - **Øverst:** Navn (udfyldt, kan rettes), dato og valget **Del en video / Del et website**. Når første link ændres, og `erVideoLink` er sand, skifter valget til video. Man kan skifte tilbage.
  - **Website:**
    - Links (`LinkFelter` som i Videndeling) og knappen "Lad AI'en læse websitet".
    - `hentSideTekst` køres for op til 3 links.
    - Kommer der ingen sider tilbage, vises feltet **"Hvad gør sitet? (et par sætninger)"** og beskeden "AI'en kunne ikke læse sitet – skriv et par sætninger om det, så bygger den beskrivelsen på dem." AI'en kaldes først, når feltet er udfyldt.
    - Svaret fylder et forslag med titel, beskrivelse, formål, værktøjer og fag, som kan rettes. Ukendt formål bliver til `FORMAAL[0]`.
    - `kilde = {om}`, når feltet er brugt.
  - **Video:**
    - Link, "Hvad viser videoen?" (påkrævet), "Hvad kan man bruge det til?" (påkrævet), værktøjer, formål og fag.
    - "Sæt det op" kalder `videoPrompt` (med `ytTitel` fra `hentYouTubeInfo` ved YouTube).
    - "Skriv selv" springer AI'en over og bruger `videoTekstUdenAI` som beskrivelse. Titlen skrives selv.
    - `kilde = {viser, brug}`.
  - **Begge:**
    - Feltet "Sådan lavede jeg det (valgfrit)".
    - Gem kalder `onGem(nytOpslag(...))`. `gemNavn(navn)` kaldes, så navnet huskes.
    - Fejler AI'en, vises `medDetalje`-beskeden, og felterne står klar til at blive udfyldt i hånden.

- [ ] Implementér `Formular.jsx` og kobl den til `App`/`Katalog`.
- [ ] Skriv `tests/e2e.mjs`.
  - Start `vite preview` på en fri port.
  - Opsnap `/.netlify/functions/*` med `page.route` og et lille lager i hukommelsen.
  - `ai` svarer med fast JSON ud fra, om prompten indeholder "video" eller "website".
  - `hent-side` returnerer tom tekst for `react-side.netlify.app`.
  - Scenarier, hvor hvert ender med en påstand:
    - (a) Forkert kode → "Koden er forkert."; rigtig kode → kataloget og tom tilstand.
    - (b) Del en video med et Panopto-link → kortet viser "Se video i Panopto ↗".
    - (c) Del et website, hvor `hent-side` er tom → feltet "Hvad gør sitet?" vises. Når det er udfyldt, gemmes opslaget.
    - (d) Klik på mærket "Claude" → kun opslag med Claude vises. Fanen "Til forberedelsen" filtrerer.
    - (e) Lageret svarer 401 ved genindlæsning → landingssiden med navnet udfyldt.
  - Tag skærmbilleder af landingssiden og kataloget i 1280 px og 390 px bredde. Gem dem i scratchpad.
- [ ] Kør `npm run build && npm run e2e`. Forventet: alle scenarier OK.
- [ ] Commit "Formular til video og website + e2e-tjek".

### Opgave 7: README og aflevering

**Filer:**
- Opret: `README.md`.

**Indhold:**
- README på dansk efter skabelonen fra Videndeling:
  - formål;
  - opsætning: GitHub → Netlify, `ANTHROPIC_API_KEY`, `VIDENDELING_KODE` (siden er lukket uden den);
  - Teams-fanen;
  - hvordan data gemmes (`aividendeling:opslag:<id>`, slettede opslag);
  - skift af kode;
  - AI-modellen;
  - `npm test` / `npm run e2e`.
- Gennemgå siden på skærmbillederne og ret det, der ser forkert ud.

- [ ] Skriv README.
- [ ] Kør `npm test && npm run build && npm run e2e`. Forventet: alt grønt.
- [ ] Commit, og push grenen. Bed Arne om lov til at flette ind i `main` (Netlify udgiver fra `main`).
