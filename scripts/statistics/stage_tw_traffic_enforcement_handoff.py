#!/usr/bin/env python3
"""把 analytics 的交通違規舉發交付（docs/handoff/tw-traffic-enforcement-recipes.json：一個 layer、30 個 variant）攤成 builder 讀的版面。

atlas recipe 一層＝一個 dataset＋indicator，所以 30 個 variant（項目×指標）攤成 30 筆 layer，同一個 group，
前端用既有的群組選單（statisticsVariant）切換。本腳本只做正規化，不改數值：

  1. 每個 variant 一筆 layer：layer_key＝statsTraffic<項目><指標>County，期別取 variant.release_options。
  2. unit／aggregation／boundary_version 讀 release bundle（builder 會再逐筆比對）。
  3. data/processed/police_justice 連結到 analytics 的交付目錄。

Usage:
  python3 scripts/statistics/stage_tw_traffic_enforcement_handoff.py --handoff <tw-traffic-enforcement-recipes.json> \
      --police-justice <analytics data/processed/police_justice> --out <staging dir>
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <staging dir> --family twTraffic
  cp src/data/twTrafficStatisticsRecipes.json src/data/twTrafficStatisticsRecipes.catalog.json
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

ITEM_KEYS = {
    "total": "Total", "speeding_new": "SpeedingNew", "speeding_legacy": "SpeedingLegacy",
    "dangerous_new": "DangerousNew", "dangerous_legacy": "DangerousLegacy",
    "cat_parking": "CatParking", "cat_speeding": "CatSpeeding", "cat_dangerous": "CatDangerous", "cat_red_light": "CatRedLight",
    "cat_pedestrian": "CatPedestrian", "cat_helmet": "CatHelmet", "cat_drunk_drug": "CatDrunkDrug", "cat_license_plate": "CatLicensePlate",
    "cat_road_rules": "CatRoadRules", "cat_seatbelt_phone": "CatSeatbeltPhone", "cat_other": "CatOther",
}
MEASURE_KEYS = {"count": "Count", "per1000": "Per1000", "share": "Share"}


def layer_key(item: str, measure: str) -> str:
    return f"statsTraffic{ITEM_KEYS[item]}{MEASURE_KEYS[measure]}County"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--handoff", required=True, type=Path)
    parser.add_argument("--police-justice", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    document = json.loads(args.handoff.read_text())
    (base,) = document["recipes"]
    layers = []
    for variant in base["variants"]:
        item, measure = variant["selection"]["item"], variant["selection"]["measure"]
        dataset_id, indicator_id = variant["dataset_id"], variant["indicator_id"]
        first = variant["release_options"][0]["release_id"]
        bundle = json.loads((args.police_justice / dataset_id / "releases" / f"{first}.json").read_text())
        layers.append({
            "layer_key": layer_key(item, measure), "enabled": True, "family": "twTraffic", "item": item, "measure": measure,
            "dataset_id": dataset_id, "indicator_id": indicator_id, "level": base["level"], "boundary_version": base["boundary_version"],
            "unit": variant["unit"], "aggregation": bundle["indicator"]["aggregation"], "label": bundle["indicator"]["name"],
            "default_release_id": variant["default_release_id"],
            "release_options": [{**o, "dimensions": o.get("dimensions") or {}} for o in variant["release_options"]],
            "legend": {"breaks": variant["legend"]["breaks"], "method": variant["legend"]["method"]},
            "disclosure": variant["note"],
        })
    target = args.out / "docs/handoff/tw-traffic-enforcement-layers.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({"recipes": layers}, ensure_ascii=False))
    print(f"tw-traffic-enforcement-layers.json: {len(layers)} layers")
    link = args.out / "data/processed/police_justice"
    link.parent.mkdir(parents=True, exist_ok=True)
    if link.is_symlink() or link.exists():
        link.unlink()
    os.symlink(args.police_justice.resolve(), link)


if __name__ == "__main__":
    main()
