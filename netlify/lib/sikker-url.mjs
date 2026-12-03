// netlify/lib/sikker-url.mjs
//
// Simpelt værn mod at funktionerne bruges til at nå interne adresser.
// Bemærk: DNS-tricks (fx 127.0.0.1.nip.io) dækkes ikke.

export function erTilladt(u) {
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const v = u.hostname.toLowerCase();
  // IPv6-literaler (fx [::1], [fc00::1], [fe80::1]) afvises helt
  if (v.startsWith("[") || v.includes(":")) return false;
  if (v === "localhost" || v.endsWith(".local") || v.endsWith(".internal")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v)) {
    const [a, b] = v.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
  }
  return true;
}

const MAKS_OMDIRIGERINGER = 3;

/* fetch der selv følger omdirigeringer og tjekker erTilladt for hvert led */
export async function sikkerFetch(url, options = {}, fetchFn = fetch) {
  let aktuel = new URL(url);
  for (let led = 0; ; led++) {
    if (!erTilladt(aktuel)) throw new Error("Adressen er ikke tilladt");
    const r = await fetchFn(aktuel.toString(), { ...options, redirect: "manual" });
    if (r.status < 300 || r.status >= 400) return r;
    const sted = r.headers.get("location");
    if (!sted) return r;
    // Omdirigeringens krop bruges ikke; luk den, før næste led hentes
    try {
      await r.body?.cancel();
    } catch {}
    if (led >= MAKS_OMDIRIGERINGER) throw new Error("For mange omdirigeringer");
    aktuel = new URL(sted, aktuel);
  }
}
