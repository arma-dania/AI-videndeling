// Ende-til-ende-tjek af AI videndeling med Playwright mod `vite preview`.
// Kør med: npm run build && npm run e2e
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";

// Playwright er installeret globalt (NODE_PATH), ikke i projektet
const { chromium } = createRequire(import.meta.url)("playwright");

const SKAERM = process.env.SKAERMBILLEDER || tmpdir();
mkdirSync(SKAERM, { recursive: true });
const KODE = "test-kode";
const RØDT_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGP4z8AARww4OQD1MQv1NXv7ggAAAABJRU5ErkJggg==";
const BLÅT_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEElEQVR4nGNgYPiPAw2gBADTeS/R6fwvzgAAAABJRU5ErkJggg==";

const frieport = () =>
  new Promise((ok) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

const port = await frieport();
const base = `http://localhost:${port}`;
const server = spawn("node_modules/.bin/vite", ["preview", "--port", String(port), "--strictPort"], { stdio: "ignore" });
const stop = () => server.kill();
process.on("exit", stop);

async function ventPåServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("vite preview startede ikke");
}

/* Lille lager i hukommelsen og faste svar fra Netlify-funktionerne */
const lager = new Map();
let gyldigKode = KODE;
let billedeSvar = { fejl: "Kunne ikke hente billedet" }; // hent-billede
const alleKald = []; // praefikser i lagerets "alle"-kald
const json = (route, status, krop) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(krop) });

async function opsæt(page) {
  await page.route("**/.netlify/functions/**", async (route) => {
    const req = route.request();
    const navn = new URL(req.url()).pathname.split("/").pop();
    if (navn === "lager") {
      const kode = decodeURIComponent(req.headers()["x-vidensdeling-kode"] || "");
      if (kode !== gyldigKode) return json(route, 401, { fejl: "Forkert kode" });
      const k = req.postDataJSON();
      if (k.handling === "alle") {
        const v = {};
        alleKald.push(k.praefiks);
        for (const [n, x] of lager) if (n.startsWith(k.praefiks)) v[n] = x;
        return json(route, 200, { vaerdier: v });
      }
      if (k.handling === "set") lager.set(k.noegle, k.vaerdi);
      if (k.handling === "delete") lager.delete(k.noegle);
      if (k.handling === "get") return json(route, 200, { vaerdi: lager.get(k.noegle) ?? null });
      return json(route, 200, { ok: true });
    }
    if (navn === "ai") {
      aiKald++;
      const prompt = req.postDataJSON().messages[0].content;
      const svar = prompt.includes("formaal")
        ? { titel: "Quizzer med Claude", beskrivelse: "Et website, der laver quizzer.", formaal: "Til forberedelsen", vaerktoejer: ["claude "], fag: ["Dansk"] }
        : { titel: "Video om NotebookLM", beskrivelse: "En video om at forberede sig." };
      return json(route, 200, { content: [{ type: "text", text: JSON.stringify(svar) }] });
    }
    if (navn === "hent-side") {
      const url = new URL(req.url()).searchParams.get("url") || "";
      const tekst = url.includes("react-side.netlify.app") ? "" : "Tekst om siden. ".repeat(30);
      return json(route, 200, { titel: "Et site", tekst });
    }
    if (navn === "hent-billede") return json(route, 200, billedeSvar);
    return json(route, 404, {});
  });
}

let aiKald = 0;
const opslagILager = () => [...lager].filter(([n]) => n.startsWith("aividendeling:opslag:")).map(([, v]) => JSON.parse(v));
const billedeIdLager = (id) => lager.get(`aividendeling:billede:${id}`);
const resultat = [];
async function scenarie(navn, fn) {
  try {
    await fn();
    resultat.push([navn, true]);
    console.log(`OK    ${navn}`);
  } catch (e) {
    resultat.push([navn, false]);
    console.log(`FEJL  ${navn}: ${String(e.message).split("\n")[0]}`);
  }
}

