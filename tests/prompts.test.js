import { test } from "node:test";
import assert from "node:assert/strict";
import { websitePrompt, videoPrompt, søgePrompt, videoTekstUdenAI } from "../src/prompts.js";

const tom = { links: [{ url: "https://x.dk", navn: "" }], sider: [], om: "", vaerktoejer: [], fag: [] };

test("websitePrompt kaster uden kilde", () => {
  assert.throws(() => websitePrompt(tom), /ingen kilde/);
});

test("websitePrompt med om-tekst og sidetekst", () => {
  const p = websitePrompt({ ...tom, om: "Et quizspil om moms", vaerktoejer: ["Claude"], fag: ["Regnskab"] });
  assert.ok(p.includes("Et quizspil om moms"));
  assert.ok(p.includes("Til forberedelsen"));
  assert.ok(p.includes("Til undervisningen"));
  assert.ok(p.includes('"formaal"') && p.includes('"vaerktoejer"') && p.includes('"fag"'));
  assert.ok(p.includes("Claude") && p.includes("Regnskab"));
  const q = websitePrompt({ ...tom, sider: [{ url: "https://x.dk", titel: "Min side", tekst: "a".repeat(20000) }] });
  assert.ok(q.includes("Min side"));
  assert.ok(!q.includes("a".repeat(10001)));
});

test("videoPrompt bruger kun svarene og har ingen url", () => {
  const p = videoPrompt({ viser: "Jeg bygger en quiz", brug: "repetition", vaerktoejer: ["Claude"] });
  assert.ok(p.includes("Jeg bygger en quiz") && p.includes("repetition"));
  assert.ok(!p.includes("http"));
  assert.ok(p.includes('"titel"') && p.includes('"beskrivelse"'));
  assert.ok(!p.includes('"formaal"') && !p.includes('"fag"'));
  assert.ok(videoPrompt({ viser: "a", brug: "b", vaerktoejer: [], ytTitel: "Rigtig titel" }).includes("Rigtig titel"));
});

test("videoTekstUdenAI retter dobbelt punktum", () => {
  assert.equal(videoTekstUdenAI({ viser: "en quiz.", brug: "repetition" }), "Videoen viser en quiz. Kan bruges til repetition.");
  assert.equal(videoTekstUdenAI({ viser: "en quiz", brug: "repetition." }), "Videoen viser en quiz. Kan bruges til repetition.");
});

test("søgePrompt indeholder behov og katalog", () => {
  const katalog = [{ id: "1", titel: "T", beskrivelse: "B", formaal: "Til undervisningen", vaerktoejer: [], fag: [], saadan: "" }];
  const p = søgePrompt("quiz om moms", katalog);
  assert.ok(p.includes("quiz om moms"));
  assert.ok(p.includes(JSON.stringify(katalog)));
  assert.ok(p.includes("Højst 8"));
});
