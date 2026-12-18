#!/usr/bin/env python3
"""Stage the 用電（twElec）與教育程度（twEdu）analytics handoff into the layout build_roadmap_batch2_statistics_recipes.py reads.

builder 的 --root 要有 docs/handoff/<recipes>.json 與 data/processed/<theme>/<dataset>/releases/*.json。兩個 analytics worktree
的 handoff 格式不同（教育是草稿：年份在 selector_dimensions、性別在 observation_dimensions、enabled=false；村里用電沒有 bundle），
本腳本只做正規化，不改任何數值：

  1. 用電 recipes 原樣複製（已是 R2 精簡格式）。
  2. 教育草稿展開成「每個 (release, 觀測維度) 一個 release_option」，補 period_start／aggregation、enabled=true。
  3. 村里用電（A07）沒有 release bundle：由 matched CSV 暫時產生一份（7,973 村里，對得上者 observed、整鄉標缺或對不到者 missing、
     澎湖／金門／連江 not_applicable）。release id 是暫定的（內容 hash）；analytics 正式產 bundle 後要用正式 id 重跑 builder。

Usage:
  python3 scripts/statistics/stage_tw_elec_edu_handoff.py --elec <analytics tw-stats-electricity> --edu <analytics tw-stats-education> --out <staging dir>
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <staging dir> --family twElec --family twEdu
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
from collections import Counter
from pathlib import Path

VILLAGE_DATASET = "taipower_village_nonbusiness_kwh"
VILLAGE_INDICATOR = "nonbusiness_kwh_2023"
# 戶役政縣市碼前五碼：連江縣 09007、金門縣 09020、澎湖縣 10016（台電村里檔缺這三縣）
NOT_COVERED_PREFIX = {"09007": "連江縣", "09020": "金門縣", "10016": "澎湖縣"}
OGDL = "政府資料開放授權條款-第1版"


def link(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.is_symlink() or dst.exists():
        dst.unlink()
    os.symlink(src, dst)


def village_bundle(elec: Path, edu: Path) -> tuple[dict, dict]:
    matched = elec / "data/processed/infrastructure" / VILLAGE_DATASET / "taipower_village_nonbusiness_kwh_2023_matched.csv"
    rows = list(csv.DictReader(matched.read_text(encoding="utf-8-sig").splitlines()))
    kwh: dict[str, int] = {}
    for row in rows:
        if row["kwh_matched"] != "":
            if row["display_code"] in kwh:
                raise SystemExit(f"duplicate display_code {row['display_code']}")
            kwh[row["display_code"]] = int(row["kwh_matched"])
    reference = next((edu / "data/processed/demographics/education_attainment/releases").glob("edu2025-tertiary_share-village-v1-*.json"))
    codes = sorted({o["area_code"] for o in json.loads(reference.read_text())["observations"]})
    if len(codes) != 7973 or not set(kwh) <= set(codes):
        raise SystemExit("village reference codes (7,973) do not cover matched display codes")
    observations, counts = [], Counter()
    for code in codes:
        if code in kwh:
            status, value = "observed", kwh[code]
        elif code[:5] in NOT_COVERED_PREFIX:
            status, value = "not_applicable", None
        else:
            status, value = "missing", None
        counts[status] += 1
        observations.append({"area_level": "village", "area_code": code, "dimensions": {}, "value": value, "status": status})
    digest = hashlib.sha256(json.dumps(observations, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
    release_id = f"y112-{VILLAGE_INDICATOR}-village-v1-{digest}"
    qa = json.loads((matched.parent / "qa.json").read_text())
    bundle = {
        "dataset": {"id": VILLAGE_DATASET, "name": "台電非營業用戶售電量（村里，112 年帳單月）", "description": "台灣電力公司各縣市非營業用戶售電量（19 縣市；2023 年帳單月 1–12 月加總），台電舊村里碼已對到現行村里。"},
        "indicator": {"id": VILLAGE_INDICATOR, "name": "非營業用電度數（村里，2023）", "unit": "度", "aggregation": "sum"},
        "release": {
            "id": release_id, "period_start": "2023-01-01", "period_end": "2023-12-31", "published_at": None, "retrieved_at": "2026-12-18T00:00:00+00:00",
            "source_landing_url": "https://data.gov.tw/dataset/83418", "source_download_url": "https://data.gov.tw/dataset/83418",
            "publisher": "台灣電力股份有限公司", "license": OGDL, "raw_sha256": "0" * 64, "method_version": "staging-from-matched-csv-v0",
            "boundary_version": "VILLAGE_NLSC_1150119",
            "provenance": {
                "source_dataset_id": "datagov:83418", "source_layer_id": None, "input_artifacts": [],
                "processing": {"description": "暫定 bundle（只供本機前端預覽）：由 analytics matched CSV 展開，正式 bundle 待 analytics 產出。", "parameters": {"status_counts": dict(counts), "match": qa.get("match")}},
                "code_version": "staging-from-matched-csv-v0",
                "coverage": {"expected": {"village_count": 7973}, "observed": {"village_count": counts["observed"], "missing_count": counts["missing"], "not_applicable_count": counts["not_applicable"], "status": "PARTIAL"}},
            },
            "source_metadata": {"dataset_title": "台灣電力公司各縣市非營業用戶售電量（19 縣市）", "layer_title": "非營業用電度數（村里，2023）", "catalog_url": "https://data.gov.tw/dataset/83418", "format": "CSV"},
        },
        "observations": observations,
    }
    return bundle, dict(counts)


def edu_recipes(edu: Path) -> dict:
    draft = json.loads((edu / "docs/handoff/tw-education-attainment-recipes.draft.json").read_text())
    out = []
    for recipe in draft["recipes"]:
        options = []
        for option in recipe["release_options"]:
            bundle = json.loads((edu / option["bundle_path"]).read_text())
            release = bundle["release"]
            for dims in option["observation_dimensions"]:
                options.append({"release_id": option["release_id"], "period_start": release["period_start"], "period_end": release["period_end"], "dimensions": dims})
        out.append({
            "layer_key": recipe["layer_key"], "enabled": True, "dataset_id": recipe["dataset_id"], "indicator_id": recipe["indicator_id"], "label": recipe["label"],
            "unit": recipe["unit"], "aggregation": bundle["indicator"]["aggregation"], "level": recipe["level"], "boundary_version": recipe["boundary_version"],
            "disclosure": recipe["disclosure"], "release_options": options,
        })
    return {"version": 1, "recipes": out}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--elec", required=True, type=Path)
    parser.add_argument("--edu", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    out = args.out
    handoff = out / "docs/handoff"
    handoff.mkdir(parents=True, exist_ok=True)

    electricity = json.loads((args.elec / "docs/handoff/tw-electricity-recipes.json").read_text())
    # 既有 statsResidentialElectricity（舊式 recipe）只補期別，不進 atlas 家族；它的 bundle 仍連進 staging 供本機預覽
    electricity["recipes"] = [r for r in electricity["recipes"] if r["layer_key"] != "statsResidentialElectricity"]
    bundle, counts = village_bundle(args.elec, args.edu)
    village_draft = json.loads((args.elec / "docs/handoff/tw-electricity-village-recipes.draft.json").read_text())["recipes"][0]
    electricity["recipes"].append({
        "layer_key": "statsElecVillageNonbusinessKwh", "enabled": True, "dataset_id": VILLAGE_DATASET, "indicator_id": VILLAGE_INDICATOR, "label": "非營業用電（村里）",
        "unit": "度", "aggregation": "sum", "level": "village", "boundary_version": "VILLAGE_NLSC_1150119", "disclosure": village_draft["disclosure"],
        "release_options": [{"release_id": bundle["release"]["id"], "period_start": "2023-01-01", "period_end": "2023-12-31", "dimensions": {}}],
    })
    (handoff / "tw-electricity-recipes.json").write_text(json.dumps(electricity, ensure_ascii=False))
    (handoff / "tw-education-attainment-recipes.json").write_text(json.dumps(edu_recipes(args.edu), ensure_ascii=False))

    infra = out / "data/processed/infrastructure"
    for dataset in ("taipower_sector_electricity_county_monthly", "taipower_sector_share_county_annual", "taipower_township_tariff_kwh", "residential_electricity_sales_county_monthly"):
        link(args.elec / "data/processed/infrastructure" / dataset, infra / dataset)
    village_dir = infra / VILLAGE_DATASET / "releases"
    village_dir.mkdir(parents=True, exist_ok=True)
    (village_dir / f"{bundle['release']['id']}.json").write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")))
    link(args.edu / "data/processed/demographics/education_attainment", out / "data/processed/demographics/education_attainment")
    print(json.dumps({"out": str(out), "village_release": bundle["release"]["id"], "village_status": counts}, ensure_ascii=False))


if __name__ == "__main__":
    main()
