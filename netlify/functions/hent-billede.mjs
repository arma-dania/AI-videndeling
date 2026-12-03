// netlify/functions/hent-billede.mjs
//
// Henter et billede på serveren og returnerer det som base64.
//
// Kaldes som:  /.netlify/functions/hent-billede?url=<billedadresse>
//          eller /.netlify/functions/hent-billede?side=<websiteadresse>
// Svarer med:  { type, data }  eller  { fejl }

import { adgangNægtet } from "../lib/adgang.mjs";
import { erTilladt, sikkerFetch } from "../lib/sikker-url.mjs";
import { skærmbilledeUrl } from "../lib/billede-url.mjs";

const MAKS_BYTES = 4 * 1024 * 1024;
/* Kun et hentet billede må caches; en fejl kan være forbigående og må ikke huskes */
function svar(krop, status = 200) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": krop && krop.fejl ? "no-store" : "private, max-age=3600",
  };
  return new Response(JSON.stringify(krop), { status, headers });
}

export function lavHåndtering(fetchFn) {
  return async (request) => {
    const nægtet = adgangNægtet(request);
    if (nægtet) return nægtet;

    const params = new URL(request.url).searchParams;
    const side = params.get("side");
    const adresse = params.get("url");
    if (!side && !adresse) return svar({ fejl: "Mangler url eller side" }, 400);

    let mål;
    try {
      if (side) {
        const sideMål = new URL(side);
        if (!erTilladt(sideMål)) return svar({ fejl: "Adressen er ikke tilladt" }, 400);
        mål = new URL(skærmbilledeUrl(sideMål.toString()));
      } else {
        mål = new URL(adresse);
        if (!erTilladt(mål)) return svar({ fejl: "Adressen er ikke tilladt" }, 400);
      }
    } catch {
      return svar({ fejl: "Ugyldig adresse" }, 400);
    }

    try {
      const r = await sikkerFetch(
        mål.toString(),
        {
          signal: AbortSignal.timeout(20000),
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; AI-videndeling/1.0; +https://netlify.app)",
            Accept: "image/*",
          },
        },
        fetchFn
      );
      if (!r.ok) return svar({ fejl: `Billedet svarede ${r.status}` });

      const type = r.headers.get("content-type") || "";
      if (!type.toLowerCase().startsWith("image/")) {
        return svar({ fejl: "Indholdet er ikke et billede" });
      }
      const længde = Number(r.headers.get("content-length"));
      if (længde > MAKS_BYTES) return svar({ fejl: "Billedet er for stort" });

      // Læs som strøm og stop så snart grænsen er passeret
      const dele = [];
      let i_alt = 0;
      if (r.body) {
        const læser = r.body.getReader();
        for (;;) {
          const { done, value } = await læser.read();
          if (done) break;
          i_alt += value.length;
          if (i_alt > MAKS_BYTES) {
            await læser.cancel();
            return svar({ fejl: "Billedet er for stort" });
          }
          dele.push(value);
        }
      }
      const bytes = Buffer.concat(dele);

      return svar({
        type: type.split(";")[0].trim().toLowerCase(),
        data: bytes.toString("base64"),
      });
    } catch {
      return svar({ fejl: "Kunne ikke hente billedet" });
    }
  };
}

export default lavHåndtering(fetch);
