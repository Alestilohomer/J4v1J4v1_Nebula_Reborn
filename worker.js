const RAW_BASE = "https://raw.githubusercontent.com/Alestilohomer/J4v1Jav1_Nebula_Reborn/main/out";

const MANIFEST = {
  id: "org.j4v1j4v1.nebulareborn.catalog",
  version: "1.0.0",
  name: "J4v1J4v1 Nebula Reborn",
  description: "Catálogo filtrado por disponibilidad real en Nebula Reborn",
  resources: ["catalog"],
  types: ["movie", "series"],
  idPrefixes: ["tt", "tmdb:"],
  catalogs: [
    { type: "movie", id: "movies_recent", name: "Películas - Novedades" },
    { type: "movie", id: "movies_popular", name: "Películas - Más vistas" },
    { type: "movie", id: "movies_rating", name: "Películas - Mejor valoradas" },
    { type: "series", id: "series_recent", name: "Series - Novedades" },
    { type: "series", id: "series_popular", name: "Series - Más vistas" },
    { type: "series", id: "series_rating", name: "Series - Mejor valoradas" }
  ]
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json; charset=utf-8"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/manifest.json" || path === "/") {
      return new Response(JSON.stringify(MANIFEST), { headers: CORS });
    }

    const match = path.match(/^\/catalog\/(movie|series)\/([a-z_]+)\.json$/);
    if (match) {
      const catalogId = match[2];
      const headers = {};
      if (env.GITHUB_TOKEN) {
        headers["Authorization"] = `Bearer ${env.GITHUB_TOKEN}`;
      }
      const res = await fetch(`${RAW_BASE}/${catalogId}.json`, {
        headers,
        cf: { cacheTtl: 1800, cacheEverything: true }
      });
      if (!res.ok) {
        return new Response(JSON.stringify({ metas: [] }), { status: 200, headers: CORS });
      }
      return new Response(await res.text(), { headers: CORS });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: CORS });
  }
};