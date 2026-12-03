import React, { useState } from "react";

export default function Landing({ navn: startNavn, fejl: startFejl, onGåInd }) {
  const [navn, setNavn] = useState(startNavn || "");
  const [kode, setKode] = useState("");
  const [arbejder, setArbejder] = useState(false);
  const [fejl, setFejl] = useState(startFejl || "");

  const klar = navn.trim() && kode.trim();

  async function send(e) {
    e.preventDefault();
    if (!klar || arbejder) return;
    setArbejder(true);
    setFejl("");
    const svar = await onGåInd(navn.trim(), kode.trim());
    if (svar === "forkert") setFejl("Koden er forkert.");
    else if (svar && svar.fejl) setFejl(svar.fejl);
    else if (svar === "fejl") setFejl("Siden kunne ikke kontakte serveren. Prøv igen om lidt.");
    setArbejder(false);
  }

  return (
    <main className="vd-landing">
      <img className="vd-landing-logo" src="/dania-logo.svg" alt="Erhvervsakademi Dania" />
      <h1>AI videndeling</h1>
      <p className="intro">
        Her deler vi videoer og websites, vi selv har lavet med AI – til undervisningen og til
        forberedelsen. Lad dig inspirere, og del det, du selv har prøvet.
      </p>
      <form className="vd-landing-form" onSubmit={send}>
        {fejl && (
          <div className="vd-fejl" role="alert">
            {fejl}
          </div>
        )}
        <label className="vd-mark">
          <span>Dit navn</span>
          <input className="vd-input" value={navn} onChange={(e) => setNavn(e.target.value)} autoComplete="name" />
        </label>
        <label className="vd-mark">
          <span>Kode</span>
          <input
            className="vd-input"
            type="password"
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        <button className="vd-knap" type="submit" disabled={!klar || arbejder}>
          {arbejder ? "Tjekker …" : "Gå ind"}
        </button>
      </form>
      <ol className="vd-landing-trin">
        <li><b>1</b> Del et link</li>
        <li><b>2</b> AI'en beskriver det</li>
        <li><b>3</b> Kollegerne finder det ved at søge</li>
      </ol>
    </main>
  );
}
