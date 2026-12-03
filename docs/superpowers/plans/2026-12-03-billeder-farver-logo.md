# Billeder, farver og logo – byggeplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Mål:** Kort med automatisk billede (eller eget), Videndelings røde farver og Danias logo.

**Arkitektur:** Én ny Netlify-funktion `hent-billede` (server henter billeder og thum.io-skærmbilleder), `hent-side` returnerer også `og:image`. Browseren skalerer og gemmer billedet i Blobs under egen nøgle. Kortene henter billedet efter kataloget.

**Spec:** `docs/superpowers/specs/2026-12-03-billeder-farver-logo-design.md` (og den oprindelige `2026-12-03-ai-videndeling-design.md`)

## Globale krav
- Farver: `--acc:#cb142a`, `--acc-dyb:#8E0E1D`, `--acc-lys:#FDEEF0`. Ingen `#1D5C87`, `#123F5E` eller `#EAF2F8` tilbage nogen steder (heller ikke favicon).
- Logo: `public/dania-logo.svg` (findes allerede, rødt). `public/dania-logo-hvid.svg` slettes. Alt-tekst: "Erhvervsakademi Dania".
- Billednøgle: `aividendeling:billede:<id>`; opslagsfelt `billede: true`.
- thum.io-adresse: `https://image.thum.io/get/width/1200/crop/750/noanimate/<url>`.
- YouTube-miniature: `https://i.ytimg.com/vi/<id>/hqdefault.jpg`.
- Skalering: højst 1000 px bredde, JPEG, kvalitet 0,8.
- `hent-billede`: kodebeskyttet, samme værn mod interne adresser som `hent-side`, kun `image/*`, højst 4 MB.
- At et billede ikke kan hentes, må aldrig stoppe en deling eller vise en fejl, der blokerer.
- Al tekst på dansk.

## Fokus for review
1. `hent-billede` må ikke kunne bruges til at hente interne adresser eller ikke-billeder. Testes i Task 2.
2. Et opslag uden billede (alle eksisterende opslag) skal vise standardgrafikken og ikke en fejl. Testes i Task 3 (e2e).
3. Hvis billedet ikke kan hentes (funktion svarer fejl), kan man stadig gemme. Testes i Task 3 (e2e).
4. Et eget billede erstatter det automatiske og overlever redigering. Testes i Task 3 (e2e).
5. Kataloget må ikke hente billeder med i det samlede kald (prefix `aividendeling:opslag:`). Testes i Task 3.

---

### Task 1: Farver og logo

**Filer:** Ret `src/stil.js` (accentvariabler og kommentaren), `public/favicon.svg`, `src/Landing.jsx`, `src/App.jsx` (topbjælken). Slet `public/dania-logo-hvid.svg`.

- [ ] Skift accentfarverne til de globale værdier. `grep -ri "1d5c87\|123f5e\|eaf2f8" src public index.html` skal give intet.
- [ ] Landingssiden: logoet (`<img src="/dania-logo.svg" alt="Erhvervsakademi Dania">`, ca. 180 px bredt) over overskriften "AI videndeling".
- [ ] Topbjælken: logoet i et hvidt felt (lille radius, ca. 6×10 px polstring, logo ca. 34 px højt) til venstre for "AI videndeling". Skal se pænt ud ved 390 px bredde.
- [ ] `npm test && npm run build`, og tag skærmbilleder af landingssiden og kataloget i 1280 og 390 px med Playwright mod `vite preview` (mock funktionerne som i `tests/e2e.mjs`). Kig på dem.
- [ ] Commit "Videndelings røde farver og Danias logo".

### Task 2: Server – `hent-billede` og billede fra `hent-side`

**Filer:**
- Opret: `netlify/lib/sikker-url.mjs` med `erTilladt(u: URL): boolean` (flyttet uændret fra `hent-side.mjs`, plus afvisning af IPv6-literaler som `[::1]`, `[fc00::…]`, `[fe80::…]`).
- Opret: `netlify/lib/billede-url.mjs` med `skærmbilledeUrl(sideUrl: string): string` og `youtubeMiniature(url: string): string | null`.
- Opret: `netlify/functions/hent-billede.mjs`.
- Ret: `netlify/functions/hent-side.mjs` (importér `erTilladt`; returnér også `billede`: `og:image` eller `twitter:image`, gjort absolut mod sidens endelige adresse; tom streng hvis ingen).
- Test: `tests/billede-server.test.js`.

