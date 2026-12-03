/* Rene hjælpefunktioner til AI videndeling — ingen React og ingen browser-API'er,
   så de kan testes med `npm test`. */

export const FORMAAL = ["Til undervisningen", "Til forberedelsen"];
export const ARTER = ["Video", "Website"];
export const STARTVAERKTOEJER = ["Claude", "ChatGPT", "Copilot", "Gemini", "NotebookLM", "Canva", "Netlify"];

export const idag = () => new Date().toISOString().slice(0, 10);

export const visDato = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y.slice(2)}`;
};

/* Kun almindelige webadresser må gemmes og vises som link — ellers kunne et
   "javascript:"-link køre kode hos den kollega, der klikker på det */
export function erWebadresse(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/* "www.dr.dk" bliver til "https://www.dr.dk"; alt andet røres ikke */
export function normaliserUrl(url) {
  const u = (url || "").trim();
  return u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? `https://${u}` : u;
}

export const URLFEJL = "Linket skal være en webadresse, der begynder med https:// eller http://.";

export function pænUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/* Et opslag kan have flere links, fx slides og optagelse. De ligger i
   "links"; "url" er altid det første, så ældre opslag og søgning virker. */
export const linksFor = (post) =>
  Array.isArray(post.links) && post.links.length
    ? post.links
    : post.url
    ? [{ url: post.url, navn: "" }]
    : [];

/* Renser links fra en formular. Tomme rækker springes over. */
export function rensLinks(rækker) {
  const links = rækker
    .map((r) => ({ url: normaliserUrl(r.url), navn: (r.navn || "").trim() }))
    .filter((r) => r.url);
  if (links.length === 0) return { fejl: "Indsæt mindst ét link til det, du vil dele." };
  if (links.some((r) => !erWebadresse(r.url))) return { fejl: URLFEJL };
  return { links };
}

export const ER_YOUTUBE = /(?:youtube\.com\/(?:watch|shorts|live)|youtu\.be\/)/i;

export function udtrækJson(tekst) {
  if (!tekst) return null;
  const rent = tekst.replace(/```json/g, "").replace(/```/g, "").trim();
  const start = Math.min(
    ...[rent.indexOf("{"), rent.indexOf("[")].filter((i) => i >= 0)
  );
  const slut = Math.max(rent.lastIndexOf("}"), rent.lastIndexOf("]"));
  if (!isFinite(start) || slut < 0) return null;
  try {
    return JSON.parse(rent.slice(start, slut + 1));
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Video                                                              */
/* ------------------------------------------------------------------ */

function værtsnavn(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function videoTjeneste(url) {
  const u = (url || "").toLowerCase();
  const vært = værtsnavn(url);
  if (vært.includes("panopto")) return "Panopto";
  if (ER_YOUTUBE.test(u) || /(^|\.)youtube\.com$/.test(vært) || vært === "youtu.be") return "YouTube";
  if (/(^|\.)loom\.com$/.test(vært)) return "Loom";
  if (/(^|\.)vimeo\.com$/.test(vært)) return "Vimeo";
  if (
    vært === "teams.microsoft.com" ||
    vært === "stream.microsoft.com" ||
    /(^|\.)microsoftstream\.com$/.test(vært) ||
    (/(^|\.)sharepoint\.com$/.test(vært) && u.includes("/:v:/"))
  )
    return "Teams";
  return null;
}

export function erVideoLink(url) {
  if (videoTjeneste(url)) return true;
  return /\.(mp4|mov|m4v)$/i.test((url || "").split(/[?#]/)[0]);
}

const VIDEOKNAP = {
  Panopto: "Se video i Panopto ↗",
  YouTube: "Se video på YouTube ↗",
  Teams: "Se video i Teams ↗",
  Loom: "Se video på Loom ↗",
  Vimeo: "Se video på Vimeo ↗",
};

export function knapTekst(link, art) {
  if (link.navn) return `Åbn ${link.navn} ↗`;
  if (art === "Video") return VIDEOKNAP[videoTjeneste(link.url)] || "Se video ↗";
  return "Åbn website ↗";
}

/* ------------------------------------------------------------------ */
/*  Mærker (værktøjer og fag)                                          */
/* ------------------------------------------------------------------ */

export function rensMærker(input, kendte = []) {
  const set = new Set();
  const ud = [];
  for (const m of input || []) {
    const t = (m || "").trim();
    if (!t) continue;
    const nøgle = t.toLowerCase();
    if (set.has(nøgle)) continue;
    set.add(nøgle);
    const kendt = kendte.find((k) => k.toLowerCase() === nøgle);
    ud.push(kendt || t);
  }
  return ud;
}

const aktive = (opslag) => opslag.filter((p) => !p.slettet);

export function alleMærker(opslag, felt) {
  const set = new Map();
  for (const p of aktive(opslag)) {
    for (const m of p[felt] || []) {
      const nøgle = m.toLowerCase();
      if (!set.has(nøgle)) set.set(nøgle, m);
    }
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b, "da"));
}

export function filtrerOpslag(opslag, { formaal, maerke, art } = {}) {
  const m = maerke ? maerke.toLowerCase() : "";
  return aktive(opslag).filter((p) => {
    if (formaal && p.formaal !== formaal) return false;
    if (art && p.art !== art) return false;
    if (m && ![...(p.vaerktoejer || []), ...(p.fag || [])].some((x) => x.toLowerCase() === m)) return false;
    return true;
  });
}

/* ------------------------------------------------------------------ */
/*  Søgning                                                            */
/* ------------------------------------------------------------------ */

export function søgetekst(post) {
  return [
    post.titel,
    post.beskrivelse,
    post.formaal,
    ...(post.vaerktoejer || []),
    ...(post.fag || []),
    post.saadan,
    ...Object.values(post.kilde || {}),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/* Den AI-baserede søgning får hele kataloget med. Bliver det meget stort,
   sendes kun de opslag, der deler flest ord med behovet */
export const MAKS_I_SØGNING = 150;

export function forfiltrer(q, opslag) {
  if (opslag.length <= MAKS_I_SØGNING) return opslag;
  const ord = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const point = (p) => {
    const t = søgetekst(p);
    return ord.reduce((sum, w) => sum + (t.includes(w) ? 1 : 0), 0);
  };
  return opslag
    .map((p) => [point(p), p])
    .sort((a, b) => b[0] - a[0] || (b[1].dato || "").localeCompare(a[1].dato || ""))
    .slice(0, MAKS_I_SØGNING)
    .map(([, p]) => p);
}

/* ------------------------------------------------------------------ */
/*  Nyt opslag                                                         */
/* ------------------------------------------------------------------ */

export function nytOpslag(felter) {
  const links = felter.links || [];
  return {
    vaerktoejer: [],
    fag: [],
    saadan: "",
    kilde: {},
    ...felter,
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    dato: felter.dato || idag(),
    url: links[0] ? links[0].url : felter.url,
  };
}
