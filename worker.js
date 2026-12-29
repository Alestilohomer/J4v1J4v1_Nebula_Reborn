const RAW_BASE = "https://raw.githubusercontent.com/Alestilohomer/J4v1Jav1_Nebula_Reborn/main/out";

const MANIFEST = {
  id: "org.j4v1j4v1.nebulareborn.catalog",
  version: "1.0.0",
  name: "J4v1Jav1 Nebula Reborn",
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

const VALID_CATALOGS = new Map(
  MANIFEST.catalogs.map((c) => [`${c.type}:${c.id}`, c.id])
);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/manifest.json" || path === "/") {
      return new Response(JSON.stringify(MANIFEST), {
        headers: { ...CORS, "Cache-Control": "public, max-age=900" }
      });
    }

    const match = path.match(/^\/catalog\/(movie|series)\/([a-z_]+)(?:\/[^/]+)?\.json$/);
    if (match) {
      const [, type, catalogId] = match;
      if (VALID_CATALOGS.get(`${type}:${catalogId}`) !== catalogId) {
        return new Response(JSON.stringify({ metas: [] }), { status: 200, headers: CORS });
      }

      const res = await fetch(`${RAW_BASE}/${catalogId}.json`, {
        headers: { "User-Agent": "NuvioCatalogWorker/1.0" },
        cf: { cacheTtl: 1800 }
      });

      if (!res.ok) {
        return new Response(JSON.stringify({ metas: [] }), { status: 200, headers: CORS });
      }

      const body = await res.text();
      return new Response(body, {
        headers: { ...CORS, "Cache-Control": "public, max-age=900" }
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: CORS });
  }
};