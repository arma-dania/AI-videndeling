# AI videndeling

En lille, fælles side hvor kolleger deler gode AI-værktøjer og -erfaringer: en
video eller et website, med en kort tekst om, hvad det kan bruges til. Opslagene
kan filtreres på formål (*Til undervisningen* eller *Til forberedelsen*), på type (video eller website), på
værktøj (Claude, ChatGPT, Copilot, Gemini, NotebookLM, Canva, Netlify m.fl.) og
på fag. Siden er tænkt som en fane i Teams, men virker i enhver browser.

Man skriver sit navn og en fælles kode på forsiden. Der er ingen
navneliste, og ingen filer lægges op: man deler kun links.

## Sådan deler man

- **Del en video:** Indsæt linket (Panopto, YouTube, Vimeo, Teams/Stream eller
  en anden videofil; alle videolink dur). Skriv selv, hvad videoen viser, og hvad
  den kan bruges til. AI'en ser aldrig videoen og beskriver den kun ud fra det,
  du har skrevet. Den foreslår titel, beskrivelse, formål, værktøjer og fag.
- **Del et website:** Indsæt linket og lad AI'en læse websitet. Kan den ikke læse
  siden (fx fordi den kræver login, eller fordi den er bygget, så teksten først
  vises i browseren), beder siden dig om at skrive et par sætninger om, hvad
  sitet gør. Først derefter laves forslaget.
- Man kan altid rette forslaget, før man trykker **Gem**.

## Trin 1 — Skaf en Anthropic API-nøgle

1. Gå til [console.anthropic.com](https://console.anthropic.com) og opret en
   organisationskonto, hvis I ikke har en.
2. Gå til **API Keys** → **Create Key**.
3. Gem nøglen et sikkert sted. Den vises kun én gang og må aldrig lægges i
   koden eller på GitHub.

## Trin 2 — Læg projektet på GitHub

1. Opret en gratis konto på [github.com](https://github.com), hvis I ikke har
   en, og et nyt repository, fx `ai-videndeling`.
2. Upload filerne i dette projekt (via "Upload files" i browseren eller
   `git push`).

## Trin 3 — Forbind repositoryet med Netlify

1. Opret en gratis konto på [netlify.com](https://netlify.com) (gerne med
   GitHub-login).
2. Vælg **Add new site → Import an existing project**, vælg GitHub og jeres
   repository.
3. Netlify finder selv build-kommandoen (`npm run build`) og mappen (`dist`) i
   `netlify.toml`. Der skal ikke rettes noget.
4. Klik **Deploy**. Netlify udgiver fra grenen `main`.

## Trin 4 — Tilføj miljøvariablerne

I Netlify: **Site configuration → Environment variables**.

| Key | Value |
| --- | --- |
| `ANTHROPIC_API_KEY` | nøglen fra trin 1 |
| `VIDENDELING_KODE` | en fælles kode efter eget valg, som I deler med kollegerne |

**Vigtigt:** Uden `VIDENDELING_KODE` er siden lukket. Alle funktioner svarer
da med en fejl (500), så ingen kan læse, slette eller bruge jeres
API-nøgle ved et uheld. Vælg en lang kode (fx fire tilfældige ord), for der er
ingen grænse for, hvor mange gæt man kan komme med. Gå til **Deploys → Trigger deploy → Deploy site**, så
variablerne slår igennem.

## Trin 5 — Test siden

1. Åbn adressen fra Netlify (fx `https://jeres-navn.netlify.app`).
2. Skriv dit navn og koden, og tryk **Gå ind**.
3. Del en video og et website, og kontrollér at opslagene stadig er der, når du
   genindlæser siden.

## Trin 6 — Tilføj som fane i Teams

1. Åbn kanalen i Teams og klik **+** ud for fanerne.
2. Vælg appen **Website** (eller **Websted**).
3. Indsæt Netlify-adressen, navngiv fanen, fx "AI videndeling", og klik
   **Tilføj**.

Siden sætter ingen `X-Frame-Options`-header, så den kan vises i Teams. Undgå selv
at tilføje en header eller CSP, der blokerer det. Alle links åbner i en ny fane,
så Teams-fanen bliver stående.

## Sådan gemmes data

- Opslagene ligger i Netlify Blobs i butikken `ai-videndeling`. Hvert opslag har
  sin egen nøgle, `aividendeling:opslag:<id>`, så to kolleger, der gemmer
  samtidig, ikke overskriver hinanden.
- Slettede opslag fjernes ikke, men markeres som slettede. Lige efter en
  sletning kan man trykke **Fortryd**, og under **Slettede opslag** nederst på
  siden kan de gendannes.
- I browseren huskes kode og navn under `aividendeling:kode` og
  `aividendeling:navn`. Bliver den gemte kode ugyldig (fx fordi den er skiftet),
  sendes man tilbage til forsiden med navnet udfyldt.

## Billeder

- Hvert opslag kan have et billede. Det findes automatisk i denne rækkefølge:
  YouTube-miniature, sidens delingsbillede (`og:image`) og, kun for websites, et
  skærmbillede af forsiden fra tjenesten thum.io (gratis, ingen nøgle). Den
  delte adresse sendes til thum.io, så den må ikke være hemmelig.
- Man kan altid bruge sit eget billede (upload eller Ctrl+V), fx til Panopto.
- Serveren henter billedet (`hent-billede`); browseren skalerer det til højst
  1000 px som JPEG og gemmer det under `aividendeling:billede:<id>`. Opslaget
  får `billede: true`. Kan billedet ikke hentes, kan man stadig dele.

## Skift af kode

Ret `VIDENDELING_KODE` i Netlify og udgiv siden igen. Kollegerne bliver så bedt
om den nye kode.

## AI-modellen

`netlify/functions/ai.mjs` bestemmer model, svarlængde og indsats. Skal
modellen skiftes, er det det eneste sted, den står.

## Til udviklere

```
npm install
npm test          # enhedstests
npm run build
npm run e2e       # ende-til-ende-tjek i en browser (Playwright)
```

`npm run e2e` kører mod `vite preview` med et lille, falsk lager og falske
svar fra funktionerne, så der hverken bruges API-nøgle eller Netlify.
Playwright skal være tilgængelig. Findes den ikke, så kør
`npm i -D playwright && npx playwright install chromium`. Skærmbillederne
gemmes i den mappe, miljøvariablen `SKAERMBILLEDER` peger på (ellers i
systemets midlertidige mappe).
