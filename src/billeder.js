// Billeder til opslagene: find, skalér og gem.
// Alle billeder hentes gennem Netlify-funktionen hent-billede (serveren henter,
// så browseren undgår CORS), skaleres ned og gemmes under
// "aividendeling:billede:<opslagets id>" som data-URL.
import { storage, adgangshoveder } from "./lager.js";
import { hentSideInfo } from "./data.js";

const BILLEDPRAEFIKS = "aividendeling:billede:";
const MAKS_BREDDE = 1000;
const MAKS_HØJDE = 3000;
const KVALITET = 0.8;

/* YouTube-id fra watch-, shorts-, live-, embed- og youtu.be-links */
export function youtubeId(url) {
  try {
    const u = new URL(url);
    const vært = u.hostname.replace(/^(www|m)\./, "");
    let id = "";
    if (vært === "youtu.be") id = u.pathname.split("/")[1] || "";
    else if (vært === "youtube.com" || vært === "music.youtube.com") {
      const [, sti, rest] = u.pathname.split("/");
      id = sti === "watch" ? u.searchParams.get("v") || "" : ["shorts", "live", "embed"].includes(sti) ? rest || "" : "";
    }
    return /^[\w-]{6,20}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

export const skærmbilledeUrl = (url) =>
  `https://image.thum.io/get/width/1200/crop/750/noanimate/${url}`;

/* ------------------------------------------------------------------ */
/*  Skalering (kun i browseren)                                        */
/* ------------------------------------------------------------------ */

function indlæsBillede(src) {
  return new Promise((ok, fejl) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth ? ok(img) : fejl(new Error("Tomt billede")));
    img.onerror = () => fejl(new Error("Billedet kunne ikke læses"));
    img.src = src;
  });
}

/* Målene efter skalering: højst 1000 px bred og 3000 px høj, aldrig forstørret */
export function skaleretMål(bredde, højde) {
  const faktor = Math.min(1, MAKS_BREDDE / bredde, MAKS_HØJDE / højde);
  return {
    bredde: Math.max(1, Math.round(bredde * faktor)),
    højde: Math.max(1, Math.round(højde * faktor)),
  };
}

/* Blob eller data-URL ind, JPEG-data-URL ud, højst 1000 px bred og 3000 px høj */
export async function skalér(kilde) {
  const src = typeof kilde === "string" ? kilde : URL.createObjectURL(kilde);
  try {
    const img = await indlæsBillede(src);
    const mål = skaleretMål(img.naturalWidth, img.naturalHeight);
    const lærred = document.createElement("canvas");
    lærred.width = mål.bredde;
    lærred.height = mål.højde;
    const c = lærred.getContext("2d");
    c.fillStyle = "#fff"; // gennemsigtige PNG'er må ikke blive sorte som JPEG
    c.fillRect(0, 0, lærred.width, lærred.height);
    c.drawImage(img, 0, 0, lærred.width, lærred.height);
    return lærred.toDataURL("image/jpeg", KVALITET);
  } finally {
    if (typeof kilde !== "string") URL.revokeObjectURL(src);
  }
}

/* ------------------------------------------------------------------ */
/*  Ctrl+V                                                             */
/* ------------------------------------------------------------------ */

const TEKSTINPUT = ["text", "url", "search", "email", "tel", "password", "number", ""];

/* Ville feltet selv indsætte noget af det, der ligger på udklipsholderen?
   Tekstfelter tager kun text/plain; contenteditable tager også text/html.
   (Chromes "Kopiér billede" giver billede + text/html uden text/plain.) */
function tagerTeksten(el, typer) {
  if (!el || el.nodeType !== 1) return false;
  if (el.isContentEditable) return typer.includes("text/plain") || typer.includes("text/html");
  const erTekstfelt =
    el.tagName === "TEXTAREA" ||
    (el.tagName === "INPUT" && TEKSTINPUT.includes((el.type || "").toLowerCase()));
  return erTekstfelt && typer.includes("text/plain");
}

/* Billedfilen i et paste-event, eller null hvis eventet skal have lov at gå videre.
   Excel, Word og OneNote lægger både tekst og et billede på udklipsholderen; sættes
   det ind i et tekstfelt, er det teksten, brugeren vil have. */
export function billedeFraIndsæt(e) {
  const data = e && e.clipboardData;
  if (!data) return null;
  const typer = [...(data.types || [])];
  if (tagerTeksten(e.target, typer)) return null;
  const fil = [...(data.items || [])].find((i) => i.kind === "file" && i.type.startsWith("image/"));
  return (fil && fil.getAsFile()) || null;
}

/* ------------------------------------------------------------------ */
/*  Automatisk billede                                                 */
/* ------------------------------------------------------------------ */

/* Henter et billede gennem hent-billede. param er "url=…" eller "side=…". */
async function hentViaServer(param, adresse) {
  try {
    const svar = await fetch(
      `/.netlify/functions/hent-billede?${param}=${encodeURIComponent(adresse)}`,
      { headers: adgangshoveder() }
    );
    if (!svar.ok) return null;
    const d = await svar.json();
    return d && d.data && d.type ? `data:${d.type};base64,${d.data}` : null;
  } catch {
    return null;
  }
}

/* Rækkefølge: YouTube-miniature, sidens og:image, og kun for websites et
   skærmbillede af forsiden. Kaster aldrig; null betyder "intet billede". */
export async function hentAutoBillede(url, art, afhængigheder = {}) {
  const { hentServer = hentViaServer, hentInfo = hentSideInfo, skaler = skalér } = afhængigheder;

  const prøv = async (hent) => {
    try {
      const rå = await hent();
      return rå ? await skaler(rå) : null;
    } catch {
      return null;
    }
  };

  const id = youtubeId(url);
  const trin = [];
  if (id) trin.push(() => hentServer("url", `https://i.ytimg.com/vi/${id}/hqdefault.jpg`));
  trin.push(async () => {
    const info = await hentInfo(url);
    return info && info.billede ? hentServer("url", info.billede) : null;
  });
  if (art === "Website") trin.push(() => hentServer("side", url));

  for (const t of trin) {
    const b = await prøv(t);
    if (b) return b;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Lagring                                                            */
/* ------------------------------------------------------------------ */

const cache = new Map();

export async function gemBillede(id, dataUrl) {
  await storage.set(BILLEDPRAEFIKS + id, dataUrl);
  cache.set(id, dataUrl);
}

/* Giver null, når billedet ikke findes eller ikke kan hentes — kortet viser så standardgrafikken */
export async function hentBillede(id) {
  if (cache.has(id)) return cache.get(id);
  try {
    const { value } = await storage.get(BILLEDPRAEFIKS + id);
    if (typeof value !== "string" || !value.startsWith("data:image/")) return null;
    cache.set(id, value);
    return value;
  } catch {
    return null;
  }
}

export async function fjernBillede(id) {
  cache.delete(id);
  await storage.delete(BILLEDPRAEFIKS + id);
}
