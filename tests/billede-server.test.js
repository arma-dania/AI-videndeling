import { test } from "node:test";
import assert from "node:assert/strict";
import { erTilladt, sikkerFetch } from "../netlify/lib/sikker-url.mjs";
import { skærmbilledeUrl, youtubeMiniature } from "../netlify/lib/billede-url.mjs";
import { lavHåndtering } from "../netlify/functions/hent-billede.mjs";
import hentSide from "../netlify/functions/hent-side.mjs";

test("erTilladt afviser interne adresser og ukendte protokoller", () => {
  for (const u of [
    "http://127.0.0.1", "http://10.0.0.1", "http://localhost", "http://[::1]/",
    "http://[fc00::1]/", "http://[fe80::1]/", "ftp://x.dk",
  ]) assert.equal(erTilladt(new URL(u)), false, u);
  assert.equal(erTilladt(new URL("https://eadania.dk")), true);
});

test("skærmbilledeUrl og youtubeMiniature", () => {
  assert.equal(
    skærmbilledeUrl("https://x.netlify.app/"),
    "https://image.thum.io/get/width/1200/crop/750/noanimate/https://x.netlify.app/"
  );
  const yt = "https://i.ytimg.com/vi/abc123/hqdefault.jpg";
  assert.equal(youtubeMiniature("https://youtu.be/abc123"), yt);
  assert.equal(youtubeMiniature("https://www.youtube.com/watch?v=abc123"), yt);
  assert.equal(youtubeMiniature("https://eadania.dk/x"), null);
});

const KODE = "hemmelig";
async function kald(fetchFn, sti, medKode = true) {
  const før = process.env.VIDENDELING_KODE;
  process.env.VIDENDELING_KODE = KODE;
  try {
    const headers = medKode ? { "x-vidensdeling-kode": KODE } : {};
    return await lavHåndtering(fetchFn)(new Request("https://example.com/f" + sti, { headers }));
  } finally {
    if (før === undefined) delete process.env.VIDENDELING_KODE;
    else process.env.VIDENDELING_KODE = før;
  }
}
const ingenFetch = () => assert.fail("fetch må ikke kaldes");

test("hent-billede: uden kode → 401", async () => {
  assert.equal((await kald(ingenFetch, "?url=https://a.dk/x.png", false)).status, 401);
});

test("hent-billede: intern adresse → 400", async () => {
  assert.equal((await kald(ingenFetch, "?url=http://127.0.0.1/x.png")).status, 400);
  assert.equal((await kald(ingenFetch, "")).status, 400);
});

test("hent-billede: html afvises", async () => {
  const f = async () => new Response("<html>", { headers: { "content-type": "text/html" } });
  const r = await kald(f, "?url=https://a.dk/x");
  assert.equal(r.status, 200);
  assert.ok((await r.json()).fejl);
});

test("hent-billede: for stort afvises", async () => {
  const f = async () =>
    new Response(new Uint8Array(4 * 1024 * 1024 + 1), { headers: { "content-type": "image/png" } });
  assert.ok((await (await kald(f, "?url=https://a.dk/x.png")).json()).fejl);
});

test("hent-billede: billede returneres som base64", async () => {
  const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const f = async () => new Response(bytes, { headers: { "content-type": "image/png" } });
  const r = await (await kald(f, "?url=https://a.dk/x.png")).json();
  assert.deepEqual(r, { type: "image/png", data: Buffer.from(bytes).toString("base64") });
});

test("hent-billede: ?side= henter thum.io-adressen", async () => {
  let kaldt;
  const f = async (u) => {
    kaldt = u;
    return new Response(new Uint8Array([1]), { headers: { "content-type": "image/jpeg" } });
  };
  await kald(f, "?side=" + encodeURIComponent("https://x.netlify.app/"));
  assert.equal(kaldt, "https://image.thum.io/get/width/1200/crop/750/noanimate/https://x.netlify.app/");
});

test("hent-side: returnerer absolut og:image", async () => {
  const før = process.env.VIDENDELING_KODE;
  process.env.VIDENDELING_KODE = KODE;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('<html><head><meta property="og:image" content="/img/a.png"><title>T</title></head></html>', {
      headers: { "content-type": "text/html" },
    });
  try {
    const r = await hentSide(
      new Request("https://example.com/f?url=https://a.dk/side", { headers: { "x-vidensdeling-kode": KODE } })
    );
    assert.equal((await r.json()).billede, "https://a.dk/img/a.png");
  } finally {
    globalThis.fetch = origFetch;
    if (før === undefined) delete process.env.VIDENDELING_KODE;
    else process.env.VIDENDELING_KODE = før;
  }
});

