import React, { useState, useEffect, useCallback } from "react";
import { gemKode, hentKode, hentNavn, gemNavn, glemAlt } from "./lager.js";
import { hentOpslag, gemOpslag } from "./data.js";
import { STIL } from "./stil.js";
import Landing from "./Landing.jsx";

export default function App() {
  const [navn, setNavn] = useState(hentNavn);
  const [inde, setInde] = useState(() => !!hentKode());
  const [opslag, setOpslag] = useState(null);
  const [fejl, setFejl] = useState("");

  // Gemt kode, der ikke længere gælder (401), sender tilbage til landingssiden
  const indlæs = useCallback(async () => {
    try {
      setOpslag(await hentOpslag());
      setFejl("");
    } catch (e) {
      if (e.status === 401) setInde(false);
      else setFejl("Kataloget kunne ikke hentes. Prøv at genindlæse siden.");
    }
  }, []);

  useEffect(() => {
    if (inde) indlæs();
  }, [inde, indlæs]);

  // Koden tjekkes ved at hente opslagene med den nye kode
  async function gåInd(nytNavn, kode) {
    const gammelKode = hentKode();
    gemKode(kode);
    try {
      const hentet = await hentOpslag();
      gemNavn(nytNavn);
      setNavn(nytNavn);
      setOpslag(hentet);
      setFejl("");
      setInde(true);
      return "ok";
    } catch (e) {
      if (gammelKode) gemKode(gammelKode);
      else glemAlt();
      return e.status === 401 ? "forkert" : "fejl";
    }
  }

  function logUd() {
    glemAlt();
    setNavn("");
    setOpslag(null);
    setInde(false);
  }

  // Til Katalog (opgave 5): gem et opslag og læg det ind i listen
  async function gem(post) {
    await gemOpslag(post);
    setOpslag((gamle) => [post, ...(gamle || []).filter((p) => p.id !== post.id)]);
  }
  void gem;

  return (
    <div className="vd">
      <style>{STIL}</style>
      {!inde ? (
        <Landing navn={navn} fejl="" onGåInd={gåInd} />
      ) : (
        <>
          <header className="vd-top">
            <div className="vd-top-ind">
              <h1 className="vd-mærke">AI videndeling</h1>
              <button className="vd-del" onClick={logUd}>Log ud</button>
            </div>
          </header>
          <div className="vd-ind">
            {fejl && <div className="vd-fejl">{fejl}</div>}
            {opslag === null && !fejl && <p>Henter …</p>}
            <ul>
              {(opslag || []).filter((p) => !p.slettet).map((p) => (
                <li key={p.id}>{p.titel}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
