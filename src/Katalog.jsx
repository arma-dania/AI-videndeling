import React, { useState, useEffect, useMemo } from "react";
import { FORMAAL, STARTVAERKTOEJER, alleMærker, filtrerOpslag, forfiltrer, søgetekst, udtrækJson, visDato } from "./model.js";
import { søgePrompt } from "./prompts.js";
import { spørgClaude, medDetalje } from "./data.js";
import Opslag from "./Opslag.jsx";

const EKSEMPELSOEG = [
  "noget til at lave quizzer med AI",
  "hvordan forbereder andre sig med NotebookLM",
  "en interaktiv øveside til de studerende",
];

function Status({ tekst }) {
  return (
    <div className="vd-status" role="status" aria-live="polite">
      <div className="vd-spinner" aria-hidden="true" />
      <span>{tekst}</span>
    </div>
  );
}

const SORTERINGER = [
  ["dato", "Dato", "Nyeste først", "Ældste først"],
  ["navn", "Navn", "A til Å", "Å til A"],
];

export default function Katalog({ opslag, onRet, onSlet, onGendan, onNy, nyId = "" }) {
  const [søgning, setSøgning] = useState("");
  const [søger, setSøger] = useState(false);
  const [resultat, setResultat] = useState(null); // [{ id, begrundelse }]
  const [søgefejl, setSøgefejl] = useState("");
  const [formaal, setFormaal] = useState("");
  const [maerke, setMaerke] = useState("");
  const [art, setArt] = useState("");
  const [sortering, setSortering] = useState("dato");
  const [omvendt, setOmvendt] = useState(false);
  const [papirkurv, setPapirkurv] = useState(false);
  const [besked, setBesked] = useState(null); // { tekst, fortryd?: id }

  /* Beskeden nederst forsvinder af sig selv */
  useEffect(() => {
    if (!besked) return;
    const t = setTimeout(() => setBesked(null), 8000);
    return () => clearTimeout(t);
  }, [besked]);

  const aktive = useMemo(() => opslag.filter((p) => !p.slettet), [opslag]);
  const slettede = useMemo(
    () => opslag.filter((p) => p.slettet).sort((a, b) => b.slettet.localeCompare(a.slettet)),
    [opslag]
  );
  const forslagVaerktoejer = useMemo(
    () => [...new Set([...STARTVAERKTOEJER, ...alleMærker(opslag, "vaerktoejer")])],
    [opslag]
  );
  const forslagFag = useMemo(() => alleMærker(opslag, "fag"), [opslag]);

  async function søg(tekst = søgning) {
    const q = tekst.trim();
    setSøgefejl("");
    if (!q) return setResultat(null);
    if (aktive.length === 0) return setSøgefejl("Der er ingen opslag at søge i endnu.");
    setSøger(true);
    const katalog = forfiltrer(q, aktive).map((p) => ({
      id: p.id,
      art: p.art,
      titel: p.titel,
      beskrivelse: (p.beskrivelse || "").slice(0, 800),
      formaal: p.formaal,
      vaerktoejer: p.vaerktoejer,
      fag: p.fag,
      saadan: (p.saadan || "").slice(0, 400),
      kilde: Object.fromEntries(
        ["viser", "brug", "om"]
          .filter((k) => p.kilde && typeof p.kilde[k] === "string" && p.kilde[k].trim())
          .map((k) => [k, p.kilde[k].slice(0, 300)])
      ),
      navn: p.navn,
      dato: p.dato,
    }));
    try {
      const svar = await spørgClaude(søgePrompt(q, katalog));
      const j = udtrækJson(svar);
      if (!Array.isArray(j)) throw new Error("format");
      const kendte = new Set(aktive.map((p) => p.id));
      setResultat(j.filter((r) => r && kendte.has(r.id)).map((r) => ({ id: r.id, begrundelse: r.begrundelse })));
    } catch (e) {
      const ord = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      setResultat(aktive.filter((p) => ord.some((w) => søgetekst(p).includes(w))).map((p) => ({ id: p.id })));
      setSøgefejl(medDetalje("AI-søgningen svarede ikke. Nedenfor er en almindelig tekstsøgning i stedet.", e));
    }
    setSøger(false);
  }

  const tilbageTilAlle = () => {
    setResultat(null);
    setSøgning("");
    setSøgefejl("");
  };

  /* Rækkefølge og filtrering */
  const filtreret = filtrerOpslag(aktive, { formaal, maerke, art });
  let viste;
  const begrundelser = new Map();
  if (resultat) {
    const efterId = new Map(filtreret.map((p) => [p.id, p]));
    viste = [];
    for (const r of resultat) {
      if (efterId.has(r.id)) {
        viste.push(efterId.get(r.id));
        if (r.begrundelse) begrundelser.set(r.id, r.begrundelse);
      }
    }
  } else {
    viste = [...filtreret].sort((a, b) => {
      const dA = a.dato || "";
      const dB = b.dato || "";
      const nA = a.navn || "";
      const nB = b.navn || "";
      const tie = (a.titel || "").localeCompare(b.titel || "", "da");
      const r =
        sortering === "navn"
          ? nA.localeCompare(nB, "da") || dB.localeCompare(dA) || tie
          : dB.localeCompare(dA) || nA.localeCompare(nB, "da") || tie;
      return omvendt ? -r : r;
    });
  }

  /* Gem, ret, slet og gendan returnerer true, hvis det lykkedes */
  async function slet(id) {
    const post = opslag.find((p) => p.id === id);
    const ok = await onSlet(id);
    if (ok) setBesked({ tekst: `"${post ? post.titel : "Opslaget"}" er slettet.`, fortryd: id });
    return ok;
  }
  async function gendan(id) {
    const post = opslag.find((p) => p.id === id);
    if (await onGendan(id)) setBesked({ tekst: `"${post ? post.titel : "Opslaget"}" er gendannet.` });
  }

  const sidefod = (
    <div className="vd-fod" style={{ padding: "30px 0 0" }}>
      Opslag gemmes i fælles lagring — alle, der åbner siden, ser de samme opslag.
      {slettede.length > 0 && !papirkurv && (
        <>
          {" "}
          <button onClick={() => setPapirkurv(true)}>Slettede opslag ({slettede.length})</button>
        </>
      )}
    </div>
  );

  const beskedbjælke = besked && (
    <div className="vd-besked" role="status">
      <span>{besked.tekst}</span>
      {besked.fortryd && <button onClick={() => gendan(besked.fortryd)}>Fortryd</button>}
    </div>
  );

  if (papirkurv) {
    return (
      <>
        <section className="vd-form vd-papirkurv" style={{ maxWidth: "none" }}>
          <h2 className="vd-display">Slettede opslag</h2>
          <p className="intro">Slettede opslag gemmes, så de kan hentes tilbage. Gendan dem, der blev slettet ved en fejl.</p>
          {slettede.length === 0 ? (
            <p>Der er ingen slettede opslag.</p>
          ) : (
            <ul className="vd-liste" style={{ marginTop: 0 }}>
              {slettede.map((p) => (
                <li key={p.id} className="vd-post">
                  <div className="vd-hoved">
                    <span className="d">Slettet {visDato(p.slettet)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="n">{p.navn}</span>
                  </div>
                  <h3 className="vd-titel">{p.titel}</h3>
                  <div className="vd-meta">
                    <button className="vd-slet" onClick={() => gendan(p.id)}>
                      Gendan
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="vd-handling">
            <button className="vd-annuller" onClick={() => setPapirkurv(false)}>
              Tilbage til kataloget
            </button>
          </div>
        </section>
        {beskedbjælke}
      </>
    );
  }

  const tomt = aktive.length === 0;

  return (
    <>
      <section className="vd-hero">
        <div className="vd-hero-top">
          <h2>Hvad leder du efter?</h2>
          {!tomt && (
            <button className="vd-knap" onClick={onNy}>
              + Del
            </button>
          )}
        </div>
        <div className="vd-soegerække">
          <label htmlFor="vd-soeg" className="vd-skjult">
            Søg i kataloget
          </label>
          <input
            id="vd-soeg"
            type="search"
            className="vd-soegefelt"
            placeholder="Skriv det som en sætning — fx det du mangler til næste undervisningsgang"
            value={søgning}
            onChange={(e) => setSøgning(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !søger && søg()}
          />
          <button className="vd-knap" onClick={() => søg()} disabled={søger}>
            Søg
          </button>
          {resultat && (
            <button className="vd-annuller" onClick={tilbageTilAlle}>
              Vis alle igen
            </button>
          )}
        </div>
        {søger && (
          <div style={{ marginTop: 14 }}>
            <Status tekst="Læser katalogets opslag igennem…" />
          </div>
        )}
        {søgefejl && !søger && (
          <div className="vd-fejl" role="alert" style={{ marginTop: 14 }}>
            {søgefejl}
          </div>
        )}
        {!søger && !resultat && (
          <div className="vd-eksempler">
            <b>Prøv</b>
            {EKSEMPELSOEG.map((e) => (
              <button
                key={e}
                className="vd-eks"
                onClick={() => {
                  setSøgning(e);
                  søg(e);
                }}
              >
                {e}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="vd-faner" role="group" aria-label="Formål" style={{ marginTop: 20, marginBottom: 6 }}>
        {[["", "Alle"], ...FORMAAL.map((f) => [f, f])].map(([værdi, tekst]) => (
          <button key={tekst} className="vd-fane" aria-pressed={formaal === værdi} onClick={() => setFormaal(værdi)}>
            {tekst}
          </button>
        ))}
      </div>

      <div className="vd-vaerktoej">
        {!resultat && (
          <div className="vd-gruppe">
            <span className="vd-etiket">Sortér</span>
            {SORTERINGER.map(([v, l, ned, op]) => (
              <button
                key={v}
                className="vd-tab"
                aria-pressed={sortering === v}
                title={sortering === v ? (omvendt ? op : ned) : ned}
                onClick={() => {
                  if (sortering === v) setOmvendt(!omvendt);
                  else {
                    setSortering(v);
                    setOmvendt(false);
                  }
                }}
              >
                {l}
                {sortering === v && (
                  <span className="vd-retning" aria-hidden="true">
                    {omvendt ? "↑" : "↓"}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="vd-gruppe" role="group" aria-label="Type">
          <span className="vd-etiket">Type</span>
          {[["", "Alle typer"], ["Video", "Videoer"], ["Website", "Websites"]].map(([v, t]) => (
            <button
              key={t}
              className="vd-tab"
              aria-pressed={art === v}
              onClick={() => setArt(v)}
            >
              {t}
            </button>
          ))}
        </div>
        {maerke && (
          <div className="vd-gruppe">
            <span className="vd-etiket">Mærkefilter</span>
            <button className="vd-filter" aria-pressed="true" onClick={() => setMaerke("")} title="Fjern mærkefilteret">
              {maerke} <span aria-label="Fjern mærkefilteret">✕</span>
            </button>
          </div>
        )}
        <span className="vd-taeller">
          {viste.length} af {aktive.length} opslag
        </span>
      </div>

      {tomt ? (
        <div className="vd-tom">
          <h3>Her er ingen opslag endnu. Del det første eksempel på noget, du har lavet med AI.</h3>
          <p>
            <button className="vd-knap" onClick={onNy}>
              + Del
            </button>
          </p>
        </div>
      ) : viste.length === 0 ? (
        <div className="vd-tom">
          <h3>{resultat ? "Ingen af opslagene dækker det, du søger." : "Ingen opslag med det valgte filter."}</h3>
          <p>Prøv at skrive behovet med andre ord, eller vælg Alle.</p>
        </div>
      ) : (
        <ul className="vd-liste">
          {viste.map((p) => (
            <Opslag
              key={p.id}
              post={p}
              begrundelse={begrundelser.get(p.id)}
              ny={p.id === nyId}
              onSlet={slet}
              onRet={onRet}
              onMaerke={setMaerke}
              onArt={setArt}
              forslagVaerktoejer={forslagVaerktoejer}
              forslagFag={forslagFag}
            />
          ))}
        </ul>
      )}
      {sidefod}
      {beskedbjælke}
    </>
  );
}
