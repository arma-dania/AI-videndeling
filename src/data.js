// Datalag til AI videndeling: opslag i delt lagring og kald til AI'en og
// Netlify-funktionerne.
import { storage, adgangshoveder } from "./lager.js";
import { ER_YOUTUBE } from "./model.js";

const PRAEFIKS_OPSLAG = "aividendeling:opslag:";

function læsJson(tekst) {
  try {
    return JSON.parse(tekst);
  } catch {
    return null;
  }
}

/* En lagerfejl (med status) kastes videre — den må aldrig tolkes som et tomt katalog */
export async function hentOpslag() {
  const alle = await storage.hentAlle(PRAEFIKS_OPSLAG);
  return Object.values(alle)
    .map(læsJson)
    .filter((p) => p && p.id);
}

export async function gemOpslag(post) {
  await storage.set(PRAEFIKS_OPSLAG + post.id, JSON.stringify(post));
}

/* YouTubes oEmbed er offentligt og kræver ingen nøgle — giver rigtig titel og kanal */
export async function hentYouTubeInfo(url) {
  if (!ER_YOUTUBE.test(url)) return null;
  try {
    const svar = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
    );
    if (!svar.ok) return null;
    const d = await svar.json();
    return d && d.title ? { titel: d.title, kanal: d.author_name || "" } : null;
  } catch {
    return null;
  }
}

/* Henter en offentlig side via Netlify-funktionen. Findes funktionen ikke
   — fx når appen køres som artifact — returneres null, og alt virker som før.
   Svarer med {titel, tekst, billede}; billede er sidens og:image eller "". */
export async function hentSideInfo(url) {
  try {
    const svar = await fetch(
      `/.netlify/functions/hent-side?url=${encodeURIComponent(url)}`,
      { headers: adgangshoveder() }
    );
    if (!svar.ok) return null;
    const d = await svar.json();
    if (!d) return null;
    return { titel: d.titel || "", tekst: d.tekst || "", billede: d.billede || "" };
  } catch {
    return null;
  }
}

/* Som hentSideInfo, men null når siden ikke har tekst nok til, at AI'en kan læse den */
export async function hentSideTekst(url) {
  const d = await hentSideInfo(url);
  return d && d.tekst.length > 200 ? d : null;
}

export async function spørgClaude(prompt) {
  // Model og svarlængde bestemmes af serveren (netlify/functions/ai.mjs)
  const svar = await fetch("/.netlify/functions/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...adgangshoveder() },
    body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
  });
  const data = await svar.json().catch(() => null);
  if (!svar.ok) {
    // Gem serverens egen forklaring, fx at API-nøglen mangler, så den kan vises
    const fejl = new Error(`AI-fejl ${svar.status}`);
    fejl.status = svar.status;
    fejl.detalje =
      (data && (data.fejl || (data.error && data.error.message))) ||
      (svar.status === 502 || svar.status === 504
        ? "AI'en nåede ikke at blive færdig inden for tidsgrænsen på 30 sekunder. Prøv igen"
        : `status ${svar.status}`);
    throw fejl;
  }
  if (!data || !Array.isArray(data.content)) throw new Error("Uventet svar");
  return data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

export const medDetalje = (tekst, e) =>
  e && e.detalje ? `${tekst} (Besked fra serveren: ${e.detalje})` : tekst;
