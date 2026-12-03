/* Typografi og farver til AI videndeling. Accent: #cb142a. */
export const STIL = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=IBM+Plex+Mono:wght@400;500&display=swap');

.vd { --acc:#cb142a; --acc-dyb:#8E0E1D; --acc-lys:#FDEEF0;
      --blaek:#1A1418; --graa:#6E6369; --linje:#E8DDE0; --hvid:#FFFFFF;
      background:var(--hvid); color:var(--blaek); min-height:100vh;
      font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
      font-size:16px; line-height:1.55; }
.vd *,.vd *::before,.vd *::after { box-sizing:border-box; }
:where(.vd) button { font:inherit; cursor:pointer; border:none; background:none; color:inherit; }
.vd input,.vd select,.vd textarea { font:inherit; color:inherit; }
.vd :focus-visible { outline:2px solid var(--acc); outline-offset:2px; border-radius:2px; }

.vd-display { font-family:"Bricolage Grotesque",system-ui,sans-serif; letter-spacing:-0.02em; }
.vd-mono { font-family:"IBM Plex Mono",ui-monospace,monospace; }
.vd-skjult { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden;
  clip:rect(0,0,0,0); white-space:nowrap; border:0; }

/* Topbjælke */
.vd-top { background:var(--acc); color:#fff; }
.vd-top-ind { max-width:980px; margin:0 auto; padding:18px 22px;
  display:flex; align-items:center; justify-content:space-between; gap:12px; }
.vd-top-venstre { display:flex; align-items:center; gap:14px; min-width:0; }
.vd-top-logo { background:#fff; border-radius:4px; padding:6px 10px; display:flex; flex:none; }
.vd-top-logo img { height:34px; width:auto; display:block; }
.vd-mærke { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:800;
  font-size:23px; letter-spacing:-0.03em; line-height:1.1; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.vd-mærke span { display:block; font-family:"IBM Plex Mono",monospace; font-weight:400;
  font-size:11px; letter-spacing:0.14em; text-transform:uppercase; opacity:.82; margin-top:3px; }
.vd-del { background:#fff; color:var(--acc-dyb); font-weight:600; font-size:15px;
  padding:11px 20px; border-radius:999px; transition:transform .12s ease; flex:none; white-space:nowrap; }
.vd-del:hover { transform:translateY(-1px); }

/* Indhold */
.vd-ind { max-width:980px; margin:0 auto; padding:0 22px 80px; }

/* Søgehero */
.vd-hero { border-bottom:1px solid var(--linje); padding:44px 0 30px; }
.vd-hero h2 { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600;
  font-size:clamp(26px,4vw,38px); letter-spacing:-0.03em; margin:0 0 18px; }
.vd-soegerække { display:flex; gap:10px; flex-wrap:wrap; }
.vd-soegefelt { flex:1 1 320px; min-width:0; padding:15px 18px; border:1.5px solid var(--linje);
  border-radius:4px; background:#fff; }
.vd-soegefelt::placeholder { color:#7E7378; }
.vd-soegefelt:focus { border-color:var(--acc); outline:none; }
.vd-knap { background:var(--acc); color:#fff; font-weight:600; padding:15px 26px; border-radius:4px; }
.vd-knap:hover { background:var(--acc-dyb); }
.vd-knap:disabled { opacity:.5; cursor:default; }
.vd-eksempler { margin-top:14px; display:flex; gap:8px; flex-wrap:wrap; align-items:baseline; }
.vd-eksempler b { font-family:"IBM Plex Mono",monospace; font-weight:400; font-size:11px;
  letter-spacing:.12em; text-transform:uppercase; color:var(--graa); }
.vd-eks { font-size:13.5px; color:var(--acc-dyb); background:var(--acc-lys);
  padding:5px 11px; border-radius:999px; text-align:left; }
.vd-eks:hover { background:#D5E6F2; }

/* Værktøjslinje */
.vd-vaerktoej { display:flex; gap:20px; flex-wrap:wrap; align-items:center;
  padding:16px 0; border-bottom:1px solid var(--linje); }
.vd-gruppe { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.vd-etiket { font-family:"IBM Plex Mono",monospace; font-size:11px; letter-spacing:.12em;
  text-transform:uppercase; color:var(--graa); }
.vd-tab { font-size:14px; padding:5px 12px; border-radius:999px; color:var(--graa);
  border:1px solid transparent; }
.vd-tab:hover { color:var(--blaek); }
.vd-tab[aria-pressed="true"] { background:var(--acc); color:#fff; }
.vd-retning { margin-left:6px; font-size:12px; opacity:.85; }
.vd-filter { font-size:13.5px; padding:5px 12px; border-radius:999px;
  border:1px solid var(--linje); display:inline-flex; align-items:center; gap:7px; }
.vd-prik { width:8px; height:8px; border-radius:50%; flex:none; }
.vd-filter[aria-pressed="true"] { border-color:currentColor; font-weight:600; }
.vd-taeller { margin-left:auto; font-family:"IBM Plex Mono",monospace; font-size:12px; color:var(--graa); }

/* Opslag */
.vd-liste { list-style:none; margin:24px 0 0; padding:0;
  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; align-items:start; }
.vd-post { border:1px solid var(--linje); border-radius:5px; padding:20px 20px 16px; background:#fff;
  transition:box-shadow .6s ease, border-color .6s ease; }
.vd-post.vd-ny { border-color:var(--acc); box-shadow:0 0 0 3px var(--acc-lys); }
.vd-billede { display:block; text-decoration:none; color:inherit; margin:-20px -20px 14px; border-radius:5px 5px 0 0; overflow:hidden;
  aspect-ratio:16/9; background:var(--acc-lys); }
.vd-billede img { display:block; width:100%; aspect-ratio:16/9; object-fit:cover; }
.vd-standardbillede { width:100%; height:100%; display:flex; flex-direction:column;
  align-items:center; justify-content:center; gap:6px; color:var(--acc-dyb); }
.vd-standardikon { font-size:38px; line-height:1; }
.vd-standardtekst { font-family:"IBM Plex Mono",monospace; font-size:11px; letter-spacing:.14em;
  text-transform:uppercase; }
.vd-hoved { font-family:"IBM Plex Mono",monospace; font-size:12px; line-height:1.5;
  display:flex; gap:9px; flex-wrap:wrap; margin-bottom:10px; }
.vd-hoved .d { color:var(--graa); }
.vd-hoved .n { color:var(--acc); text-transform:uppercase; letter-spacing:.06em; word-break:break-word; }
.vd-titel { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600;
  font-size:18px; letter-spacing:-0.02em; line-height:1.3; margin:0 0 8px; }
.vd-titel a { color:inherit; text-decoration:none; background-image:linear-gradient(currentColor,currentColor);
  background-size:0% 1.5px; background-repeat:no-repeat; background-position:0 100%; transition:background-size .2s; }
.vd-titel a:hover { background-size:100% 1.5px; }
.vd-resume { color:#40383D; font-size:14.5px; margin:0; white-space:pre-line; }
.vd-resume.vd-klip { display:-webkit-box; -webkit-line-clamp:5; -webkit-box-orient:vertical; overflow:hidden; }
.vd-fold { display:flex; align-items:center; justify-content:center; width:100%;
  margin-top:9px; padding:9px 0 5px; border-top:1px solid var(--linje); color:var(--graa); }
.vd-fold:hover { color:var(--acc); }
.vd-fold svg { transition:transform .18s ease; }
.vd-fold[aria-expanded="true"] svg { transform:rotate(180deg); }
.vd-meta { display:flex; gap:9px; flex-wrap:wrap; align-items:center; font-size:12.5px;
  color:var(--graa); margin-top:14px; }
.vd-chip { display:inline-flex; align-items:center; gap:7px; padding:3px 11px;
  border:1px solid var(--linje); border-radius:999px; font-size:12.5px; color:var(--blaek); }
.vd-slet { font-size:12.5px; color:var(--graa); text-decoration:underline; text-underline-offset:3px; }
.vd-slet:hover { color:var(--acc); }
.vd-begrund { margin:0 0 10px; padding:9px 13px; background:var(--acc-lys);
  border-left:2px solid var(--acc); font-size:13.5px; color:var(--acc-dyb); }

/* Tom tilstand */
.vd-post-ret { background:var(--acc-lys); border-color:var(--acc); }
.vd-post-ret .vd-input { background:#fff; }
.vd-post-ret .vd-mark { margin-bottom:14px; }
.vd-post-ret .vd-todelt { grid-template-columns:1fr; gap:0; }
.vd-post-ret .vd-rethoved { font-family:"IBM Plex Mono",monospace; font-size:11px;
  letter-spacing:.14em; text-transform:uppercase; color:var(--acc); margin-bottom:14px; }
.vd-tom { padding:60px 0; text-align:center; color:var(--graa); }
.vd-tom h3 { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600;
  font-size:22px; color:var(--blaek); margin:0 0 8px; }

/* Billede i formular og redigering */
.vd-forhaand { display:block; width:100%; max-width:360px; aspect-ratio:16/9; object-fit:cover;
  border:1px solid var(--linje); border-radius:4px; margin-bottom:10px; }
.vd-billedknapper { display:flex; gap:8px; flex-wrap:wrap; }
.vd-filknap { display:inline-flex; align-items:center; cursor:pointer; }
.vd-filknap:focus-within { border-color:var(--acc); outline:2px solid var(--acc); outline-offset:2px; }

/* Formular */
.vd-form { max-width:640px; padding:38px 0 0; }
.vd-form h2 { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600;
  font-size:30px; letter-spacing:-0.03em; margin:0 0 6px; }
.vd-form > p.intro { color:var(--graa); margin:0 0 28px; }
.vd-mark { display:block; margin-bottom:20px; }
.vd-mark > span { display:block; font-family:"IBM Plex Mono",monospace; font-size:11px;
  letter-spacing:.12em; text-transform:uppercase; color:var(--graa); margin-bottom:7px; }
.vd-input { width:100%; padding:12px 14px; border:1.5px solid var(--linje); border-radius:4px; background:#fff; }
.vd-input:focus { border-color:var(--acc); outline:none; }
textarea.vd-input { resize:vertical; min-height:78px; }
textarea.vd-lang { min-height:150px; font-size:14px; }
.vd-navnerække { display:flex; gap:8px; }
.vd-navnerække select { flex:1; }
.vd-tilfoej { border:1.5px solid var(--linje); border-radius:4px; padding:0 16px; font-size:14px; white-space:nowrap; }
.vd-tilfoej:hover { border-color:var(--acc); color:var(--acc); }
.vd-todelt { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
.vd-handling { display:flex; gap:12px; align-items:center; margin-top:26px; }
.vd-annuller { color:var(--graa); text-decoration:underline; text-underline-offset:3px; font-size:15px; }
.vd-filfelt { padding:10px 12px; font-size:14px; }
.vd-filfelt::file-selector-button { font:inherit; font-weight:600; border:1px solid var(--linje);
  background:#fff; color:var(--acc-dyb); padding:6px 13px; border-radius:3px; margin-right:12px; cursor:pointer; }
.vd-filfelt::file-selector-button:hover { border-color:var(--acc); }
.vd-mark > .vd-hjaelp, .vd-hjaelp { display:block; margin-top:7px; font-size:13px; color:var(--graa);
  font-family:system-ui,sans-serif; letter-spacing:0; text-transform:none; }
.vd-tip { border:1px solid var(--linje); border-radius:4px; padding:12px 14px; font-size:14px;
  color:#40383D; margin:0 0 22px; }
.vd-tip a { color:var(--acc-dyb); font-weight:600; white-space:nowrap; }
.vd-aabn { display:inline-flex; align-items:center; gap:6px; padding:6px 14px; border-radius:999px;
  background:var(--acc-lys); color:var(--acc-dyb); font-size:13.5px; font-weight:600; text-decoration:none; }
.vd-aabn:hover { background:#D5E6F2; }
.vd-links { display:flex; flex-wrap:wrap; gap:8px 10px; align-items:center; margin-top:12px; }
.vd-nyfane { font-size:13px; color:var(--graa); }
.vd-voksende { resize:vertical; overflow:hidden; min-height:120px; }
.vd-trin { display:flex; gap:16px; padding:22px 0; border-top:1px solid var(--linje); }
.vd-trin:first-of-type { border-top:none; padding-top:6px; }
.vd-trinnr { flex:none; width:34px; height:34px; border-radius:50%; background:var(--acc); color:#fff;
  display:flex; align-items:center; justify-content:center; font-weight:700; font-size:16px;
  font-family:"Bricolage Grotesque",system-ui,sans-serif; }
.vd-trinindhold { flex:1; min-width:0; }
.vd-trinnr-inline { display:inline-flex; vertical-align:middle; margin-right:8px; position:relative; top:-3px; }
.vd-trintitel { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600; font-size:18px;
  letter-spacing:-0.01em; margin:5px 0 14px; }
.vd-trinindhold > .vd-mark:last-child, .vd-trinindhold > .vd-todelt:last-child .vd-mark { margin-bottom:0; }
.vd-tip ol { margin:6px 0 0; padding-left:20px; }
.vd-tip li { margin:3px 0; }
.vd-linkrække { display:flex; gap:8px; margin-bottom:8px; }
.vd-linkurl { flex:2 1 0; min-width:0; }
.vd-linknavn { flex:1 1 0; min-width:0; }
.vd-fjern { flex:none; width:44px; border:1.5px solid var(--linje); border-radius:4px;
  font-size:20px; line-height:1; color:var(--graa); }
.vd-fjern:hover { border-color:var(--acc); color:var(--acc); }
.vd-flere { padding:8px 14px; }
.vd-bemaerk { border-left:2px solid var(--acc); background:var(--acc-lys); color:var(--acc-dyb);
  padding:11px 14px; font-size:14px; margin:-6px 0 20px; }
.vd-fejl { color:var(--acc-dyb); background:var(--acc-lys); padding:11px 14px;
  border-radius:4px; font-size:14px; margin-bottom:18px; }

/* Gennemsyn */
.vd-gennemsyn { border:1.5px solid var(--acc); border-radius:6px; padding:22px; margin-bottom:22px; background:#fff; }
.vd-gennemsyn h3 { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:600;
  font-size:17px; margin:0 0 4px; }
.vd-gennemsyn .hint { font-size:13px; color:var(--graa); margin:0 0 20px; }

/* Status */
.vd-status { display:flex; align-items:center; gap:10px; font-size:14.5px; color:var(--graa); }
.vd-spinner { width:15px; height:15px; border:2px solid var(--linje); border-top-color:var(--acc);
  border-radius:50%; animation:vd-snur .7s linear infinite; flex:none; }
@keyframes vd-snur { to { transform:rotate(360deg); } }

.vd-fod { max-width:980px; margin:0 auto; padding:0 22px 40px; font-size:12.5px; color:var(--graa); }
.vd-fod button { font-size:12.5px; color:var(--graa); text-decoration:underline; text-underline-offset:3px; }
.vd-fod button:hover { color:var(--acc); }

/* Beskedbjælke nederst */
.vd-besked { position:fixed; left:50%; bottom:22px; transform:translateX(-50%); z-index:10;
  display:flex; gap:16px; align-items:center; width:max-content; max-width:calc(100% - 32px);
  background:var(--blaek); color:#fff; padding:12px 18px; border-radius:6px;
  box-shadow:0 6px 24px rgba(0,0,0,.18); font-size:14.5px; }
.vd-besked button { color:#fff; font-weight:600; text-decoration:underline; text-underline-offset:3px; white-space:nowrap; }

/* Slettede opslag */
.vd-papirkurv .vd-post { opacity:.85; }
.vd-papirkurv .vd-meta { margin-top:10px; }

@media (max-width:760px) {
  .vd-liste { grid-template-columns:1fr; }
}
@media (max-width:620px) {
  .vd-top-ind { padding:14px 16px; gap:10px; }
  .vd-top-venstre { gap:10px; }
  .vd-top-logo { padding:5px 8px; }
  .vd-top-logo img { height:26px; }
  .vd-mærke { font-size:18px; }
  .vd-del { padding:9px 14px; font-size:14px; }
  .vd-todelt { grid-template-columns:1fr; }
  .vd-linkrække { flex-wrap:wrap; padding-bottom:12px; margin-bottom:12px;
    border-bottom:1px dashed var(--linje); }
  .vd-linkurl { flex-basis:100%; }
  /* Filtrene på én vandret, rulbar linje i stedet for fem linjer */
  .vd-filtre { flex-wrap:nowrap; overflow-x:auto; width:100%; padding-bottom:4px;
    scrollbar-width:thin; }
  .vd-filtre > * { flex:none; }
}
@media (prefers-reduced-motion:reduce) {
  .vd *, .vd *::before { animation-duration:.001ms !important; transition-duration:.001ms !important; }
}

/* Landingsside */
.vd-landing { max-width:640px; margin:0 auto; padding:72px 22px 60px; }
.vd-landing-logo { display:block; width:180px; height:auto; margin:0 0 28px; }
.vd-landing h1 { font-family:"Bricolage Grotesque",system-ui,sans-serif; font-weight:800;
  font-size:clamp(34px,6vw,48px); letter-spacing:-0.03em; line-height:1.1; margin:0 0 18px; color:var(--acc); }
.vd-landing .intro { font-size:18px; color:#40383D; margin:0 0 34px; }
.vd-landing-form { background:var(--acc-lys); border-radius:6px; padding:24px; max-width:420px; }
.vd-landing-form .vd-knap { width:100%; margin-top:6px; }
.vd-landing-trin { list-style:none; margin:40px 0 0; padding:0; display:flex; gap:14px 28px; flex-wrap:wrap;
  font-size:15px; color:#40383D; }
.vd-landing-trin li { display:flex; align-items:center; gap:9px; }
.vd-landing-trin b { width:26px; height:26px; border-radius:50%; background:var(--acc); color:#fff;
  display:inline-flex; align-items:center; justify-content:center; font-size:14px; flex:none; }

/* Faner (Video / Website) */
.vd-faner { display:flex; gap:8px; margin-bottom:22px; }
.vd-fane { padding:9px 18px; border:1.5px solid var(--linje); border-radius:999px; font-weight:600; color:var(--graa); }
.vd-fane[aria-pressed="true"] { background:var(--acc); border-color:var(--acc); color:#fff; }

/* Mærker (værktøj og fag) */
.vd-maerker { display:flex; flex-wrap:wrap; gap:6px; }
.vd-maerke { display:inline-flex; align-items:center; gap:6px; padding:3px 11px; border-radius:999px;
  background:var(--acc-lys); color:var(--acc-dyb); font-size:13px; }
.vd-maerke button { font-size:15px; line-height:1; color:var(--acc-dyb); }
.vd-forslag { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.vd-forslag button { padding:3px 11px; border:1px dashed var(--acc); border-radius:999px;
  color:var(--acc-dyb); font-size:13px; }
.vd-forslag button:hover { background:var(--acc-lys); }

/* Foldefelt */
.vd-foldefelt { border:1px solid var(--linje); border-radius:5px; margin-top:12px; }
.vd-foldefelt > summary { list-style:none; cursor:pointer; padding:10px 14px; font-weight:600; color:var(--acc-dyb); }
.vd-foldefelt > div { padding:0 14px 14px; }
.vd-foldefelt > summary::-webkit-details-marker { display:none; }
.vd-hero-top { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap; }
.vd-hero-top .vd-knap { padding:11px 22px; }
.vd-faner { flex-wrap:wrap; }
.vd-chip { background:none; font:inherit; font-size:12.5px; }
button.vd-chip:hover { border-color:var(--acc); color:var(--acc-dyb); }
.vd-fejl-top { position:sticky; top:8px; z-index:5; margin-top:12px; border:1px solid var(--acc); }
`;
