#!/usr/bin/env python3
"""30 天地圖挑戰 Day 15「Inside Out — 誰的首都？」三圖層共用的 H3 r8 PMTiles。

輸入（唯讀）：taipei-gis-analytics output/day15_inside_out/publish/day15_publish_r8.parquet
  產生腳本：analytics pipelines/analysis/day15_inside_out/scores/12_export_publish.py（PR #551）。
輸出：public/mapchallenge/day15_inside_out_r8_v2.pmtiles（source layer day15_inside_out）。

範圍（站主 2026-12-07）：只有「人類活動強度」與「森林棲地完整性」兩個指標；quadrant='out_of_scope' 的格不輸出。
缺資料不補 0：eco_pct 為 NaN 的格不寫 ep／ek／ec 屬性（前端畫「未涵蓋」斜線），quadrant='unknown' 寫 q="unknown"。
人類側用 human_pct_all（human_a 在全部範圍格的排名，55,453 格都有值；站主 2026-12-07：人類那張只灰人類真的缺資料的格），
所以 hp／hk／hc 每格都有；human_a_pct（只在兩者都有值的格排名）不再使用。

每格屬性（低縮放每格都在，所以欄位短）：
  h3        H3 r8 id（稽核與 popup 用）
  county／town  縣市／鄉鎮
  hp／ep    人類活動強度（全部範圍格排名）／森林棲地完整性百分位（0–1，三位小數；ep 未涵蓋不寫）
  hk／ek    5 級（1 <25%、2 25–50%、3 50%–核心門檻、4 核心且 <90%、5 ≥90%；未涵蓋不寫）。
            第 4、5 級＝核心，由 human_core／eco_core 旗標決定（人類核心門檻在百分位 0.7486，不是剛好 0.75）
  q         human（人高生低）／eco（人低生高）／low（雙低）／unknown（未涵蓋）；雙高 0 格
  hc／ec    1＝人類活動核心／森林棲地核心（ec 未涵蓋格不寫，popup 不顯示森林核心）
  ct        1＝接觸帶（兩種核心格心距離都 ≤3 km；含 143 個未涵蓋格，面積才對得上 2,985 km²）
  dh／de    到最近人類活動核心／森林棲地核心的距離（km，兩位小數）
  ur        未涵蓋原因：water（水體為主）／neutral（水體或裸露地為主）／ambiguous（衛星判讀不確定）

切圖：tippecanoe -r1 -pf -pk -pt（不抽稀、不丟面、不縮小面），z6–z11；逐 zoom 解碼數不重複 h3，
必須等於輸入格數，否則中止。

用法：
  python3 scripts/preprocess/build-mapchallenge-day15-pmtiles.py [--src <parquet>]
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

import h3
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SRC = Path(
    "/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/taipei-gis-analytics/output/day15_inside_out/publish/day15_publish_r8.parquet"
)
OUT = ROOT / "public/mapchallenge/day15_inside_out_r8_v2.pmtiles"
LAYER = "day15_inside_out"
ZMIN, ZMAX = 6, 11

QUADRANT = {
    "human_high/eco_low": "human",
    "human_low/eco_high": "eco",
    "human_low/eco_low": "low",
    "unknown": "unknown",
}
REASON = {
    "water_dominant": "water",
    "neutral_dominant": "neutral",
    "low_credibility_wc_ambiguous": "ambiguous",
}


def level(pct: float, core: bool) -> int:
    """5 級；第 4、5 級＝核心（旗標決定，不用 pct ≥ 0.75）。"""
    if core:
        return 5 if pct >= 0.9 else 4
    if pct < 0.25:
        return 1
    if pct < 0.5:
        return 2
    return 3


def is_true(v) -> bool:
    return v is True or (isinstance(v, (bool,)) and bool(v)) or v == 1


def build_features(df: pd.DataFrame) -> list[dict]:
    feats = []
    for r in df.itertuples(index=False):
        q = QUADRANT[r.quadrant]
        known = q != "unknown"
        hcore = is_true(r.human_core)
        props: dict = {"h3": r.h3, "county": r.county, "town": r.town, "q": q, "ct": 1 if r.contact else 0,
                       "dh": round(r.dist_human_core_m / 1000, 2), "de": round(r.dist_eco_core_m / 1000, 2),
                       "hp": round(float(r.human_pct_all), 3), "hk": level(float(r.human_pct_all), hcore), "hc": 1 if hcore else 0}
        if known:
            ecore = is_true(r.eco_core)
            props.update({"ep": round(float(r.eco_pct), 3), "ek": level(float(r.eco_pct), ecore), "ec": 1 if ecore else 0})
        else:
            props["ur"] = REASON[r.eco_unknown_reason]
        ring = [[round(lng, 6), round(lat, 6)] for lat, lng in h3.cell_to_boundary(r.h3)]
        ring.append(ring[0])
        feats.append({"type": "Feature", "properties": props, "geometry": {"type": "Polygon", "coordinates": [ring]}})
    return feats


def check(df: pd.DataFrame) -> None:
    """輸入守門：只在預期值域內，未涵蓋與已知格互斥。"""
    assert set(df.quadrant) <= set(QUADRANT), set(df.quadrant)
    known = df[df.quadrant != "unknown"]
    unk = df[df.quadrant == "unknown"]
    assert df.human_pct_all.notna().all() and df.human_core.notna().all()
    assert known.eco_pct.notna().all() and unk.eco_pct.isna().all()
    assert set(unk.eco_unknown_reason) <= set(REASON), set(unk.eco_unknown_reason)
    assert df.dist_human_core_m.notna().all() and df.dist_eco_core_m.notna().all()
    # 核心旗標與百分位一致：核心格一定落在第 3 級以上的區間
    # 人類核心＝human_pct_all ≥ 0.75（analytics 驗過 0 格不符）
    assert ((df.human_pct_all >= 0.75) == df.human_core.astype(bool)).all()
    assert known[known.eco_core.astype(bool)].eco_pct.min() > 0.74
    assert known[~known.eco_core.astype(bool)].eco_pct.max() <= 0.75


def summarize(df: pd.DataFrame) -> dict:
    km2 = lambda m: round(float(m) / 1e6, 1)  # noqa: E731
    return {
        "cells": int(len(df)),
        "quadrant_km2": {QUADRANT[k]: km2(v) for k, v in df.groupby("quadrant").land_m2.sum().items()},
        "contact_km2": km2(df.loc[df.contact, "land_m2"].sum()),
        "contact_cells": int(df.contact.sum()),
    }


def tile(features: list[dict], out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "in.geojsonseq"
        with src.open("w") as f:
            for ft in features:
                f.write(json.dumps(ft, ensure_ascii=False, separators=(",", ":")) + "\n")
        tmp_out = Path(tmp) / "out.pmtiles"
        subprocess.run(["tippecanoe", "-o", str(tmp_out), "--force", "-l", LAYER, "-n", LAYER, "-N", LAYER,
                        "-Z", str(ZMIN), "-z", str(ZMAX), "-r1", "-pf", "-pk", "-pt", "--no-simplification-of-shared-nodes",
                        "--quiet", str(src)], check=True)
        shutil.move(str(tmp_out), str(out))


def audit(out: Path, expected: int) -> dict[int, int]:
    counts: dict[int, int] = {}
    for z in range(ZMIN, ZMAX + 1):
        res = subprocess.run(["tippecanoe-decode", "-z", str(z), "-Z", str(z), str(out)], check=True, capture_output=True, text=True)
        ids: set[str] = set()
        for tile_fc in json.loads(res.stdout)["features"]:
            for layer in tile_fc["features"]:
                for ft in layer["features"]:
                    ids.add(ft["properties"]["h3"])
        counts[z] = len(ids)
        if len(ids) != expected:
            raise SystemExit(f"z{z} 解碼 {len(ids)} 格 ≠ 輸入 {expected} 格，中止")
    return counts


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", type=Path, default=DEFAULT_SRC)
    args = ap.parse_args()
    df = pd.read_parquet(args.src)
    df = df[df.quadrant != "out_of_scope"].reset_index(drop=True)
    check(df)
    feats = build_features(df)
    tile(feats, OUT)
    counts = audit(OUT, len(df))
    summary = summarize(df)
    print(json.dumps({**summary, "zoom_counts": counts, "bytes": OUT.stat().st_size, "out": str(OUT.relative_to(ROOT))},
                     ensure_ascii=False, indent=2))
    assert not math.isnan(summary["contact_km2"])


if __name__ == "__main__":
    main()
