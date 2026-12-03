import React, { useEffect, useRef, useState } from "react";
import { FORMAAL, STARTVAERKTOEJER, ER_YOUTUBE, erVideoLink, erWebadresse, normaliserUrl, rensLinks, rensMærker, alleMærker, nytOpslag, udtrækJson, idag } from "./model.js";
import { websitePrompt, videoPrompt, videoTekstUdenAI } from "./prompts.js";
import { spørgClaude, hentSideTekst, hentYouTubeInfo, medDetalje } from "./data.js";
import { gemNavn } from "./lager.js";
import { LinkFelter, VoksendeTekst, FORMAALFARVE } from "./Opslag.jsx";
import MaerkeFelt from "./MaerkeFelt.jsx";
import BilledeFelt from "./BilledeFelt.jsx";
import { hentAutoBillede, skalér, billedeFraIndsæt } from "./billeder.js";

function Status({ tekst }) {
  return (
    <div className="vd-status" role="status" aria-live="polite">
      <div className="vd-spinner" aria-hidden="true" />
      <span>{tekst}</span>
    </div>
  );
}

/* Et nummereret trin i formularen */
function Trin({ nr, titel, children }) {
  return (
    <section className="vd-trin" aria-label={`Trin ${nr}: ${titel}`}>
      <div className="vd-trinnr" aria-hidden="true">
        {nr}
      </div>
      <div className="vd-trinindhold">
        <h3 className="vd-trintitel">{titel}</h3>
        {children}
      </div>
    </section>
  );
}

const MAKS_VENT_PÅ_BILLEDE = 8000; // Gem venter højst så længe på det automatiske billede

const IKKE_LÆST =
  "AI'en kunne ikke læse sitet – skriv et par sætninger om det, så bygger den beskrivelsen på dem.";

