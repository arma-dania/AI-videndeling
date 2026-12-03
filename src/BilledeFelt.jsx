import React, { useState } from "react";
import { skalér } from "./billeder.js";

/* Billedet i formularen og under Redigér: forhåndsvisning og knapper.
   onNy(dataUrl) kaldes med et skaleret billede, når man vælger sit eget. */
export default function BilledeFelt({ billede, henter = false, onNy, onFjern, hjælp, egenTekst = "Brug mit eget billede" }) {
  const [fejl, setFejl] = useState("");

  async function vælg(e) {
    const fil = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!fil) return;
    setFejl("");
    try {
      onNy(await skalér(fil));
    } catch {
      setFejl("Billedet kunne ikke læses. Prøv et andet billede (JPEG eller PNG).");
    }
  }

  return (
    <div className="vd-mark">
      <span>Billede</span>
      {henter && (
        <div className="vd-status" role="status" aria-live="polite">
          <div className="vd-spinner" aria-hidden="true" />
          <span>Henter billede …</span>
        </div>
      )}
      {billede && <img className="vd-forhaand" src={billede} alt="Det valgte billede" />}
      {!billede && !henter && <p className="vd-hjaelp" style={{ marginTop: 0 }}>Intet billede endnu.</p>}
      <div className="vd-billedknapper">
        <label className="vd-tilfoej vd-flere vd-filknap">
          {egenTekst}
          <input type="file" accept="image/*" className="vd-skjult" onChange={vælg} />
        </label>
        {billede && (
          <button type="button" className="vd-tilfoej vd-flere" onClick={onFjern}>
            Fjern billede
          </button>
        )}
      </div>
      {hjælp && <span className="vd-hjaelp">{hjælp}</span>}
      {fejl && (
        <div className="vd-fejl" role="alert" style={{ marginTop: 8, marginBottom: 0 }}>
          {fejl}
        </div>
      )}
    </div>
  );
}
