#!/usr/bin/env python3
"""運動賽事場館點＋賽事路線：analytics 快照 → public/sports/ 前端用檔（手動更新的快照，尚無排程）。

用法（repo 根目錄）：
  python3 scripts/preprocess/build-sports-events-public.py [<analytics sports_events 輸出目錄>]

輸入（analytics 本機產物，gitignore）：
  venues_latest.geojson  一個場館一個 Point，properties 內嵌該場館的活動陣列
  routes_latest.geojson  部分賽事的路線（LineString），以 venue_id／activity_id 對回場館與活動
  latest_unlocated.csv   （選用）無法定位、未上圖的活動，只取筆數寫進 meta

輸出（檔名帶資料日期；換資料就換檔名，不覆寫既有 lock 資產）：
  public/sports/sports_event_venues_<YYYYMMDD>.geojson（sports/ 已是 R2 供應目錄）
  public/sports/sports_event_routes_<YYYYMMDD>.geojson

精簡規則：
- 場館只留前端用得到的欄位；場數 n 不寫進檔案，由前端依篩選重算。
- kind=approximate（只定位到鄉鎮等粗略位置）照原樣保留，前端以空心點呈現；coord_suspect 只在為真時寫入。
- 路線的 source／notes 是內部描線紀錄（含工具名），整段不輸出；只從 source／notes 抽出公開 http(s) 網址（主辦路線圖、簡章），
  去重後寫成獨立欄位 source_urls，popup 以連結呈現證據；其餘留等級代碼、信心、里程與差距。
- 產完會檢查：venue_id 唯一、n 與活動數一致、每條路線的 venue_id／activity_id 都對得到場館與活動。
產完後登記 lock：python3 scripts/deploy/build-public-assets-lock.py add <兩個輸出檔>
"""
from __future__ import annotations

import csv
import html
import json
import re
import sys
from collections import Counter
from pathlib import Path

DEFAULT_SRC = Path(
    "/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/taipei-gis-analytics/"
    ".worktrees/activity-sourcing/output/activity/sports_events"
)
OUT_DIR = Path(__file__).resolve().parents[2] / "public" / "sports"

ACTIVITY_KEYS = (
    "activity_id", "title", "start_date", "end_date", "category", "subtype",
    "status", "distances_km", "url", "organizer",
)
ROUTE_KEYS = (
    "activity_id", "venue_id", "title", "start_date", "category", "race_category",
    "official_km", "traced_km", "diff_pct", "confidence",
)


def round_coords(coords, nd: int):
    if isinstance(coords, (int, float)):
        return round(coords, nd)
    return [round_coords(c, nd) for c in coords]


ORGANIZER_MAX_LEN = 150  # 超過視為爬到整段頁面文字（上游解析錯誤），不輸出


def clean_url(url: str | None) -> str | None:
    """去空白、還原 &amp;、拿掉 fbclid 追蹤參數；不是 http(s) 就不輸出"""
    if not url:
        return None
    u = html.unescape(url.strip())
    # 「簡章：https://…」這類欄位取文字裡第一個網址；www. 開頭補 https://；Email、純文字不輸出
    m = re.search(r"https?://[^\s)）]+", re.sub(r"-\s+", "-", u))
    u = m.group(0) if m else (f"https://{u}" if u.startswith("www.") else u)
    u = re.sub(r"([?&])fbclid=[^&#]*&?", r"\1", u).replace("?#", "#").rstrip("?&")
    return u if re.match(r"^https?://", u) else None


def clean_activity(a: dict) -> dict:
    out = {k: a.get(k) for k in ACTIVITY_KEYS}
    out["url"] = clean_url(a.get("url"))
    org = (a.get("organizer") or "").strip()
    out["organizer"] = org if 0 < len(org) <= ORGANIZER_MAX_LEN else None
    return out


def extract_source_urls(*texts: str | None) -> list[str]:
    """從內部描線紀錄抽公開網址（去重、保序）；只輸出 http(s)，不輸出紀錄本文"""
    out: list[str] = []
    for t in texts:
        for m in re.finditer(r"https?://[^\s)）]+", html.unescape(t or "")):
            u = clean_url(m.group(0))
            if u and u not in out:
                out.append(u)
    return out


def grade_code(grade: str | None) -> str | None:
    """'A_主辦公開我的地圖' → 'A'；'B+C' → 'B+C'（底線前的代碼；說明文字在前端 i18n）"""
    if not grade:
        return None
    return grade.split("_", 1)[0].strip() or None