export default function Formular({ navn: startNavn, opslag = [], onGem, onAnnuller }) {
  const [art, setArt] = useState("Website");
  const [navn, setNavn] = useState(startNavn || "");
  const [dato, setDato] = useState(idag());
  const [links, setLinks] = useState([{ url: "", navn: "" }]);
  const [om, setOm] = useState("");
  const [visOm, setVisOm] = useState(false);
  const [viser, setViser] = useState("");
  const [brug, setBrug] = useState("");
  const [titel, setTitel] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [formaal, setFormaal] = useState(FORMAAL[0]);
  const [vaerktoejer, setVaerktoejer] = useState([]);
  const [fag, setFag] = useState([]);
  const [saadan, setSaadan] = useState("");
  const [forslag, setForslag] = useState(false); // felterne til titel og beskrivelse er fremme
  const [fejl, setFejl] = useState("");
  const [arbejder, setArbejder] = useState("");
  const [gemmer, setGemmer] = useState(false);

  const [billede, sætBilledeTilstand] = useState(null); // data-URL
  const [henterBillede, setHenterBillede] = useState(false);
  const [venterBillede, setVenterBillede] = useState(false); // Gem venter på det automatiske billede
  const billedeNu = useRef(null); // samme som billede, men kan læses efter en await i gem()
  const billedeValgt = useRef(false); // brugeren har selv lagt et billede ind eller fjernet det
  const hentNr = useRef(0); // et svar for et ældre link ignoreres
  const startNu = useRef(null); // starter den ventende hentning straks (under debounce)
  const autoHentning = useRef(null); // { nr, løfte } for den hentning, der kører
  const setBillede = (b) => {
    billedeNu.current = b;
    sætBilledeTilstand(b);
  };

  const forslagVaerktoejer = [...new Set([...STARTVAERKTOEJER, ...alleMærker(opslag, "vaerktoejer")])];
  const forslagFag = alleMærker(opslag, "fag");
  const video = art === "Video";

  const valgtSelv = useRef(false); // brugeren har selv valgt art med knapperne

  /* Henter billedet i baggrunden, når det første link er gyldigt og har ligget stille et øjeblik */
  const førsteUrl = links[0] ? links[0].url : "";
  useEffect(() => {
    if (billedeValgt.current) return;
    const url = normaliserUrl(førsteUrl);
    if (!erWebadresse(url) || !new URL(url).hostname.includes(".")) return;
    const nr = ++hentNr.current;
    let t;
    const start = () => {
      clearTimeout(t);
      if (startNu.current === start) startNu.current = null;
      if (hentNr.current !== nr) return;
      setHenterBillede(true);
      const løfte = hentAutoBillede(url, art)
        .catch(() => null)
        .then((b) => {
          if (hentNr.current !== nr) return; // et nyere link eller et eget billede vinder
          setBillede(b);
          setHenterBillede(false);
        });
      autoHentning.current = { nr, løfte };
    };
    t = setTimeout(start, 600);
    startNu.current = start;
    return () => {
      clearTimeout(t);
      if (startNu.current === start) startNu.current = null;
      hentNr.current++;
      setHenterBillede(false);
    };
  }, [førsteUrl, art]);

  function eksterntBillede(dataUrl) {
    billedeValgt.current = true; // et eget billede stopper den automatiske hentning
    hentNr.current++;
    startNu.current = null;
    setHenterBillede(false);
    setBillede(dataUrl);
  }

  /* Ventes der stadig på det automatiske billede (debounce eller hentning), startes
     det nu, og Gem venter højst MAKS_VENT_PÅ_BILLEDE. Giver det billede, der skal
     gemmes; et billede må aldrig forhindre, at opslaget bliver gemt. */
  async function billedeTilGem() {
    if (startNu.current) startNu.current();
    const kører = autoHentning.current;
    if (!kører || kører.nr !== hentNr.current) return billedeNu.current;
    setVenterBillede(true);
    let ur;
    try {
      const nåede = await Promise.race([
        kører.løfte.then(() => true, () => false),
        new Promise((ok) => (ur = setTimeout(() => ok(false), MAKS_VENT_PÅ_BILLEDE))),
      ]);
      if (billedeValgt.current) return billedeNu.current; // et eget billede vinder altid
      return nåede ? billedeNu.current : null;
    } finally {
      clearTimeout(ur);
      setVenterBillede(false);
    }
  }

  /* Ctrl+V med et billede på udklipsholderen */
  useEffect(() => {
    async function indsæt(e) {
      const blob = billedeFraIndsæt(e); // tekst fra fx Excel ind i et tekstfelt får lov at gå igennem
      if (!blob) return;
      e.preventDefault();
      try {
        eksterntBillede(await skalér(blob));
      } catch {
        setFejl("Billedet på udklipsholderen kunne ikke læses.");
      }
    }
    document.addEventListener("paste", indsæt);
    return () => document.removeEventListener("paste", indsæt);
  }, []);

  /* Alt, AI'en har skrevet, eller som hører til den anden art, ryddes: en video må
     kun beskrives ud fra det, afsenderen selv har skrevet. */
  function skiftArt(ny) {
    if (ny === art) return;
    setArt(ny);
    setForslag(false);
    setVisOm(false);
    setFejl("");
    setTitel("");
    setBeskrivelse("");
    setOm("");
    setVaerktoejer([]);
    setFag([]);
  }

  function vælgArt(ny) {
    valgtSelv.current = true;
    skiftArt(ny);
  }

  /* Skifter til video, når det første link ændres fra et almindeligt link til en videotjeneste,
     men aldrig efter at brugeren selv har valgt art */
  function rettLinks(nye) {
    const før = links[0] ? links[0].url : "";
    if (!valgtSelv.current && nye[0] && !erVideoLink(før) && erVideoLink(nye[0].url)) skiftArt("Video");
    setLinks(nye);
  }

  function fyld(svar) {
    if (typeof svar.titel === "string") setTitel(svar.titel.trim());
    if (typeof svar.beskrivelse === "string") setBeskrivelse(svar.beskrivelse.trim());
    if (!video) {
      const kendt = FORMAAL.find((f) => f === svar.formaal);
      setFormaal(kendt || FORMAAL[0]);
      if (Array.isArray(svar.vaerktoejer)) setVaerktoejer(rensMærker(svar.vaerktoejer.filter((x) => typeof x === "string"), forslagVaerktoejer));
      if (Array.isArray(svar.fag)) setFag(rensMærker(svar.fag.filter((x) => typeof x === "string"), forslagFag));
    }
  }

  async function kørAI(prompt) {
    try {
      const svar = udtrækJson(await spørgClaude(prompt));
      if (!svar) throw new Error("Uventet svar");
      fyld(svar);
    } catch (e) {
      if (video) setBeskrivelse(videoTekstUdenAI({ viser: viser.trim(), brug: brug.trim() }));
      setFejl(
        medDetalje(
          "AI'en kunne ikke lave et forslag. Skriv titel og beskrivelse selv herunder.",
          e
        )
      );
    }
    setForslag(true);
  }

  async function læsWebsite() {
    setFejl("");
    const renset = rensLinks(links);
    if (renset.fejl) return setFejl(renset.fejl);
    setLinks(renset.links);
    if (!navn.trim()) return setFejl("Skriv dit navn.");
    setArbejder("Henter websitet og skriver et forslag …");
    try {
      const hentede = await Promise.all(
        renset.links.slice(0, 3).map(async (l) => ({ l, side: await hentSideTekst(l.url) }))
      );
      const sider = hentede
        .filter((h) => h.side)
        .map((h) => ({ url: h.l.url, titel: h.side.titel, tekst: h.side.tekst }));
      const omTekst = om.trim();
      if (!sider.length && !omTekst) {
        setVisOm(true);
        setFejl(IKKE_LÆST);
        return;
      }
      await kørAI(
        websitePrompt({
          links: renset.links,
          sider,
          om: omTekst,
          vaerktoejer: forslagVaerktoejer,
          fag: forslagFag,
        })
      );
    } finally {
      setArbejder("");
    }
  }

  function tjekVideo() {
    const renset = rensLinks(links);
    if (renset.fejl) return { fejl: renset.fejl };
    if (!navn.trim()) return { fejl: "Skriv dit navn." };
    if (!viser.trim()) return { fejl: "Skriv, hvad videoen viser." };
    if (!brug.trim()) return { fejl: "Skriv, hvad man kan bruge det til." };
    setLinks(renset.links);
    return { links: renset.links };
  }

  async function sætOp() {
    setFejl("");
    const t = tjekVideo();
    if (t.fejl) return setFejl(t.fejl);
    setArbejder("Skriver et forslag …");
    try {
      const yt = ER_YOUTUBE.test(t.links[0].url) ? await hentYouTubeInfo(t.links[0].url) : null;
      await kørAI(videoPrompt({ viser: viser.trim(), brug: brug.trim(), vaerktoejer, ytTitel: yt ? yt.titel : "" }));
    } finally {
      setArbejder("");
    }
  }

  function skrivSelv() {
    setFejl("");
    const t = tjekVideo();
    if (t.fejl) return setFejl(t.fejl);
    setBeskrivelse(videoTekstUdenAI({ viser, brug }));
    setForslag(true);
  }

  async function gem() {
    setFejl("");
    const renset = rensLinks(links);
    if (renset.fejl) return setFejl(renset.fejl);
    if (!navn.trim()) return setFejl("Skriv dit navn.");
    if (video && !viser.trim()) return setFejl("Skriv, hvad videoen viser.");
    if (video && !brug.trim()) return setFejl("Skriv, hvad man kan bruge det til.");
    if (!titel.trim()) return setFejl("Skriv en titel.");
    if (!beskrivelse.trim()) return setFejl("Skriv en beskrivelse.");
    const kilde = video
      ? { viser: viser.trim(), brug: brug.trim() }
      : visOm && om.trim()
      ? { om: om.trim() }
      : {};
    setGemmer(true);
    let ok = false;
    try {
      const gemBillede = await billedeTilGem();
      ok = await onGem(
        nytOpslag({
          art,
          titel: titel.trim(),
          beskrivelse: beskrivelse.trim(),
          formaal,
          vaerktoejer,
          fag,
          saadan: saadan.trim(),
          navn: navn.trim(),
          dato,
          links: renset.links,
          kilde,
        }),
        gemBillede
      );
    } finally {
      setGemmer(false);
    }
    if (ok === false) return setFejl("Opslaget kunne ikke gemmes. Prøv igen om lidt.");
    gemNavn(navn.trim());
  }

  const værktøjsfelter = (
    <>
      <MaerkeFelt etiket="Værktøjer, du brugte" vaerdi={vaerktoejer} forslag={forslagVaerktoejer} onChange={setVaerktoejer} />
      <div className="vd-mark">
        <span>Formål</span>
        <div className="vd-faner" role="group" aria-label="Formål">
          {FORMAAL.map((f) => (
            <button
              key={f}
              type="button"
              className="vd-fane"
              aria-pressed={formaal === f}
              style={formaal === f ? { borderColor: FORMAALFARVE[f] } : undefined}
              onClick={() => setFormaal(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <MaerkeFelt etiket="Fag eller emner" vaerdi={fag} forslag={forslagFag} onChange={setFag} />
    </>
  );

  return (
    <section className="vd-form">
      <h2>Del noget</h2>
      <p className="intro">Del en video eller et website, du har lavet med AI.</p>

      {fejl && (
        <div className="vd-fejl" role="alert">
          {fejl}
        </div>
      )}

      <Trin nr={1} titel="Hvem deler, og hvad?">
        <div className="vd-todelt">
          <label className="vd-mark">
            <span>Dit navn</span>
            <input className="vd-input" value={navn} onChange={(e) => setNavn(e.target.value)} autoComplete="name" />
          </label>
          <label className="vd-mark">
            <span>Dato</span>
            <input type="date" className="vd-input" value={dato} onChange={(e) => setDato(e.target.value)} />
          </label>
        </div>
        <div className="vd-faner" role="group" aria-label="Hvad deler du?">
          {[["Video", "Del en video"], ["Website", "Del et website"]].map(([v, tekst]) => (
            <button key={v} type="button" className="vd-fane" aria-pressed={art === v} onClick={() => vælgArt(v)}>
              {tekst}
            </button>
          ))}
        </div>
      </Trin>

      <Trin nr={2} titel={video ? "Link til videoen" : "Link til websitet"}>
        <LinkFelter
          links={links}
          onChange={rettLinks}
          overskrift={video ? "Link til videoen — fx i Panopto, Teams eller YouTube" : "Link til websitet"}
        />
        <BilledeFelt
          billede={billede}
          henter={henterBillede}
          onNy={eksterntBillede}
          onFjern={() => eksterntBillede(null)}
          hjælp={
            video
              ? "Hentes automatisk fra YouTube og lignende. Panopto og Teams har ikke billeder, der kan hentes, så brug dit eget (upload eller Ctrl+V)."
              : "Hentes automatisk fra websitet. Du kan også bruge dit eget billede (upload eller Ctrl+V)."
          }
        />
      </Trin>

      {video ? (
        <Trin nr={3} titel="Fortæl om videoen">
          <label className="vd-mark">
            <span>Hvad viser videoen?</span>
            <VoksendeTekst value={viser} onChange={(e) => setViser(e.target.value)} />
          </label>
          <label className="vd-mark">
            <span>Hvad kan man bruge det til?</span>
            <VoksendeTekst value={brug} onChange={(e) => setBrug(e.target.value)} />
          </label>
          {værktøjsfelter}
          {!forslag && !arbejder && (
            <div className="vd-handling" style={{ marginTop: 0 }}>
              <button className="vd-knap" type="button" onClick={sætOp}>
                Sæt det op
              </button>
              <button className="vd-annuller" type="button" onClick={skrivSelv}>
                Skriv selv
              </button>
              <button className="vd-annuller" type="button" onClick={onAnnuller}>
                Annuller
              </button>
            </div>
          )}
        </Trin>
      ) : (
        <Trin nr={3} titel="Lad AI'en læse websitet">
          {visOm && (
            <label className="vd-mark">
              <span>Hvad gør sitet? (et par sætninger)</span>
              <VoksendeTekst value={om} onChange={(e) => setOm(e.target.value)} />
            </label>
          )}
          {!forslag && !arbejder && (
            <div className="vd-handling" style={{ marginTop: 0 }}>
              <button className="vd-knap" type="button" onClick={læsWebsite}>
                Lad AI'en læse websitet
              </button>
              <button className="vd-annuller" type="button" onClick={onAnnuller}>
                Annuller
              </button>
            </div>
          )}
        </Trin>
      )}

      {arbejder && <Status tekst={arbejder} />}

      {forslag && (
        <Trin nr={4} titel="Ret forslaget, og gem">
          <label className="vd-mark">
            <span>Titel</span>
            <input className="vd-input" value={titel} onChange={(e) => setTitel(e.target.value)} />
          </label>
          <label className="vd-mark">
            <span>Beskrivelse</span>
            <VoksendeTekst value={beskrivelse} onChange={(e) => setBeskrivelse(e.target.value)} />
          </label>
          {!video && værktøjsfelter}
          <label className="vd-mark">
            <span>Sådan lavede jeg det (valgfrit)</span>
            <VoksendeTekst value={saadan} onChange={(e) => setSaadan(e.target.value)} />
          </label>
          <div className="vd-handling" style={{ marginTop: 0 }}>
            <button className="vd-knap" type="button" onClick={gem} disabled={gemmer}>
              {venterBillede ? "Venter på billedet …" : gemmer ? "Gemmer …" : "Gem"}
            </button>
            <button className="vd-annuller" type="button" onClick={onAnnuller} disabled={gemmer}>
              Annuller
            </button>
          </div>
        </Trin>
      )}
    </section>
  );
}
