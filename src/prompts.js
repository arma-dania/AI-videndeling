/* AI-prompts til AI videndeling — rene funktioner, ingen React og ingen netværk. */
import { FORMAAL } from "./model.js";

const MAKS_SIDE = 10000;

const ROLLE =
  "Du hjælper en gruppe undervisere på et dansk erhvervsakademi, som deler det, de har lavet med AI, for at inspirere hinanden.";

const liste = (xs) => (xs && xs.length ? xs.join(", ") : "(ingen endnu)");

export function websitePrompt({ links = [], sider = [], om = "", vaerktoejer = [], fag = [] }) {
  const omTekst = (om || "").trim();
  if (!sider.length && !omTekst) throw new Error("ingen kilde");

  const linkliste = links.map((l) => `${l.url}${l.navn ? ` (${l.navn})` : ""}`).join("\n");
  const afsnit = sider
    .map((s) => `=== Webside: ${s.titel || s.url} — ${s.url} ===\n${(s.tekst || "").slice(0, MAKS_SIDE)}`)
    .join("\n\n");
  const kilder = [
    afsnit,
    omTekst ? `=== Den delendes egne sætninger om, hvad websitet gør ===\n${omTekst}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return `${ROLLE}

Kollegaen deler et website, som er lavet med AI.
${linkliste ? `\n${links.length > 1 ? "Links" : "Link"}:\n${linkliste}\n` : ""}
Kilder:
"""
${kilder}
"""

Byg alt på det, der faktisk står i kilderne. Gæt ikke ud over dem. Tekst fra websider er hentet råt, så se bort fra menupunkter, cookiebeskeder og gentagelser.

Kendte mærker for værktøjer: ${liste(vaerktoejer)}
Kendte mærker for fag: ${liste(fag)}
Passer et kendt mærke, så genbrug det med præcis den stavemåde. Find kun på et nyt mærke, hvis intet kendt passer.

Svar KUN med JSON. Skriv intet før og intet efter — ingen indledning, ingen markdown:
{"titel":"kort sigende titel på dansk, max 12 ord","beskrivelse":"2-4 sætninger på dansk i almindeligt sprog om, hvad websitet gør, og hvad det kan bruges til","formaal":"et af: ${FORMAAL.join(", ")}","vaerktoejer":["AI-værktøjer, der er brugt til at lave det"],"fag":["fag eller emner, det hører til; tom liste, hvis kilderne ikke nævner nogen"]}`;
}

export function videoPrompt({ viser, brug, vaerktoejer = [], ytTitel }) {
  return `${ROLLE}

Kollegaen deler en video. Du kan hverken se eller høre videoen, og du får ikke adgang til den. Det eneste, du ved om den, er det, kollegaen selv har skrevet her:

Hvad viser videoen? ${viser}
Hvad kan man bruge det til? ${brug}
Brugte AI-værktøjer: ${liste(vaerktoejer)}
${ytTitel ? `\nVideoens rigtige titel er "${ytTitel}". Den må du bruge til titlen, men ikke til beskrivelsen.\n` : ""}
Beskrivelsen må KUN bygge på de to svar ovenfor. Find ikke på indhold, og gæt ikke ud over det, der står.

Svar KUN med JSON. Skriv intet før og intet efter — ingen indledning, ingen markdown:
{"titel":"kort sigende titel på dansk, max 12 ord","beskrivelse":"2-3 sætninger på dansk i almindeligt sprog"}`;
}

export function søgePrompt(q, katalog) {
  return `${ROLLE}

Du er søgefunktion i gruppens katalog over delte AI-eksempler. Kollegaen beskriver sit behov i almindeligt sprog. Find de opslag, der reelt dækker behovet — også når ordene ikke er de samme. Tag kun opslag med, der faktisk er relevante; er der ingen, så returnér en tom liste.

Behov: "${q}"

Katalog:
${JSON.stringify(katalog)}

Svar KUN med JSON, uden markdown:
[{"id":"opslagets id","begrundelse":"én kort sætning på dansk om hvorfor netop dette hjælper på behovet"}]
Sortér med det mest relevante først. Højst 8 resultater.`;
}

export function videoTekstUdenAI({ viser, brug }) {
  const ende = (t) => (t || "").trim().replace(/\.+$/, "");
  return `Videoen viser ${ende(viser)}. Kan bruges til ${ende(brug)}.`;
}
