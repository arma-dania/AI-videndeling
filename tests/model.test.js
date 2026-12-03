import { test } from "node:test";
import assert from "node:assert/strict";
import {
  videoTjeneste, erVideoLink, knapTekst, rensMærker, alleMærker,
  filtrerOpslag, søgetekst, rensLinks, forfiltrer, nytOpslag, STARTVAERKTOEJER,
} from "../src/model.js";

test("videoTjeneste genkender tjenester", () => {
  assert.equal(videoTjeneste("https://dania.cloud.panopto.eu/Panopto/Pages/Viewer.aspx?id=x"), "Panopto");
  assert.equal(videoTjeneste("https://youtu.be/abc"), "YouTube");
  assert.equal(videoTjeneste("https://www.loom.com/share/x"), "Loom");
  assert.equal(videoTjeneste("https://vimeo.com/123"), "Vimeo");
  assert.equal(videoTjeneste("https://x.sharepoint.com/:v:/s/a/b"), "Teams");
  assert.equal(videoTjeneste("https://teams.microsoft.com/l/x"), "Teams");
  assert.equal(videoTjeneste("https://web.microsoftstream.com/video/x"), "Teams");
  assert.equal(videoTjeneste("https://pestle-overblik.netlify.app"), null);
  assert.equal(videoTjeneste("https://x.streamlit.app"), null);
  assert.equal(videoTjeneste("https://livestream-quiz.netlify.app"), null);
  assert.equal(videoTjeneste("https://www.loom.com/share/livestream-demo"), "Loom");
  assert.equal(videoTjeneste("https://vimeo.com/channels/streamers"), "Vimeo");
  assert.equal(videoTjeneste("https://firma.sharepoint.com/:v:/s/team/video"), "Teams");
});

test("erVideoLink: kendt tjeneste eller videofil", () => {
  assert.equal(erVideoLink("https://x.dk/film.mp4"), true);
  assert.equal(erVideoLink("https://x.dk/film.MOV?x=1"), true);
  assert.equal(erVideoLink("https://youtu.be/abc"), true);
  assert.equal(erVideoLink("https://x.netlify.app"), false);
});

test("knapTekst", () => {
  assert.equal(knapTekst({ url: "https://x.dk/film.mp4", navn: "" }, "Video"), "Se video ↗");
  assert.equal(knapTekst({ url: "https://x.netlify.app", navn: "" }, "Website"), "Åbn website ↗");
  assert.equal(knapTekst({ url: "https://youtu.be/a", navn: "" }, "Video"), "Se video på YouTube ↗");
  assert.equal(knapTekst({ url: "https://x.panopto.eu/a", navn: "" }, "Video"), "Se video i Panopto ↗");
  assert.equal(knapTekst({ url: "https://x.dk/a", navn: "Slides" }, "Video"), "Åbn Slides ↗");
});

test("rensMærker", () => {
  assert.deepEqual(rensMærker([" claude", "Claude", "", "chatgpt"], ["ChatGPT"]), ["claude", "ChatGPT"]);
});

const op = (o) => ({ id: "1", art: "Video", titel: "t", vaerktoejer: [], fag: [], links: [], ...o });

test("alleMærker", () => {
  const liste = [op({ vaerktoejer: ["Claude"] }), op({ vaerktoejer: ["claude"] })];
  assert.deepEqual(alleMærker(liste, "vaerktoejer"), ["Claude"]);
  const m = [op({ vaerktoejer: ["Claude"] }), op({ vaerktoejer: ["Gemini"], slettet: "2026-01-01" })];
  assert.deepEqual(alleMærker(m, "vaerktoejer"), ["Claude"]);
});

test("filtrerOpslag", () => {
  const liste = [
    op({ id: "a", formaal: "Til forberedelsen", vaerktoejer: ["NotebookLM"] }),
    op({ id: "b", formaal: "Til undervisningen", vaerktoejer: ["NotebookLM"] }),
    op({ id: "c", formaal: "Til forberedelsen", vaerktoejer: ["Claude"] }),
    op({ id: "d", formaal: "Til forberedelsen", fag: ["notebooklm"], slettet: "2026-01-01" }),
  ];
  const r = filtrerOpslag(liste, { formaal: "Til forberedelsen", maerke: "notebooklm" });
  assert.deepEqual(r.map((p) => p.id), ["a"]);
  assert.equal(filtrerOpslag(liste, {}).length, 3);
});

test("filtrerOpslag på art", () => {
  const liste = [
    op({ id: "v", art: "Video", formaal: "Til forberedelsen" }),
    op({ id: "w", art: "Website", formaal: "Til forberedelsen" }),
    op({ id: "u", art: "Video", formaal: "Til undervisningen" }),
  ];
  assert.deepEqual(filtrerOpslag(liste, { art: "Video" }).map((p) => p.id), ["v", "u"]);
  assert.deepEqual(
    filtrerOpslag(liste, { art: "Video", formaal: "Til forberedelsen" }).map((p) => p.id),
    ["v"]
  );
  assert.equal(filtrerOpslag(liste, { art: "" }).length, 3);
});

test("søgetekst", () => {
  const t = søgetekst(op({ saadan: "Brug Claude", kilde: { viser: "En SKÆRMOPTAGELSE" } }));
  assert.ok(t.includes("skærmoptagelse"));
  assert.ok(t.includes("brug claude"));
});

test("rensLinks afviser javascript:", () => {
  assert.ok(rensLinks([{ url: "javascript:alert(1)" }]).fejl);
  assert.equal(rensLinks([{ url: "www.dr.dk" }]).links[0].url, "https://www.dr.dk");
});

test("forfiltrer begrænser til 150", () => {
  const mange = Array.from({ length: 200 }, (_, i) => op({ id: String(i), titel: i === 7 ? "regneark" : "x" }));
  const r = forfiltrer("regneark", mange);
  assert.equal(r.length, 150);
  assert.equal(r[0].id, "7");
  assert.equal(forfiltrer("a", mange.slice(0, 3)).length, 3);
});

test("nytOpslag sætter standarder", () => {
  const p = nytOpslag({ art: "Website", titel: "t", links: [{ url: "https://a.dk", navn: "" }] });
  assert.ok(p.id.length > 3);
  assert.equal(p.url, "https://a.dk");
  assert.deepEqual([p.vaerktoejer, p.fag, p.saadan, p.kilde], [[], [], "", {}]);
  assert.match(p.dato, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(nytOpslag({ links: [{ url: "https://a.dk" }], dato: "2020-01-01" }).dato, "2020-01-01");
});

test("STARTVAERKTOEJER", () => {
  assert.deepEqual(STARTVAERKTOEJER, ["Claude", "ChatGPT", "Copilot", "Gemini", "NotebookLM", "Canva", "Netlify"]);
});
