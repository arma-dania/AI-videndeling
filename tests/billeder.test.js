import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeId, hentAutoBillede, skærmbilledeUrl, skaleretMål, billedeFraIndsæt } from "../src/billeder.js";
import { hentSideTekst, hentSideInfo } from "../src/data.js";

test("youtubeId finder id i de almindelige adresser", () => {
  assert.equal(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ?si=x"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://www.youtube.com/shorts/abcDEF12345"), "abcDEF12345");
  assert.equal(youtubeId("https://m.youtube.com/live/abcDEF12345"), "abcDEF12345");
  assert.equal(youtubeId("https://www.youtube.com/embed/abcDEF12345"), "abcDEF12345");
  assert.equal(youtubeId("https://vimeo.com/123456789"), "");
  assert.equal(youtubeId("https://www.youtube.com/"), "");
  assert.equal(youtubeId("ikke en adresse"), "");
});

test("skærmbilledeUrl bruger thum.io med fast størrelse", () => {
  assert.equal(
    skærmbilledeUrl("https://x.dk/a"),
    "https://image.thum.io/get/width/1200/crop/750/noanimate/https://x.dk/a"
  );
});

function falske({ server = {}, info = null } = {}) {
  const kald = [];
  return {
    kald,
    hentServer: async (param, adresse) => {
      kald.push([param, adresse]);
      return server[`${param}=${adresse}`] || null;
    },
    hentInfo: async (url) => {
      kald.push(["info", url]);
      return info;
    },
    skaler: async (rå) => `skaleret:${rå}`,
  };
}

test("YouTube bruger miniaturen og spørger ikke siden", async () => {
  const f = falske({ server: { "url=https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg": "yt" } });
  const b = await hentAutoBillede("https://youtu.be/dQw4w9WgXcQ", "Video", f);
  assert.equal(b, "skaleret:yt");
  assert.deepEqual(f.kald, [["url", "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"]]);
});

test("og:image bruges før skærmbillede", async () => {
  const f = falske({ info: { billede: "https://x.dk/og.png" }, server: { "url=https://x.dk/og.png": "og" } });
  const b = await hentAutoBillede("https://x.dk", "Website", f);
  assert.equal(b, "skaleret:og");
  assert.ok(!f.kald.some(([p]) => p === "side"));
});

test("website uden og:image falder tilbage til skærmbillede", async () => {
  const f = falske({ info: { billede: "" }, server: { "side=https://x.dk": "skærm" } });
  assert.equal(await hentAutoBillede("https://x.dk", "Website", f), "skaleret:skærm");
});

test("video får aldrig skærmbillede", async () => {
  const f = falske({ info: { billede: "" }, server: { "side=https://x.dk/v": "skærm" } });
  assert.equal(await hentAutoBillede("https://x.dk/v", "Video", f), null);
  assert.ok(!f.kald.some(([p]) => p === "side"));
});

test("fejl i et trin går videre til næste, og intet kaster", async () => {
  const f = falske();
  f.skaler = async (rå) => {
    if (rå === "dod") throw new Error("kan ikke læses");
    return `skaleret:${rå}`;
  };
  f.hentServer = async (param, adresse) => (adresse === "https://x.dk/og.png" ? "dod" : param === "side" ? "skærm" : null);
  f.hentInfo = async () => ({ billede: "https://x.dk/og.png" });
  assert.equal(await hentAutoBillede("https://x.dk", "Website", f), "skaleret:skærm");
  const g = falske();
  g.hentInfo = async () => {
    throw new Error("net");
  };
  assert.equal(await hentAutoBillede("https://x.dk", "Video", g), null);
});

test("hentSideTekst giver null under 200 tegn, hentSideInfo giver altid billede", async () => {
  const gammel = globalThis.fetch;
  const svar = (krop, ok = true) => async () => ({ ok, json: async () => krop });
  try {
    globalThis.fetch = svar({ titel: "T", tekst: "kort", billede: "https://x.dk/a.png" });
    assert.equal(await hentSideTekst("https://x.dk"), null);
    assert.deepEqual(await hentSideInfo("https://x.dk"), { titel: "T", tekst: "kort", billede: "https://x.dk/a.png" });
    globalThis.fetch = svar({ titel: "T", tekst: "x".repeat(300) });
    const d = await hentSideTekst("https://x.dk");
    assert.equal(d.tekst.length, 300);
    assert.equal((await hentSideInfo("https://x.dk")).billede, "");
    globalThis.fetch = svar({}, false);
    assert.equal(await hentSideInfo("https://x.dk"), null);
    globalThis.fetch = async () => {
      throw new Error("net");
    };
    assert.equal(await hentSideInfo("https://x.dk"), null);
  } finally {
    globalThis.fetch = gammel;
  }
});

test("skaleretMål: højst 1000 px bred og 3000 px høj, aldrig forstørret", () => {
  assert.deepEqual(skaleretMål(2000, 1000), { bredde: 1000, højde: 500 });
  assert.deepEqual(skaleretMål(1000, 9000), { bredde: 333, højde: 3000 });
  assert.deepEqual(skaleretMål(500, 6000), { bredde: 250, højde: 3000 });
  assert.deepEqual(skaleretMål(400, 300), { bredde: 400, højde: 300 });
});

function indsætEvent({ typer = [], billede = true, mål = null }) {
  const fil = { kind: "file", type: "image/png", getAsFile: () => "BLOB" };
  return {
    target: mål,
    clipboardData: { types: typer, items: billede ? [{ kind: "string", type: "text/plain" }, fil] : [] },
  };
}
const felt = (tagName, isContentEditable = false) => ({ nodeType: 1, tagName, isContentEditable });

test("billedeFraIndsæt: tekst og billede ind i et tekstfelt går igennem som tekst", () => {
  for (const mål of [felt("TEXTAREA"), felt("INPUT"), felt("DIV", true)]) {
    assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["text/plain", "Files"], mål })), null);
  }
  assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["text/html", "Files"], mål: felt("DIV", true) })), null);
});

test("billedeFraIndsæt: 'Kopiér billede' (billede + kun text/html) i et tekstfelt giver billedet", () => {
  for (const mål of [felt("TEXTAREA"), felt("INPUT")]) {
    assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["text/html", "Files"], mål })), "BLOB");
  }
});

test("billedeFraIndsæt: rent billede overalt, og alt uden for tekstfelter, giver billedet", () => {
  assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["Files"], mål: felt("TEXTAREA") })), "BLOB");
  assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["text/plain", "Files"], mål: felt("BODY") })), "BLOB");
  assert.equal(billedeFraIndsæt(indsætEvent({ typer: ["text/plain"], billede: false, mål: felt("BODY") })), null);
});