def build(src: Path) -> None:
    venues = json.loads((src / "venues_latest.geojson").read_text(encoding="utf-8"))
    routes = json.loads((src / "routes_latest.geojson").read_text(encoding="utf-8"))
    snapshot = venues.get("generated_for")
    if not snapshot:
        sys.exit("venues_latest.geojson 缺 generated_for（資料日期），無法命名輸出檔")
    stamp = snapshot.replace("-", "")

    unlocated = None
    unlocated_csv = src / "latest_unlocated.csv"
    if unlocated_csv.exists():
        with unlocated_csv.open(encoding="utf-8-sig", newline="") as fh:
            unlocated = sum(1 for _ in csv.DictReader(fh))

    out_venues = []
    acts_by_venue: dict[str, set[str]] = {}
    seen: set[str] = set()
    kinds: Counter[str] = Counter()
    n_acts = 0
    for f in venues["features"]:
        p = f["properties"]
        vid = p["venue_id"]
        if vid in seen:
            sys.exit(f"venue_id 重複：{vid}")
        seen.add(vid)
        acts = p.get("activities") or []
        if p.get("n") is not None and p["n"] != len(acts):
            sys.exit(f"{vid} 的 n={p['n']} 與活動數 {len(acts)} 不符")
        if f["geometry"]["type"] != "Point":
            sys.exit(f"{vid} 不是 Point")
        kind = p.get("kind")
        if kind not in ("venue", "approximate"):
            sys.exit(f"{vid} 的 kind 未知：{kind}")
        kinds[kind] += 1
        props = {
            "venue_id": vid,
            "name": p.get("name"),
            "county": p.get("county"),
            "kind": kind,
            "activities": [clean_activity(a) for a in acts],
        }
        if p.get("coord_suspect"):
            props["coord_suspect"] = True
        n_acts += len(acts)
        acts_by_venue[vid] = {a["activity_id"] for a in acts}
        out_venues.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": round_coords(f["geometry"]["coordinates"], 6)},
            "properties": props,
        })

    out_routes = []
    for f in routes["features"]:
        p = f["properties"]
        vid, aid = p.get("venue_id"), p.get("activity_id")
        if vid not in acts_by_venue:
            sys.exit(f"路線 {aid} 的 venue_id {vid} 不在場館檔")
        if aid not in acts_by_venue[vid]:
            sys.exit(f"路線 {aid} 不在場館 {vid} 的活動清單")
        props = {k: p.get(k) for k in ROUTE_KEYS}
        props["grade"] = grade_code(p.get("grade"))
        urls = extract_source_urls(p.get("source"), p.get("notes"))
        if urls:
            props["source_urls"] = urls
        out_routes.append({
            "type": "Feature",
            "geometry": {"type": f["geometry"]["type"], "coordinates": round_coords(f["geometry"]["coordinates"], 5)},
            "properties": props,
        })

    meta = {
        "snapshot_date": snapshot,
        "venues": len(out_venues),
        "activities": n_acts,
        "unlocated_activities": unlocated,
        "source": "彙整自政府開放資料與公開賽事平台列表；逐場連回原始頁面",
    }
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    vpath = OUT_DIR / f"sports_event_venues_{stamp}.geojson"
    rpath = OUT_DIR / f"sports_event_routes_{stamp}.geojson"
    vpath.write_text(json.dumps({"type": "FeatureCollection", "meta": meta, "features": out_venues},
                                ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    rpath.write_text(json.dumps({"type": "FeatureCollection", "meta": {"snapshot_date": snapshot, "routes": len(out_routes)},
                                 "features": out_routes}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # 疊點檢查：座標完全相同的場館只點得到最上面那個，列出來給人看
    stacks = Counter(tuple(v["geometry"]["coordinates"]) for v in out_venues)
    stacked = {c: n for c, n in stacks.items() if n > 1}
    print(f"資料日期 {snapshot}：場館 {len(out_venues)}（{dict(kinds)}）、活動 {n_acts}、無法定位 {unlocated}、路線 {len(out_routes)}")
    print(f"座標完全相同的場館：{len(stacked)} 處、{sum(stacked.values())} 個點")
    for c, n in sorted(stacked.items(), key=lambda kv: -kv[1])[:10]:
        names = [v["properties"]["name"] for v in out_venues if tuple(v["geometry"]["coordinates"]) == c]
        print(f"  {c} × {n}：{'、'.join(names)}")
    print(f"→ {vpath.relative_to(OUT_DIR.parents[1])}（{vpath.stat().st_size:,} bytes）")
    print(f"→ {rpath.relative_to(OUT_DIR.parents[1])}（{rpath.stat().st_size:,} bytes）")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SRC)
