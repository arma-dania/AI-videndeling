import React, { useState, useEffect, useRef } from "react";
import {
  FORMAAL,
  erWebadresse,
  linksFor,
  rensLinks,
  knapTekst,
  visDato,
  idag,
  udtrækJson,
} from "./model.js";
import { videoPrompt } from "./prompts.js";
import { spørgClaude, medDetalje } from "./data.js";
import MaerkeFelt from "./MaerkeFelt.jsx";
import BilledeFelt from "./BilledeFelt.jsx";
import { hentBillede } from "./billeder.js";

export const FORMAALFARVE = {
  "Til undervisningen": "#A8621B",
  "Til forberedelsen": "#5B4B8A",
};
const farveFor = (formaal) => FORMAALFARVE[formaal] || "#6E6369";

function Pil() {
  return (
    <svg width="17" height="11" viewBox="0 0 17 11" fill="none" aria-hidden="true">
      <path
        d="M1.5 1.75L8.5 8.75L15.5 1.75"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Tekstfelt, der vokser med teksten, så hele beskrivelsen kan ses */
export function VoksendeTekst({ value, onChange, className = "vd-input", ...resten }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 4}px`;
  }, [value]);
  return <textarea ref={ref} className={`${className} vd-voksende`} value={value} onChange={onChange} {...resten} />;
}

/* Knapperne på kortet — én pr. link */
function LinkKnapper({ links, art }) {
  const gyldige = links.filter((l) => erWebadresse(l.url));
  if (gyldige.length === 0) return null;
  return (
    <div className="vd-links">
      {gyldige.map((l, i) => (
        <a key={i} className="vd-aabn" href={l.url} target="_blank" rel="noopener noreferrer" title="Åbner i en ny fane">
          {knapTekst(l, art)}
        </a>
      ))}
    </div>
  );
}

/* Felter til ét eller flere links */
export function LinkFelter({ links, onChange, overskrift = "Links — fx til slides, optagelse eller artikel" }) {
  const ret = (i, felt, værdi) => onChange(links.map((l, j) => (j === i ? { ...l, [felt]: værdi } : l)));
  return (
    <div className="vd-mark">
      <span>{overskrift}</span>
      {links.map((l, i) => (
        <div key={i} className="vd-linkrække">
          <input
            className="vd-input vd-linkurl"
            placeholder="https://"
            aria-label={`Link ${i + 1}`}
            value={l.url}
            onChange={(e) => ret(i, "url", e.target.value)}
          />
          <input
            className="vd-input vd-linknavn"
            placeholder="Navn på knappen (valgfrit)"
            aria-label={`Navn på link ${i + 1}`}
            value={l.navn || ""}
            onChange={(e) => ret(i, "navn", e.target.value)}
          />
          {links.length > 1 && (
            <button
              type="button"
              className="vd-fjern"
              aria-label={`Fjern link ${i + 1}`}
              title="Fjern linket"
              onClick={() => onChange(links.filter((_, j) => j !== i))}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button type="button" className="vd-tilfoej vd-flere" onClick={() => onChange([...links, { url: "", navn: "" }])}>
        + Tilføj endnu et link
      </button>
    </div>
  );
}

/* Opslagets gemte billede: undefined mens det hentes (eller endnu ikke skal hentes),
   null hvis der intet er. Hentes først, når hent er sand. */
function useGemtBillede(post, hent) {
  const [billede, setBillede] = useState(post.billede ? undefined : null);
  useEffect(() => {
    if (!post.billede) return setBillede(null);
    if (!hent) return;
    let levende = true;
    hentBillede(post.id).then((b) => levende && setBillede(b));
    return () => {
      levende = false;
    };
  }, [post, hent]);
  return billede;
}

/* Bliver sand, første gang elementet er tæt på at blive vist (300 px før), og forbliver sand */
function useNærSkærmen(ref, aktiv) {
  const [nær, setNær] = useState(false);
  useEffect(() => {
    if (nær || !aktiv) return;
    if (typeof IntersectionObserver === "undefined") return setNær(true);
    const el = ref.current;
    if (!el) return;
    const iagttager = new IntersectionObserver(
      (poster) => {
        if (poster.some((p) => p.isIntersecting)) {
          iagttager.disconnect();
          setNær(true);
        }
      },
      { rootMargin: "300px" }
    );
    iagttager.observe(el);
    return () => iagttager.disconnect();
  }, [nær, aktiv, ref]);
  return nær;
}

/* Billedet øverst på kortet; uden billede en standardgrafik. Hele billedet er et link. */
function Kortbillede({ post, billede }) {
  const link = erWebadresse(post.url) ? post.url : undefined;
  const ikon = post.art === "Video" ? "▶" : "⧉";
  return (
    <a className="vd-billede" href={link} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
      {billede ? (
        <img src={billede} alt={post.titel} loading="lazy" />
      ) : billede === undefined ? null : (
        <span className="vd-standardbillede">
          <span className="vd-standardikon">{ikon}</span>
          <span className="vd-standardtekst">{post.art}</span>
        </span>
      )}
    </a>
  );
}

const startUdkast = (post) => ({
  titel: post.titel || "",
  beskrivelse: post.beskrivelse || "",
  formaal: post.formaal || FORMAAL[0],
  vaerktoejer: [...(post.vaerktoejer || [])],
  fag: [...(post.fag || [])],
  saadan: post.saadan || "",
  navn: post.navn || "",
  dato: post.dato || idag(),
  links: linksFor(post).map((l) => ({ ...l })),
  viser: (post.kilde && post.kilde.viser) || "",
  brug: (post.kilde && post.kilde.brug) || "",
});

export default function Opslag({
  post,
  begrundelse,
  ny,
  onSlet,
  onRet,
  onMaerke,
  onArt,
  forslagVaerktoejer = [],
  forslagFag = [],
}) {
  const [bekræft, setBekræft] = useState(false);
  const [udkast, setUdkast] = useState(null);
  const [åben, setÅben] = useState(false);
  const [kanFoldes, setKanFoldes] = useState(false);
  const [retfejl, setRetfejl] = useState("");
  const [arbejder, setArbejder] = useState(false);
  const [sletfejl, setSletfejl] = useState("");
  const førsteFelt = useRef(null);
  const resumeRef = useRef(null);
  const kortRef = useRef(null);
  const nærSkærmen = useNærSkærmen(kortRef, udkast === null);
  // Under Redigér hentes billedet straks, også selv om kortet ikke har været vist
  const gemtBillede = useGemtBillede(post, nærSkærmen || udkast !== null);

  /* Et opslag, man lige har delt, rulles frem, så man kan se det */
  useEffect(() => {
    if (ny && kortRef.current && kortRef.current.scrollIntoView) {
      kortRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [ny]);

  useEffect(() => {
    if (udkast && førsteFelt.current) førsteFelt.current.focus();
  }, [udkast !== null]);

  useEffect(() => {
    const mål = () => {
      const el = resumeRef.current;
      if (el && el.classList.contains("vd-klip")) setKanFoldes(el.scrollHeight > el.clientHeight + 2);
    };
    mål();
    const t = setTimeout(mål, 400); // igen når webfonten er hentet
    window.addEventListener("resize", mål);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", mål);
    };
  }, [post.beskrivelse, udkast]);

  const sæt = (felt) => (e) => setUdkast({ ...udkast, [felt]: e.target.value });

  async function sætOpIgen() {
    if (!udkast.viser.trim() || !udkast.brug.trim()) {
      return setRetfejl("Skriv først, hvad videoen viser, og hvad man kan bruge den til.");
    }
    setRetfejl("");
    setArbejder(true);
    try {
      const svar = await spørgClaude(
        videoPrompt({ viser: udkast.viser, brug: udkast.brug, vaerktoejer: udkast.vaerktoejer })
      );
      const j = udtrækJson(svar);
      if (!j || typeof j !== "object" || Array.isArray(j) || !j.beskrivelse) throw new Error("format");
      setUdkast((u) => ({ ...u, titel: j.titel || u.titel, beskrivelse: j.beskrivelse }));
    } catch (e) {
      setRetfejl(medDetalje("AI'en kunne ikke foreslå en tekst lige nu. Ret teksten selv, eller prøv igen.", e));
    }
    setArbejder(false);
  }

  async function sletKort() {
    setSletfejl("");
    if ((await onSlet(post.id)) === false) setSletfejl("Kunne ikke slette. Prøv igen.");
  }

  async function gemÆndringer() {
    if (!udkast.titel.trim()) return setRetfejl("Titlen må ikke være tom.");
    if (!udkast.navn.trim()) return setRetfejl("Skriv, hvem der deler opslaget.");
    const renset = rensLinks(udkast.links);
    if (renset.fejl) return setRetfejl(renset.fejl);
    setRetfejl("");
    const { viser, brug, billede: nytBillede, ...felter } = udkast;
    const ændret = {
      ...post,
      ...felter,
      titel: felter.titel.trim(),
      navn: felter.navn.trim(),
      dato: felter.dato || post.dato,
      links: renset.links,
      url: renset.links[0].url,
    };
    if (post.art === "Video") ændret.kilde = { ...(post.kilde || {}), viser: viser.trim(), brug: brug.trim() };
    const ok = await onRet(ændret, nytBillede);
    if (ok === false) setRetfejl("Kunne ikke gemme. Prøv igen.");
    else setUdkast(null);
  }

  if (udkast) {
    return (
      <li className="vd-post vd-post-ret">
        <div className="vd-rethoved">Redigér opslag</div>
        <div>
          <label className="vd-mark">
            <span>Titel</span>
            <input ref={førsteFelt} className="vd-input" value={udkast.titel} onChange={sæt("titel")} />
          </label>
          {post.art === "Video" && (
            <>
              <label className="vd-mark">
                <span>Hvad viser videoen?</span>
                <textarea className="vd-input" value={udkast.viser} onChange={sæt("viser")} />
              </label>
              <label className="vd-mark">
                <span>Hvad kan man bruge det til?</span>
                <textarea className="vd-input" value={udkast.brug} onChange={sæt("brug")} />
              </label>
              <div className="vd-mark">
                <button type="button" className="vd-tilfoej vd-flere" onClick={sætOpIgen} disabled={arbejder}>
                  {arbejder ? "Arbejder …" : "Sæt det op igen"}
                </button>
                <span className="vd-hjaelp">AI'en bruger kun de to svar ovenfor, når den skriver titel og beskrivelse.</span>
              </div>
            </>
          )}
          <label className="vd-mark">
            <span>Beskrivelse</span>
            <VoksendeTekst value={udkast.beskrivelse} onChange={sæt("beskrivelse")} />
          </label>
          <label className="vd-mark">
            <span>Formål</span>
            <select className="vd-input" value={udkast.formaal} onChange={sæt("formaal")}>
              {FORMAAL.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <MaerkeFelt
            etiket="Værktøjer"
            vaerdi={udkast.vaerktoejer}
            forslag={forslagVaerktoejer}
            onChange={(v) => setUdkast((u) => ({ ...u, vaerktoejer: v }))}
          />
          <MaerkeFelt
            etiket="Fag"
            vaerdi={udkast.fag}
            forslag={forslagFag}
            onChange={(v) => setUdkast((u) => ({ ...u, fag: v }))}
          />
          <label className="vd-mark">
            <span>Sådan lavede jeg det</span>
            <VoksendeTekst value={udkast.saadan} onChange={sæt("saadan")} />
          </label>
          <div className="vd-todelt">
            <label className="vd-mark">
              <span>Hvem deler</span>
              <input className="vd-input" value={udkast.navn} onChange={sæt("navn")} />
            </label>
            <label className="vd-mark">
              <span>Dato</span>
              <input type="date" className="vd-input" value={udkast.dato} onChange={sæt("dato")} />
            </label>
          </div>
          <LinkFelter links={udkast.links} onChange={(links) => setUdkast({ ...udkast, links })} />
          <BilledeFelt
            billede={udkast.billede !== undefined ? udkast.billede : gemtBillede}
            henter={udkast.billede === undefined && gemtBillede === undefined}
            egenTekst="Skift billede"
            onNy={(b) => setUdkast((u) => ({ ...u, billede: b }))}
            onFjern={() => setUdkast((u) => ({ ...u, billede: null }))}
            hjælp="Ændringen gemmes først, når du trykker Gem ændringer."
          />
          {retfejl && (
            <div className="vd-fejl" role="alert">
              {retfejl}
            </div>
          )}
          <div className="vd-handling" style={{ marginTop: 4 }}>
            <button className="vd-knap" onClick={gemÆndringer} disabled={arbejder}>
              Gem ændringer
            </button>
            <button
              className="vd-annuller"
              onClick={() => {
                setRetfejl("");
                setUdkast(null);
              }}
            >
              Fortryd
            </button>
          </div>
        </div>
      </li>
    );
  }

  const farve = farveFor(post.formaal);
  const mærker = [...(post.vaerktoejer || []), ...(post.fag || [])];

  return (
    <li ref={kortRef} className={`vd-post${ny ? " vd-ny" : ""}`}>
      <Kortbillede post={post} billede={gemtBillede} />
      <div className="vd-hoved">
        <span className="d">{visDato(post.dato)}</span>
        <span aria-hidden="true">·</span>
        <span className="n">{post.navn}</span>
        {post.formaal && (
          <span className="vd-chip" style={{ color: farve, marginLeft: "auto" }}>
            <span className="vd-prik" style={{ background: farve }} />
            <span style={{ color: "#1A1418" }}>{post.formaal}</span>
          </span>
        )}
      </div>
      <h3 className="vd-titel">
        <a href={erWebadresse(post.url) ? post.url : undefined} target="_blank" rel="noopener noreferrer">
          {post.titel}
        </a>
      </h3>
      {begrundelse && <p className="vd-begrund">{begrundelse}</p>}
      <p ref={resumeRef} className={`vd-resume${åben ? "" : " vd-klip"}`}>
        {post.beskrivelse}
      </p>
      {(kanFoldes || åben) && (
        <button
          className="vd-fold"
          aria-expanded={åben}
          aria-label={åben ? "Vis mindre" : "Læs hele beskrivelsen"}
          title={åben ? "Vis mindre" : "Læs hele"}
          onClick={() => setÅben(!åben)}
        >
          <Pil />
        </button>
      )}
      <LinkKnapper links={linksFor(post)} art={post.art} />
      {post.saadan && post.saadan.trim() && (
        <details className="vd-foldefelt">
          <summary>▸ Sådan lavede jeg det</summary>
          <div>
            <p className="vd-resume">{post.saadan}</p>
          </div>
        </details>
      )}
      <div className="vd-meta">
        <button className="vd-chip" title={`Vis kun ${post.art === "Video" ? "videoer" : "websites"}`} onClick={() => onArt(post.art)}>
          {post.art}
        </button>
        {mærker.map((m, i) => (
          <button key={`${i}:${m}`} className="vd-chip" title={`Vis kun opslag med ${m}`} onClick={() => onMaerke(m)}>
            {m}
          </button>
        ))}
      </div>
      {sletfejl && (
        <div className="vd-fejl" role="alert" style={{ marginTop: 10, marginBottom: 0 }}>
          {sletfejl}
        </div>
      )}
      <div className="vd-meta" style={{ marginTop: 8 }}>
        {bekræft ? (
          <>
            <button className="vd-slet" onClick={sletKort}>
              Ja, slet
            </button>
            <button className="vd-slet" onClick={() => setBekræft(false)}>
              Fortryd
            </button>
          </>
        ) : (
          <>
            <button className="vd-slet" onClick={() => setUdkast(startUdkast(post))}>
              Redigér
            </button>
            <button className="vd-slet" onClick={() => setBekræft(true)}>
              Slet
            </button>
          </>
        )}
      </div>
    </li>
  );
}