const synlig = (loc) => loc.waitFor({ state: "visible", timeout: 5000 });
const skærm = async (page, bredde, filnavn, højde = 900) => {
  await page.setViewportSize({ width: bredde, height: højde });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SKAERM}/${filnavn}`, fullPage: true });
};

let browser;
try {
  await ventPåServer();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await opsæt(page);
  await page.goto(base);

  const gåInd = async (kode) => {
    await page.getByLabel("Dit navn").fill("Anne");
    await page.getByLabel("Kode").fill(kode);
    await page.getByRole("button", { name: "Gå ind" }).click();
  };

  await scenarie("(a) forkert kode afvises, rigtig kode giver tomt katalog", async () => {
    await synlig(page.getByRole("heading", { name: "AI videndeling" }));
    await skærm(page, 1280, "e2e-landing-1280.png");
    await skærm(page, 390, "e2e-landing-390.png", 800);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gåInd("forkert");
    await synlig(page.getByText("Koden er forkert."));
    await page.getByLabel("Kode").fill(KODE);
    await page.getByRole("button", { name: "Gå ind" }).click();
    await synlig(page.getByText("Her er ingen opslag endnu"));
  });

  await scenarie("(b) video med Panopto-link giver knappen 'Se video i Panopto ↗'", async () => {
    await page.getByRole("button", { name: "+ Del" }).first().click();
    await page.getByLabel("Link 1", { exact: true }).fill("https://sdu.cloud.panopto.eu/Panopto/Pages/Viewer.aspx?id=abc");
    await page.getByRole("button", { name: "Del en video" }).waitFor();
    if ((await page.getByRole("button", { name: "Del en video" }).getAttribute("aria-pressed")) !== "true")
      throw new Error("valget skiftede ikke til video");
    await page.getByText("Hvad viser videoen?").locator("..").locator("textarea").fill("hvordan jeg bruger NotebookLM");
    await page.getByText("Hvad kan man bruge det til?").locator("..").locator("textarea").fill("at forberede sig hurtigere");
    await page.getByRole("button", { name: "Sæt det op" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
    if ((await page.getByLabel("Titel").inputValue()) !== "Video om NotebookLM") throw new Error("titel ikke udfyldt");
    await skærm(page, 1280, "e2e-formular-video-1280.png");
    await page.getByRole("button", { name: "Gem" }).click();
    await synlig(page.getByRole("link", { name: "Se video i Panopto ↗" }));
  });

  await scenarie("(c) website uden læsbar tekst beder om en beskrivelse og gemmer", async () => {
    await page.getByRole("button", { name: "+ Del" }).first().click();
    const aiFør = aiKald;
    await page.getByRole("button", { name: "Del et website" }).click();
    await page.getByLabel("Link 1", { exact: true }).fill("https://react-side.netlify.app");
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await synlig(page.getByText("Hvad gør sitet? (et par sætninger)"));
    await synlig(page.getByText("AI'en kunne ikke læse sitet – skriv et par sætninger om det"));
    if (opslagILager().length !== 1) throw new Error("noget blev gemt for tidligt");
    if (aiKald !== aiFør) throw new Error("AI'en blev kaldt uden kilde");
    await page.getByText("Hvad gør sitet? (et par sætninger)").locator("..").locator("textarea").fill("Siden laver quizzer til dansktimerne.");
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
    await skærm(page, 390, "e2e-formular-website-390.png");
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole("button", { name: "Gem" }).click();
    await synlig(page.getByRole("link", { name: "Quizzer med Claude" }));
    if (opslagILager().length !== 2) throw new Error("opslaget blev ikke gemt");
    const gemt = opslagILager().find((p) => p.art === "Website");
    if (gemt.kilde.om !== "Siden laver quizzer til dansktimerne.") throw new Error("kilde.om mangler");
    if (gemt.vaerktoejer[0] !== "Claude") throw new Error("mærket blev ikke rettet til kendt stavemåde");
  });

  await scenarie("(c2) skift fra website til video rydder AI'ens titel og beskrivelse", async () => {
    await page.getByRole("button", { name: "+ Del" }).first().click();
    await page.getByLabel("Link 1", { exact: true }).fill("https://react-side.netlify.app");
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await page.getByText("Hvad gør sitet? (et par sætninger)").locator("..").locator("textarea").fill("Siden laver quizzer til dansktimerne.");
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
    if ((await page.getByLabel("Titel").inputValue()) !== "Quizzer med Claude") throw new Error("website-titel ikke udfyldt");
    await page.getByRole("button", { name: "Del en video" }).click();
    await page.getByText("Hvad viser videoen?").locator("..").locator("textarea").fill("en gennemgang");
    await page.getByText("Hvad kan man bruge det til?").locator("..").locator("textarea").fill("at undervise");
    await page.getByRole("button", { name: "Skriv selv" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
    if ((await page.getByLabel("Titel").inputValue()) !== "") throw new Error("titlen blev ikke ryddet ved skift til video");
    if ((await page.getByLabel("Beskrivelse").inputValue()).includes("quizzer")) throw new Error("website-beskrivelsen blev ikke ryddet");
    await page.getByRole("button", { name: "Annuller" }).click();
    await page.locator("li.vd-post").first().waitFor();
  });

  await scenarie("(d) mærke og formålsfane filtrerer kataloget", async () => {
    await page.locator("li.vd-post").first().waitFor();
    await skærm(page, 1280, "e2e-katalog-1280.png");
    await skærm(page, 390, "e2e-katalog-390.png", 800);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator("li.vd-post button.vd-chip", { hasText: "Claude" }).first().click();
    await page.waitForTimeout(200);
    if ((await page.locator("li.vd-post").count()) !== 1) throw new Error("mærkefilteret viste ikke kun Claude-opslag");
    await synlig(page.getByRole("link", { name: "Quizzer med Claude" }));
    await page.getByRole("button", { name: /Fjern mærkefilteret/ }).click();
    if ((await page.locator("li.vd-post").count()) !== 2) throw new Error("filteret blev ikke fjernet");
    await page.getByRole("button", { name: "Til forberedelsen" }).first().click();
    await page.waitForTimeout(200);
    if ((await page.locator("li.vd-post").count()) !== 1) throw new Error("fanen filtrerede ikke");
    await page.getByRole("button", { name: "Alle", exact: true }).first().click();
    await page.getByRole("button", { name: "Videoer" }).click();
    await page.waitForTimeout(200);
    if ((await page.locator("li.vd-post").count()) !== 1) throw new Error("typefilteret Videoer viste ikke kun videoer");
    await synlig(page.getByRole("link", { name: /Se video i Panopto/ }));
    await page.getByRole("button", { name: "Alle typer" }).click();
    await page.locator("li.vd-post button.vd-chip", { hasText: "Website" }).first().click();
    await page.waitForTimeout(200);
    if ((await page.locator("li.vd-post").count()) !== 1) throw new Error("klik på typen Website filtrerede ikke");
    await synlig(page.getByRole("link", { name: "Quizzer med Claude" }));
    await page.getByRole("button", { name: "Alle typer" }).click();
  });


  /* Deler et website: linket, AI'en og Gem. Giver det nye opslag. */
  const delWebsite = async (url, ventPåBillede = false) => {
    await page.getByRole("button", { name: "+ Del" }).first().click();
    await page.getByLabel("Link 1", { exact: true }).fill(url);
    if (ventPåBillede) await synlig(page.locator("img.vd-forhaand"));
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
  };
  const gemOgFind = async () => {
    const før = new Set(opslagILager().map((p) => p.id));
    await page.getByRole("button", { name: "Gem" }).click();
    await page.locator("li.vd-post").first().waitFor();
    await page.waitForTimeout(400);
    const nyt = opslagILager().find((p) => !før.has(p.id));
    if (!nyt) throw new Error("opslaget blev ikke gemt");
    return nyt;
  };
  const pixel = (loc) =>
    loc.evaluate((img) => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d").drawImage(img, 0, 0);
      return [...c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1).data].slice(0, 3);
    });

  await scenarie("(f) et website får billede automatisk, og kortet viser et img", async () => {
    billedeSvar = { type: "image/png", data: RØDT_PNG };
    await delWebsite("https://billedeside.netlify.app", true);
    await skærm(page, 1280, "billede-formular-1280.png");
    await page.setViewportSize({ width: 1280, height: 900 });
    const post = await gemOgFind();
    if (!post.billede) throw new Error("opslaget mangler billede: true");
    const gemt = billedeIdLager(post.id);
    if (!gemt || !gemt.startsWith("data:image/jpeg")) throw new Error("billedet blev ikke gemt som JPEG-data-URL");
    const img = page.locator("li.vd-post").first().locator("img");
    await synlig(img);
    if ((await img.getAttribute("alt")) !== post.titel) throw new Error("alt-teksten er ikke titlen");
    await skærm(page, 1280, "billede-katalog-1280.png");
    await skærm(page, 390, "billede-katalog-390.png", 800);
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  await scenarie("(g) svarer hent-billede med fejl, kan opslaget stadig gemmes og viser standardgrafikken", async () => {
    billedeSvar = { fejl: "Kunne ikke hente billedet" };
    // Vent på, at hent-billede faktisk er kaldt og har svaret med fejl, før standardgrafikken tjekkes
    const billedkald = page.waitForResponse(
      (r) => r.url().includes("/hent-billede?") && r.url().includes(encodeURIComponent("https://uden-billede.netlify.app")),
      { timeout: 10000 }
    );
    await delWebsite("https://uden-billede.netlify.app");
    const svar = await billedkald;
    if (!(await svar.json()).fejl) throw new Error("hent-billede svarede ikke med fejl");
    await page.getByText("Henter billede …").waitFor({ state: "detached", timeout: 5000 });
    if ((await page.locator("img.vd-forhaand").count()) !== 0) throw new Error("der vistes et billede uden kilde");
    const post = await gemOgFind();
    if (post.billede) throw new Error("opslaget burde ikke have billede");
    if (billedeIdLager(post.id)) throw new Error("der blev gemt et billede");
    const kort = page.locator("li.vd-post").first();
    await synlig(kort.locator(".vd-standardbillede"));
    if ((await kort.locator("img").count()) !== 0) throw new Error("kortet viste et img");
    if (!(await kort.locator(".vd-standardbillede").textContent()).includes("Website")) throw new Error("standardgrafikken mangler typen");
    // Ældre opslag uden billede viser også standardgrafikken
    if ((await page.locator("li.vd-post .vd-standardbillede").count()) < 3) throw new Error("opslag uden billede viser ikke standardgrafikken");
  });

  await scenarie("(h) et eget billede erstatter det automatiske og overlever Redigér → Gem", async () => {
    billedeSvar = { type: "image/png", data: RØDT_PNG };
    await delWebsite("https://eget-billede.netlify.app", true);
    const forhaand = page.locator("img.vd-forhaand");
    if ((await pixel(forhaand))[0] < 200) throw new Error("det automatiske billede er ikke rødt");
    await page.locator('input[type="file"]').setInputFiles({ name: "mit.png", mimeType: "image/png", buffer: Buffer.from(BLÅT_PNG, "base64") });
    await page.waitForFunction(() => {
      const i = document.querySelector("img.vd-forhaand");
      return i && i.src.startsWith("data:image/jpeg");
    });
    const [r, , b] = await pixel(forhaand);
    if (!(b > 200 && r < 80)) throw new Error("det egne billede (blåt) erstattede ikke det automatiske");
    const post = await gemOgFind();
    const før = billedeIdLager(post.id);
    if (!før) throw new Error("det egne billede blev ikke gemt");
    // Redigér og gem uden at røre billedet
    await page.locator("li.vd-post").first().getByRole("button", { name: "Redigér" }).click();
    await synlig(page.locator("li.vd-post-ret img.vd-forhaand"));
    await page.getByRole("button", { name: "Gem ændringer" }).click();
    await page.locator("li.vd-post-ret").waitFor({ state: "detached" });
    if (billedeIdLager(post.id) !== før) throw new Error("billedet ændrede sig ved Redigér → Gem");
    const kortImg = page.locator("li.vd-post").first().locator("img");
    await synlig(kortImg);
    if (!((await pixel(kortImg))[2] > 200)) throw new Error("kortet viser ikke det egne billede");
    // Fjern billedet under Redigér
    await page.locator("li.vd-post").first().getByRole("button", { name: "Redigér" }).click();
    await page.getByRole("button", { name: "Fjern billede" }).click();
    if (billedeIdLager(post.id) !== før) throw new Error("billedet blev fjernet, før der blev gemt");
    await page.getByRole("button", { name: "Gem ændringer" }).click();
    await synlig(page.locator("li.vd-post").first().locator(".vd-standardbillede"));
    if (billedeIdLager(post.id)) throw new Error("billedet blev ikke slettet fra lageret");
    if (opslagILager().find((p) => p.id === post.id).billede) throw new Error("billede: true blev ikke fjernet");
  });

  await scenarie("(h2) Ctrl+V med tekst og billede i et tekstfelt indsætter teksten, ikke billedet", async () => {
    billedeSvar = { type: "image/png", data: RØDT_PNG };
    await delWebsite("https://indsaet.netlify.app", true);
    const forhaand = page.locator("img.vd-forhaand");
    const førSrc = await forhaand.getAttribute("src");
    const felt = page.getByLabel("Beskrivelse");
    await felt.fill("Start ");
    const indsæt = (mål, medTekst) =>
      page.evaluate(
        async ({ mål, medTekst, png }) => {
          const el = mål === "felt" ? document.activeElement : document.body;
          const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
          const dt = new DataTransfer();
          if (medTekst) dt.setData("text/plain", "fra Excel");
          dt.items.add(new File([bytes], "celle.png", { type: "image/png" }));
          const e = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
          const ikkeStoppet = el.dispatchEvent(e);
          // Browseren indsætter ikke selv tekst ved et syntetisk event; gør det, hvis ingen stoppede det
          if (ikkeStoppet && medTekst && mål === "felt") {
            el.setRangeText("fra Excel", el.selectionStart, el.selectionEnd, "end");
            el.dispatchEvent(new Event("input", { bubbles: true }));
          }
          return ikkeStoppet;
        },
        { mål, medTekst, png: BLÅT_PNG }
      );
    await felt.focus();
    if (!(await indsæt("felt", true))) throw new Error("tekst og billede i tekstfeltet blev stoppet (preventDefault)");
    await page.waitForTimeout(500);
    if ((await felt.inputValue()) !== "Start fra Excel") throw new Error("teksten fra udklipsholderen kom ikke med");
    if ((await forhaand.getAttribute("src")) !== førSrc) throw new Error("billedet blev erstattet ved indsætning af tekst");
    // Kontrol: et rent billede uden for tekstfelter erstatter stadig billedet
    if (await indsæt("side", false)) throw new Error("et rent billede blev ikke fanget");
    await page.waitForFunction((før) => {
      const i = document.querySelector("img.vd-forhaand");
      return i && i.src !== før;
    }, førSrc);
    if (!((await pixel(forhaand))[2] > 200)) throw new Error("det indsatte billede (blåt) blev ikke brugt");
    await page.getByRole("button", { name: "Annuller" }).click();
    await page.locator("li.vd-post").first().waitFor();
  });

  await scenarie("(i) kataloget henter kun opslag i det samlede kald (præfikset aividendeling:opslag:)", async () => {
    if (!alleKald.length) throw new Error("ingen alle-kald registreret");
    const forkert = alleKald.filter((p) => p !== "aividendeling:opslag:");
    if (forkert.length) throw new Error(`alle-kald med præfikset ${forkert[0]}`);
  });

  await scenarie("(e) 401 ved genindlæsning sender tilbage til landingssiden med navnet", async () => {
    gyldigKode = "ny-kode";
    await page.reload();
    await synlig(page.getByRole("button", { name: "Gå ind" }));
    if ((await page.getByLabel("Dit navn").inputValue()) !== "Anne") throw new Error("navnet er ikke udfyldt");
  });
} catch (e) {
  console.log(`FEJL  opsætning: ${e.message}`);
  resultat.push(["opsætning", false]);
} finally {
  if (browser) await browser.close();
  stop();
}

const fejlede = resultat.filter(([, ok]) => !ok).length;
console.log(fejlede ? `${fejlede} scenarie(r) fejlede` : "Alle scenarier OK");
process.exit(fejlede ? 1 : 0);
