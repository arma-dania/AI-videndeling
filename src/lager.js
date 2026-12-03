// src/lager.js
//
// Klientens adgang til serverens fælles lagring (Netlify-funktionen
// "lager"), så alle kolleger ser det samme katalog. Her ligger også den
// fælles adgangskode og det huskede navn i browseren.
//
// Bruges af src/data.js, som importerer { storage, adgangshoveder }.

/* ------------------------------------------------------------------ */
/*  Fælles adgangskode                                                 */
/* ------------------------------------------------------------------ */

const KODENOEGLE = "aividendeling:kode";
let kodeIHukommelsen = "";

export function hentKode() {
  try {
    return localStorage.getItem(KODENOEGLE) || kodeIHukommelsen;
  } catch {
    return kodeIHukommelsen;
  }
}

export function gemKode(kode) {
  kodeIHukommelsen = kode;
  try {
    localStorage.setItem(KODENOEGLE, kode);
  } catch {
    /* privat vindue o.l. — koden huskes så kun, til siden lukkes */
  }
}

const NAVNENOEGLE = "aividendeling:navn";

export function hentNavn() {
  try {
    return localStorage.getItem(NAVNENOEGLE) || "";
  } catch {
    return "";
  }
}

export function gemNavn(navn) {
  try {
    localStorage.setItem(NAVNENOEGLE, navn);
  } catch {
    /* privat vindue o.l. */
  }
}

// Sletter både kode og navn — bruges ved "Log ud"
export function glemAlt() {
  kodeIHukommelsen = "";
  try {
    localStorage.removeItem(KODENOEGLE);
    localStorage.removeItem(NAVNENOEGLE);
  } catch {
    /* privat vindue o.l. */
  }
}

// Headeren skal være ren ASCII, så koden URI-kodes (æ, ø, å)
export function adgangshoveder() {
  const k = hentKode();
  return k ? { "X-Vidensdeling-Kode": encodeURIComponent(k) } : {};
}

/* ------------------------------------------------------------------ */
/*  Lagring                                                            */
/* ------------------------------------------------------------------ */

async function kald(krop) {
  const svar = await fetch("/.netlify/functions/lager", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...adgangshoveder() },
    body: JSON.stringify(krop),
  });
  if (!svar.ok) {
    const fejl = new Error(`Lagerfejl ${svar.status}`);
    fejl.status = svar.status;
    try {
      const d = await svar.json();
      if (d && typeof d.fejl === "string") fejl.serverFejl = d.fejl;
    } catch {
      /* svaret var ikke JSON */
    }
    throw fejl;
  }
  return svar.json();
}

export const storage = {
  // Kaster en fejl hvis nøglen ikke findes — præcis som i Claude.
  // Fejlen er markeret med fandtesIkke, så den kan skelnes fra en
  // egentlig lagerfejl.
  async get(noegle) {
    const d = await kald({ handling: "get", noegle });
    if (d.vaerdi == null) {
      const fejl = new Error(`Nøglen findes ikke: ${noegle}`);
      fejl.fandtesIkke = true;
      throw fejl;
    }
    return { key: noegle, value: d.vaerdi, shared: true };
  },

  async set(noegle, vaerdi) {
    await kald({ handling: "set", noegle, vaerdi: String(vaerdi) });
    return { key: noegle, value: vaerdi, shared: true };
  },

  async delete(noegle) {
    await kald({ handling: "delete", noegle });
    return { key: noegle, deleted: true, shared: true };
  },

  // Ikke en del af Claudes window.storage: henter alle værdier under et
  // præfiks i ét kald. Svarer med { nøgle: værdi }.
  async hentAlle(praefiks) {
    const d = await kald({ handling: "alle", praefiks });
    return d.vaerdier || {};
  },

  async list(praefiks = "") {
    const d = await kald({ handling: "list", praefiks });
    return { keys: d.noegler || [], prefix: praefiks, shared: true };
  },
};

export default storage;
