#!/usr/bin/env python3
"""把 analytics 的「其他能源」交付（tw-energy-recipes.json：10 個側欄圖層、27 個選項）整理成 build_roadmap_batch2_statistics_recipes.py 讀的版面（2026-12-19）。

只做正規化，不改數值：每個 variant 攤成一筆 layer（27 筆；同一個 group 由既有群組選單切換），
data/processed/infrastructure 連結到 analytics 交付目錄。

Usage:
  python3 scripts/statistics/stage_tw_energy_handoff.py --handoff <tw-energy-recipes.json> --processed <.../data/processed/infrastructure> --out <staging dir>
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <staging dir> --family twEnergy1
  cp src/data/twEnergyStatisticsRecipes.json src/data/twEnergyStatisticsRecipes.catalog.json
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

# (handoff layer_key, 選項 selection) → 前端 key
KEYS = {
    ("statsTpRenewable", "solar|kwh"): "statsTpRenewableSolarKwh", ("statsTpRenewable", "wind|kwh"): "statsTpRenewableWindKwh",
    ("statsTpRenewable", "solar|kw"): "statsTpRenewableSolarKw", ("statsTpRenewable", "wind|kw"): "statsTpRenewableWindKw",
    ("statsWindApprovedKw", "onshore"): "statsWindApprovedKw",
    ("statsRenewableApprovedCumKw", "biomass"): "statsRenewableApprovedCumBiomassKw", ("statsRenewableApprovedCumKw", "waste"): "statsRenewableApprovedCumWasteKw",
    ("statsRenewableApprovedCumKw", "small_hydro"): "statsRenewableApprovedCumSmallHydroKw", ("statsRenewableApprovedCumKw", "geothermal"): "statsRenewableApprovedCumGeothermalKw",
    ("statsSolarApproved", "cases"): "statsSolarApprovedCases", ("statsSolarApproved", "kw"): "statsSolarApprovedKw",
    ("statsGasTownship", "customers"): "statsGasTownshipCustomers", ("statsGasTownship", "share"): "statsGasTownshipShare",
    ("statsGasCounty", "scope"): "statsGasCountyScope", ("statsGasCounty", "county"): "statsGasCountyHouseholds",
    ("statsFuelStation", "gasoline|sales"): "statsFuelStationGasolineSales", ("statsFuelStation", "diesel|sales"): "statsFuelStationDieselSales",
    ("statsFuelStation", "gasoline|per_station"): "statsFuelStationGasolinePerStation", ("statsFuelStation", "diesel|per_station"): "statsFuelStationDieselPerStation",
    ("statsLpg20kgPrice", ""): "statsLpg20kgPrice",
    ("statsStreetlight", "flat|kwh"): "statsStreetlightFlatKwh", ("statsStreetlight", "metered|kwh"): "statsStreetlightMeteredKwh", ("statsStreetlight", "led|kwh"): "statsStreetlightLedKwh",
    ("statsStreetlight", "flat|per1000"): "statsStreetlightFlatPer1000", ("statsStreetlight", "metered|per1000"): "statsStreetlightMeteredPer1000", ("statsStreetlight", "led|per1000"): "statsStreetlightLedPer1000",
    ("statsStreetlightLedShare", ""): "statsStreetlightLedShare",
}


def read_bundle(processed: Path, dataset_id: str, release_id: str) -> dict:
    return json.loads((processed / dataset_id / "releases" / f"{release_id}.json").read_text())


def main() -> None:
    parser = argparse.ArgumentParser()
    for name in ("handoff", "processed", "out"):
        parser.add_argument(f"--{name}", required=True, type=Path)
    args = parser.parse_args()
    layers, datasets = [], set()
    for base in json.loads(args.handoff.read_text())["recipes"]:
        datasets.add(base["dataset_id"])
        for variant in base["variants"]:
            sel = variant["selection"]
            # 選項值依 selectors 的順序串接（類別|指標；油品|指標）
            order = [s["key"] for s in base["selectors"]]
            code = "|".join(sel[k] for k in order)
            key = KEYS[(base["layer_key"], code)]
            bundle = read_bundle(args.processed, base["dataset_id"], variant["default_release_id"])
            layers.append({
                "layer_key": key, "enabled": True, "family": "twEnergy1", "dataset_id": base["dataset_id"], "indicator_id": variant["indicator_id"], "level": base["level"],
                "boundary_version": base["boundary_version"], "unit": variant["unit"], "aggregation": bundle["indicator"]["aggregation"], "label": bundle["indicator"]["name"],
                "default_release_id": variant["default_release_id"], "release_options": [{**o, "dimensions": o.get("dimensions") or {}} for o in variant["release_options"]],
                "legend": {"breaks": variant["legend"]["breaks"], "method": "fixed_breaks"}, "disclosure": "；".join(base["legend_detail"]),
            })
    assert len(layers) == len(KEYS) == len({l["layer_key"] for l in layers}), (len(layers), len(KEYS))
    (args.out / "docs/handoff").mkdir(parents=True, exist_ok=True)
    (args.out / "docs/handoff/tw-energy-layers.json").write_text(json.dumps({"recipes": layers}, ensure_ascii=False))
    print(f"tw-energy-layers.json: {len(layers)} layers")
    root = args.out / "data/processed/infrastructure"
    root.mkdir(parents=True, exist_ok=True)
    for dataset in sorted(datasets):
        link = root / dataset
        if link.is_symlink() or link.exists():
            link.unlink()
        os.symlink((args.processed / dataset).resolve(), link)


if __name__ == "__main__":
    main()