**Grænseflader (leverer):**
- `GET /.netlify/functions/hent-billede?url=<billedadresse>` eller `?side=<websiteadresse>` (det sidste bygger thum.io-adressen). Kræver koden (`adgangNægtet`). Svar 200 `{ type: "image/jpeg", data: "<base64>" }` eller 200 `{ fejl: "…" }`. 400 ved manglende/ugyldig/ikke-tilladt adresse.
- Henter med `AbortSignal.timeout(20000)`, `redirect: "follow"`, og afviser hvis `Content-Type` ikke starter med `image/` eller størrelsen er over 4 MB (tjek `content-length` og den faktiske længde).
- Hjælperne eksporteres, så de kan testes uden netværk. Funktionens handler skal kunne testes med en indsprøjtet `fetch` (fx `export function lavHåndtering(fetchFn)` + `export default lavHåndtering(fetch)`).

- [ ] Skriv tests: `erTilladt` afviser `http://127.0.0.1`, `http://10.0.0.1`, `http://localhost`, `http://[::1]/`, `ftp://x.dk` og godtager `https://eadania.dk`. `skærmbilledeUrl("https://x.netlify.app/")` giver præcis thum.io-adressen fra Globale krav. `youtubeMiniature("https://youtu.be/abc123")` og `…watch?v=abc123` giver ytimg-adressen; et ikke-YouTube-link giver `null`. Handleren med falsk fetch: uden kode → 401 (sæt `VIDENDELING_KODE`); `?url=http://127.0.0.1/x.png` → 400; svar med `text/html` → `{fejl}`; svar med `image/png` på 10 bytes → `{type:"image/png", data}` hvor data er base64 af de 10 bytes; `?side=` kalder fetch med thum.io-adressen.
- [ ] Kør `npm test` – forventet FAIL.
- [ ] Implementér.
- [ ] Kør `npm test` – forventet PASS.
- [ ] Commit "hent-billede og delingsbillede fra hent-side".

### Task 3: Browser – billede i formular, kort og redigering

**Filer:**
- Opret: `src/billeder.js`.
- Ret: `src/data.js` (`hentSideInfo(url)` → `{titel, tekst, billede}` eller `null`; `hentSideTekst` bevarer sin adfærd: `null` når teksten er under 200 tegn), `src/Formular.jsx`, `src/Opslag.jsx`, `src/App.jsx` (gem billede før opslag), `src/stil.js`, `tests/e2e.mjs`, `README.md` (afsnit om billeder og thum.io).

**Grænseflader (`src/billeder.js` leverer):**
- `skalér(kilde: Blob | string): Promise<string>` – data-URL JPEG, højst 1000 px bred, kvalitet 0,8.
- `hentAutoBillede(url: string, art: "Video" | "Website"): Promise<string | null>` – rækkefølgen fra specifikationen (YouTube → `og:image` via `hentSideInfo` → kun website: `?side=`). Henter altid gennem `hent-billede` og skalerer. Returnerer `null` ved enhver fejl, kaster aldrig.
- `gemBillede(id, dataUrl): Promise<void>`, `hentBillede(id): Promise<string | null>` (cache i en `Map`), `fjernBillede(id): Promise<void>`.

**Adfærd:**
- Formular: feltet "Billede" mellem links og AI-trinnet. Når første link er gyldigt og ændret (debounce ca. 600 ms), startes `hentAutoBillede` i baggrunden; "Henter billede …" vises imens; et senere svar for et ældre link ignoreres. Knapper: "Brug mit eget billede" (filvælger, `accept="image/*"`) og "Fjern billede". Indsæt med Ctrl+V i formularen, når udklipsholderen har et billede. Et eget billede stopper den automatiske hentning. Ved gem: `gemBillede(id, …)` først, derefter opslaget med `billede: true`. Fejler billedgemningen, gemmes opslaget uden billede, og der vises en lille besked.
- Kortet: billede øverst i 16:9 (`aspect-ratio:16/9; object-fit:cover`), indlæst med `hentBillede` når `post.billede` er sand, `loading="lazy"`, alt-tekst = titlen. Uden billede: standardgrafik i `--acc-lys` med ▶ (video) eller ⧉ (website) og typen som tekst. Hele billedet er et link til hovedlinket (ny fane).
- Redigér: viser billedet med "Skift billede" og "Fjern billede". Ændringer gemmes først ved "Gem ændringer".
- e2e (mock `hent-billede` til at returnere et lille PNG, og `hent-side` med `billede`): (f) et website får billede automatisk, og kortet viser et `<img>`; (g) når `hent-billede` svarer `{fejl}`, kan opslaget stadig gemmes og kortet viser standardgrafikken; (h) et eget billede (setInputFiles) erstatter det automatiske og er der stadig efter Redigér → Gem; (i) lagerets "alle"-kald sker med præfikset `aividendeling:opslag:` (assert i mocken).

- [ ] Implementér.
- [ ] Kør `npm test && npm run build && npm run e2e` med `SKAERMBILLEDER` sat. Alt OK. Kig på kort- og formularskærmbillederne i 1280 og 390 px.
- [ ] Commit "Billeder på kortene: automatisk eller eget".