test("hent-billede: omdirigering til intern adresse afvises, intern adresse hentes aldrig", async () => {
  const kald1 = [];
  const f = async (u) => {
    kald1.push(u);
    return new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } });
  };
  const r = await kald(f, "?url=https://a.dk/x.png");
  assert.ok(r.status === 400 || (await r.json()).fejl);
  assert.deepEqual(kald1, ["https://a.dk/x.png"]);
});

test("hent-billede: tilladt omdirigering følges (relativ Location)", async () => {
  const kald1 = [];
  const f = async (u) => {
    kald1.push(u);
    if (kald1.length === 1) return new Response(null, { status: 301, headers: { location: "/ny.png" } });
    return new Response(new Uint8Array([7]), { headers: { "content-type": "image/png" } });
  };
  const r = await (await kald(f, "?url=https://a.dk/x.png")).json();
  assert.deepEqual(kald1, ["https://a.dk/x.png", "https://a.dk/ny.png"]);
  assert.equal(r.type, "image/png");
});

test("hent-billede: for mange omdirigeringer afvises", async () => {
  const f = async () => new Response(null, { status: 302, headers: { location: "https://a.dk/igen" } });
  assert.ok((await (await kald(f, "?url=https://a.dk/x.png")).json()).fejl);
});

test("hent-billede: stor content-length afvises", async () => {
  const f = async () =>
    new Response(new Uint8Array(10), {
      headers: { "content-type": "image/png", "content-length": String(5 * 1024 * 1024) },
    });
  assert.ok((await (await kald(f, "?url=https://a.dk/x.png")).json()).fejl);
});

test("hent-billede: stor strøm uden content-length afvises og stoppes", async () => {
  let sendt = 0;
  const strøm = new ReadableStream({
    pull(c) {
      sendt++;
      c.enqueue(new Uint8Array(1024 * 1024));
      if (sendt > 50) c.close();
    },
  });
  const f = async () => new Response(strøm, { headers: { "content-type": "image/png" } });
  assert.ok((await (await kald(f, "?url=https://a.dk/x.png")).json()).fejl);
  assert.ok(sendt < 20, "strømmen skulle være afbrudt, sendt=" + sendt);
});

test("hent-billede: ?side= med intern adresse → 400 uden fetch", async () => {
  assert.equal((await kald(ingenFetch, "?side=http://10.0.0.1/")).status, 400);
});

test("hent-side: omdirigering til intern adresse hentes ikke", async () => {
  const før = process.env.VIDENDELING_KODE;
  process.env.VIDENDELING_KODE = KODE;
  const orig = globalThis.fetch;
  const kald1 = [];
  globalThis.fetch = async (u) => {
    kald1.push(String(u));
    return new Response(null, { status: 302, headers: { location: "http://10.0.0.5/" } });
  };
  try {
    const r = await hentSide(
      new Request("https://example.com/f?url=https://a.dk/side", { headers: { "x-vidensdeling-kode": KODE } })
    );
    assert.ok((await r.json()).fejl);
    assert.deepEqual(kald1, ["https://a.dk/side"]);
  } finally {
    globalThis.fetch = orig;
    if (før === undefined) delete process.env.VIDENDELING_KODE;
    else process.env.VIDENDELING_KODE = før;
  }
});

test("hent-billede: fejlsvar må ikke caches, billeder må", async () => {
  const html = async () => new Response("<html>", { headers: { "content-type": "text/html" } });
  assert.equal((await kald(html, "?url=https://a.dk/x")).headers.get("cache-control"), "no-store");
  assert.equal((await kald(ingenFetch, "?url=http://127.0.0.1/x.png")).headers.get("cache-control"), "no-store");
  const png = async () => new Response(new Uint8Array([1]), { headers: { "content-type": "image/png" } });
  assert.equal((await kald(png, "?url=https://a.dk/x.png")).headers.get("cache-control"), "private, max-age=3600");
});

test("sikkerFetch lukker omdirigeringens krop, før næste led hentes", async () => {
  let lukket = 0;
  const krop = () =>
    new ReadableStream({
      pull(c) {
        c.enqueue(new Uint8Array(10));
      },
      cancel() {
        lukket++;
      },
    });
  const kald1 = [];
  const f = async (u) => {
    kald1.push(u);
    if (kald1.length === 1) {
      assert.equal(lukket, 0);
      return new Response(krop(), { status: 302, headers: { location: "/ny.png" } });
    }
    assert.equal(lukket, 1, "kroppen skulle være lukket før andet led");
    return new Response(new Uint8Array([7]), { headers: { "content-type": "image/png" } });
  };
  const r = await sikkerFetch("https://a.dk/x.png", {}, f);
  assert.equal(r.status, 200);
  assert.equal(lukket, 1);
});
