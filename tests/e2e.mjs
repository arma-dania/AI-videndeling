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
    return json(route, 404, {});
  });
}

let aiKald = 0;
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
    if (lager.size !== 1) throw new Error("noget blev gemt for tidligt");
    if (aiKald !== aiFør) throw new Error("AI'en blev kaldt uden kilde");
    await page.getByText("Hvad gør sitet? (et par sætninger)").locator("..").locator("textarea").fill("Siden laver quizzer til dansktimerne.");
    await page.getByRole("button", { name: "Lad AI'en læse websitet" }).click();
    await synlig(page.getByRole("button", { name: "Gem" }));
    await skærm(page, 390, "e2e-formular-website-390.png");
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole("button", { name: "Gem" }).click();
    await synlig(page.getByRole("link", { name: "Quizzer med Claude" }));
    if (lager.size !== 2) throw new Error("opslaget blev ikke gemt");
    const gemt = [...lager.values()].map((v) => JSON.parse(v)).find((p) => p.art === "Website");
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
