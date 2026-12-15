#!/usr/bin/env python3
"""2026 台灣路跑／馬拉松／單車活動 CSV → public/sports_events/events_2026.geojson。

用法：python3 scripts/preprocess/build-sports-events-geojson.py [events_2026_geo.csv]

- 沒有座標（lat／lon 空）的活動不輸出點，也不補假座標；筆數寫進 properties 的 meta 檔
  public/sports_events/events_2026_meta.json（圖例註明「N 場無法定位，未上圖」要讀這個數字）。
- 低精度定位（geocode_precision 含「低精度」、或 geocode_method = township_centroid）標 low_precision=1，
  圖層樣式用空心／較淡呈現。
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

DEFAULT_SRC = Path(
    "/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/taipei-gis-analytics/"
    ".worktrees/sports-events/output/sports_events/events_2026_geo.csv"
)
OUT_DIR = Path(__file__).resolve().parents[2] / "public" / "sports_events"


def split_pipe(value: str) -> list[str]:
    return [p.strip() for p in (value or "").split("|") if p.strip()]


def is_low_precision(row: dict) -> bool:
    return "低精度" in (row.get("geocode_precision") or "") or row.get("geocode_method") == "township_centroid"


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SRC
    rows = list(csv.DictReader(src.open(encoding="utf-8-sig")))
    features = []
    unlocated = 0
    for row in rows:
        if not row["lat"] or not row["lon"]:
            unlocated += 1
            continue
        lon, lat = float(row["lon"]), float(row["lat"])
        features.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
            "properties": {
                "id": row["id"],
                "name": row["name"],
                "type": row["type"],
                "date": row["date"],
                "month": str(int(row["date"][5:7])),
                "start_time": row["start_time"],
                "county": row["county"],
                "start_place": row["start_place_text"],
                "distances_km": row["distances_km"],
                "organizer": row["organizer"],
                "certification": " / ".join(split_pipe(row["certification"])),
                "official_url": row["official_url"],
                "sources": row["sources"],
                "source_urls": row["source_urls"],
                "low_precision": 1 if is_low_precision(row) else 0,
                "geocode_precision": row["geocode_precision"],
            },
        })
    features.sort(key=lambda f: (f["properties"]["date"], f["properties"]["id"]))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "events_2026.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    meta = {
        "total": len(rows),
        "located": len(features),
        "unlocated": unlocated,
        "low_precision": sum(f["properties"]["low_precision"] for f in features),
        "by_type": dict(Counter(f["properties"]["type"] for f in features)),
    }
    (OUT_DIR / "events_2026_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(meta)


if __name__ == "__main__":
    main()
