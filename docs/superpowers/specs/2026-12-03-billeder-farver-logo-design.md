# AI videndeling – billeder, farver og logo (tilføjelse)

Dato: 2026-12-03 · Bygger videre på `2026-12-03-ai-videndeling-design.md`

## Hvorfor
Kortene skal se indbydende ud med et billede fra det delte website eller den
delte video. Siden skal have samme farver som Videndeling og bære Erhvervsakademi
Danias logo.

## Besluttet med Arne
- **Farver:** Videndelings rød erstatter den blå: `--acc:#cb142a`,
  `--acc-dyb:#8E0E1D`, `--acc-lys:#FDEEF0` (også favicon). Formålsfarverne
  bevares.
- **Logo:** Danias røde logo (rødt mærke, mørk tekst) hentet fra eadania.dk,
  gemt som `public/dania-logo.svg`. Det vises på landingssiden over "AI
  videndeling" og i topbjælken i et hvidt felt til venstre for sidens navn
  (rødt på rødt kan ikke ses). Den hvide udgave bruges ikke.
- **Billeder skaffes automatisk**, og man kan altid erstatte billedet med sit
  eget (upload eller indsæt med Ctrl+V), hvilket er nødvendigt for Panopto.
- **Skærmbillede af websites:** Anthropics API kan ikke tage skærmbilleder.
  Bruges via skærmbilledtjenesten thum.io (gratis, ingen nøgle), kaldt fra en
  Netlify-funktion. Billedet hentes én gang ved deling og gemmes hos os.

## Hvordan billedet findes (i rækkefølge)
1. Eget billede, hvis man har lagt et ind.
2. YouTube: `https://i.ytimg.com/vi/<id>/hqdefault.jpg`.
3. Sidens delingsbillede (`og:image` eller `twitter:image`), som `hent-side`
   nu også returnerer. Dækker fx Vimeo, Loom og websites, der har et.
4. Kun for websites: skærmbillede af forsiden via thum.io
   (`https://image.thum.io/get/width/1200/crop/750/noanimate/<url>`).
5. Ellers ingen: kortet viser en standardgrafik i lys rød med ▶ (video) eller
   ⧉ (website).

## Lagring
- Alle billeder hentes gennem en ny kodebeskyttet funktion `hent-billede`
  (serveren henter, så browseren undgår CORS), skaleres ned i browseren til
  højst 1000 px bredde som JPEG (kvalitet 0,8) og gemmes i Blobs under
  `aividendeling:billede:<opslagets id>` som data-URL. Opslaget får feltet
  `billede: true`.
- Billeder ligger under egen nøgle, så kataloget stadig hentes i ét hurtigt
  kald. Kortene henter deres billede bagefter.
- Sikkerhed: `hent-billede` bruger samme værn mod interne adresser som
  `hent-side` (flyttes til `netlify/lib/`), godtager kun svar med
  `Content-Type: image/*` og højst 4 MB.

## Formularen
Et billedfelt ("Billede") med forhåndsvisning. Det automatiske billede hentes
i baggrunden, så snart linket er sat ind, og vises, når det er klar
("Henter billede …" imens). Knapperne er "Brug mit eget billede" (upload) og
"Fjern billede"; man kan også indsætte et billede med Ctrl+V i feltet. At
billedet ikke kan hentes, stopper aldrig delingen.

## Kortet og redigering
Billedet vises øverst på kortet i 16:9 (`object-fit: cover`). Under Redigér
kan billedet skiftes eller fjernes. Slettede opslag beholder billedet, så de
kan gendannes.

## Ikke-mål
Ingen egen browser på serveren, intet billedgalleri, ingen beskæring i
browseren.
