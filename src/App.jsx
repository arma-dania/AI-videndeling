import React, { useState, useEffect, useCallback } from "react";
import { gemKode, hentKode, hentNavn, gemNavn, glemAlt } from "./lager.js";
import { hentOpslag, gemOpslag } from "./data.js";
import { idag } from "./model.js";
import { STIL } from "./stil.js";
import Katalog from "./Katalog.jsx";
import Landing from "./Landing.jsx";
import Formular from "./Formular.jsx";

export default function App() {
  const [navn, setNavn] = useState(hentNavn);
  const [inde, setInde] = useState(() => !!hentKode());
  const [opslag, setOpslag] = useState(null);
  const [fejl, setFejl] = useState("");
  const [landingFejl, setLandingFejl] = useState("");
  const [visning, setVisning] = useState("katalog"); // "katalog" | "ny"
  const [nyId, setNyId] = useState("");

  function sendTilbage() {
    setLandingFejl("Koden er blevet ændret. Skriv den nye kode.");
    setVisning("katalog");
    setInde(false);
  }

  // Gemt kode, der ikke længere gælder (401), sender tilbage til landingssiden
  const indlæs = useCallback(async () => {
    try {
      setOpslag(await hentOpslag());
      setFejl("");
    } catch (e) {
      if (e.status === 401) sendTilbage();
      else setFejl("Kataloget kunne ikke hentes. Prøv at genindlæse siden.");
    }
  }, []);

  useEffect(() => {
    if (inde && opslag === null) indlæs();
  }, [inde, opslag, indlæs]);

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
      setLandingFejl("");
      setInde(true);
      return "ok";
    } catch (e) {
      if (gammelKode) gemKode(gammelKode);
      else glemAlt();
      if (e.status === 401) return "forkert";
      return e.serverFejl ? { fejl: e.serverFejl } : "fejl";
    }
  }

  function logUd() {
    glemAlt();
    setNavn("");
    setOpslag(null);
    setLandingFejl("");
    setVisning("katalog");
    setInde(false);
  }

  /* Kører en ændring af kataloget. Returnerer true, hvis den lykkedes.
     401 betyder, at koden er blevet ændret; så går vi tilbage til landingssiden. */
  async function ændr(handling) {
    try {
      await handling();
      setFejl("");
      return true;
    } catch (e) {
      if (e && e.status === 401) sendTilbage();
      else setFejl("Ændringen kunne ikke gemmes. Prøv igen om lidt.");
      return false;
    }
  }

  const lægIListen = (post) =>
    setOpslag((gamle) => {
      const liste = gamle || [];
      return liste.some((p) => p.id === post.id)
        ? liste.map((p) => (p.id === post.id ? post : p))
        : [post, ...liste];
    });

  async function ret(post) {
    const ren = { ...post };
    delete ren.begrundelse;
    const ok = await ændr(() => gemOpslag(ren));
    if (ok) lægIListen(ren);
    return ok;
  }

  async function gem(post) {
    const ok = await ændr(() => gemOpslag(post));
    if (ok) {
      lægIListen(post);
      setNavn(post.navn);
      setNyId(post.id);
      setVisning("katalog");
    }
    return ok;
  }

  async function slet(id) {
    const post = (opslag || []).find((p) => p.id === id);
    if (!post) return false;
    const slettet = { ...post, slettet: idag() };
    const ok = await ændr(() => gemOpslag(slettet));
    if (ok) lægIListen(slettet);
    return ok;
  }

  async function gendan(id) {
    const post = (opslag || []).find((p) => p.id === id);
    if (!post) return false;
    const gendannet = { ...post };
    delete gendannet.slettet;
    const ok = await ændr(() => gemOpslag(gendannet));
    if (ok) lægIListen(gendannet);
    return ok;
  }

  return (
    <div className="vd">
      <style>{STIL}</style>
      {!inde ? (
        <Landing navn={navn} fejl={landingFejl} onGåInd={gåInd} />
      ) : (
        <>
          <header className="vd-top">
            <div className="vd-top-ind">
              <div className="vd-top-venstre">
                <span className="vd-top-logo"><img src="/dania-logo.svg" alt="Erhvervsakademi Dania" /></span>
                <h1 className="vd-mærke">AI videndeling</h1>
              </div>
              <button className="vd-del" onClick={logUd}>Log ud</button>
            </div>
          </header>
          <div className="vd-ind">
            {fejl && <div className="vd-fejl vd-fejl-top" role="alert">{fejl}</div>}
            {opslag === null && !fejl && <p>Henter …</p>}
            {visning === "ny" ? (
              <Formular
                navn={navn}
                opslag={opslag || []}
                onGem={gem}
                onAnnuller={() => setVisning("katalog")}
              />
            ) : (
              opslag !== null && (
                <Katalog
                  opslag={opslag}
                  navn={navn}
                  onRet={ret}
                  onSlet={slet}
                  onGendan={gendan}
                  onNy={() => setVisning("ny")}
                  nyId={nyId}
                />
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}
