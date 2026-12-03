// netlify/lib/sikker-url.mjs
//
// Simpelt værn mod at funktionerne bruges til at nå interne adresser.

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
