import React, { useId, useState } from "react";
import { rensMærker } from "./model.js";

/* Mærker (værktøjer eller fag) som små chips. Man tilføjer med Enter eller
   komma, og forslagene filtreres af browserens <datalist>, mens man skriver. */
export default function MaerkeFelt({ vaerdi, forslag = [], onChange, etiket }) {
  const [tekst, setTekst] = useState("");
  const listeId = useId();

  const send = (ny) => onChange(rensMærker(ny, forslag));

  function tilfoej() {
    const t = tekst.trim();
    setTekst("");
    if (t) send([...vaerdi, t]);
  }

  function taster(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      tilfoej();
    } else if (e.key === "Backspace" && !tekst && vaerdi.length) {
      send(vaerdi.slice(0, -1));
    }
  }

  const valgte = new Set(vaerdi.map((m) => m.toLowerCase()));
  const ledige = forslag.filter((f) => !valgte.has(f.toLowerCase()));

  return (
    <div className="vd-mark">
      <span>{etiket}</span>
      {vaerdi.length > 0 && (
        <div className="vd-maerker" style={{ marginBottom: 8 }}>
          {vaerdi.map((m) => (
            <span key={m} className="vd-maerke">
              {m}
              <button
                type="button"
                aria-label={`Fjern ${m}`}
                onClick={() => send(vaerdi.filter((x) => x !== m))}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        className="vd-input"
        aria-label={etiket}
        list={listeId}
        value={tekst}
        placeholder="Skriv og tryk Enter"
        onChange={(e) => setTekst(e.target.value)}
        onKeyDown={taster}
        onBlur={tilfoej}
      />
      <datalist id={listeId}>
        {ledige.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </div>
  );
}
