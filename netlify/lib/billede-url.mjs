// netlify/lib/billede-url.mjs
//
// Hjælpere til at finde en billedadresse for en webside.

export function skærmbilledeUrl(sideUrl) {
  return `https://image.thum.io/get/width/1200/crop/750/noanimate/${sideUrl}`;
}

export function youtubeMiniature(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const v = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  let id = null;
  if (v === "youtu.be") id = u.pathname.split("/")[1] || null;
  else if (v === "youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
      if (m) id = m[1];
    }
  }
  if (!id || !/^[\w-]+$/.test(id)) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
