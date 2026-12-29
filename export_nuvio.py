import json
import os
import sys

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
LIB_DIR = os.path.join(ROOT_DIR, "lib")
if LIB_DIR not in sys.path:
    sys.path.insert(0, LIB_DIR)

import nbxsync
from catalog import CatalogDB, split_genres, tmdb_image_url

DB_PATH = os.path.join(ROOT_DIR, "nebula.db")
OUT_DIR = os.path.join(ROOT_DIR, "out")
LIMIT = 150


def to_meta(row, media_type):
    imdb_id = (row.get("imdb_id") or "").strip()
    tmdb_id = str(row.get("tmdb_id") or "").strip()
    item_id = imdb_id if imdb_id.startswith("tt") else (f"tmdb:{tmdb_id}" if tmdb_id else "")
    if not item_id:
        return None

    rating_val = row.get("rating")
    imdb_rating = ""
    if rating_val not in (None, ""):
        try:
            imdb_rating = f"{float(rating_val):.1f}"
        except (TypeError, ValueError):
            imdb_rating = ""

    return {
        "id": item_id,
        "type": "movie" if media_type == "movie" else "series",
        "name": row.get("title") or "",
        "poster": tmdb_image_url(row.get("poster"), "w500"),
        "background": tmdb_image_url(row.get("backdrop"), "w1280"),
        "description": row.get("overview") or "",
        "releaseInfo": str(row.get("year") or ""),
        "genres": split_genres(row.get("genres")),
        "imdbRating": imdb_rating,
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
        out_path = os.path.join(OUT_DIR, f"{fname}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump({"metas": metas}, f, ensure_ascii=False)
        print(f"{fname}: {len(metas)} títulos")


if __name__ == "__main__":
    main()