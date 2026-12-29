import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "nebula_lib"))

import nbxsync
from catalog import CatalogDB, split_genres, tmdb_image_url

DB_PATH = "nebula.db"
OUT_DIR = "out"
LIMIT = 150


def to_meta(row, media_type):
    imdb_id = (row.get("imdb_id") or "").strip()
    tmdb_id = str(row.get("tmdb_id") or "").strip()
    item_id = imdb_id if imdb_id.startswith("tt") else (f"tmdb:{tmdb_id}" if tmdb_id else "")
    if not item_id:
        return None

    return {
        "id": item_id,
        "type": "movie" if media_type == "movie" else "series",
        "name": row.get("title") or "",
        "poster": tmdb_image_url(row.get("poster"), "w500"),
        "background": tmdb_image_url(row.get("backdrop"), "w1280"),
        "description": row.get("overview") or "",
        "releaseInfo": str(row.get("year") or ""),
        "genres": split_genres(row.get("genres")),
        "imdbRating": f"{float(row['rating']):.1f}" if row.get("rating") else "",
    }


def main():
    boot = nbxsync.load_bootstrap()
    if not boot:
        raise RuntimeError("No se encontró sync.json en la raíz del repositorio.")

    nbxsync.sync(DB_PATH, boot.get("c") or "", boot)
    db = CatalogDB(DB_PATH)
    os.makedirs(OUT_DIR, exist_ok=True)

    catalogs = [
        ("movies_recent", "movie", "recent"),
        ("movies_popular", "movie", "popular"),
        ("movies_rating", "movie", "rating"),
        ("series_recent", "series", "recent"),
        ("series_popular", "series", "popular"),
        ("series_rating", "series", "rating"),
    ]

    for fname, mt, sort in catalogs:
        rows = db.browse(mt, sort=sort, limit=LIMIT, with_best_link=False)
        metas = [m for r in rows if (m := to_meta(r, mt))]
        with open(os.path.join(OUT_DIR, f"{fname}.json"), "w", encoding="utf-8") as f:
            json.dump({"metas": metas}, f, ensure_ascii=False)
        print(f"{fname}: {len(metas)} títulos")


if __name__ == "__main__":
    main()
