import { test } from "node:test";
import assert from "node:assert/strict";
import { adgangNægtet } from "../netlify/lib/adgang.mjs";

function med(kode, header, fn) {
  const før = process.env.VIDENDELING_KODE;
  if (kode === undefined) delete process.env.VIDENDELING_KODE;
  else process.env.VIDENDELING_KODE = kode;
  try {
    const headers = header === undefined ? {} : { "x-vidensdeling-kode": header };
    return fn(new Request("https://example.com/", { headers }));
  } finally {
    if (før === undefined) delete process.env.VIDENDELING_KODE;
    else process.env.VIDENDELING_KODE = før;
  }
}

test("uden kode på serveren → 500", async () => {
  const svar = med(undefined, "hvad som helst", adgangNægtet);
  assert.equal(svar.status, 500);
  assert.deepEqual(await svar.json(), {
    fejl: "VIDENDELING_KODE mangler. Sæt den i Netlify under Environment variables.",
  });
});

test("forkert kode → 401", () => {
  const svar = med("hemmelig", "forkert", adgangNægtet);
  assert.equal(svar.status, 401);
});

test("rigtig kode med æøå (URI-kodet header) → null", () => {
  const kode = "blåbærgrød æøå";
  assert.equal(med(kode, encodeURIComponent(kode), adgangNægtet), null);
});
