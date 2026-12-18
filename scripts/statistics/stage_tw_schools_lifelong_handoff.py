#!/usr/bin/env python3
"""把 analytics 的「學校與升學」「終身學習」兩份交付整理成 build_roadmap_batch2_statistics_recipes.py 讀的版面（2026-12-19）。

只做正規化，不改數值：
  * 學校（twSchools）：tw-schools-recipes.draft.json 的 B11／B13／B14 各一個 layer；B13／B14 的 release 帶設立別維度，展開成 4 個 option
    （ownership＝all／national／county_city／private），與 bundle 內 observation.dimensions 逐筆對得上。
  * 終身學習（twLifelong1）：statsCommunityCollegeEnrol 的 4 個 variant（期間×指標）、statsCramSchoolTownship 的 2 個 variant
    各攤成一筆 layer，同一個 group，由既有群組選單切換。
  * data/processed/education 連結到兩個 analytics 的交付目錄。

Usage:
  python3 scripts/statistics/stage_tw_schools_lifelong_handoff.py --schools-handoff <tw-schools-recipes.draft.json> \
      --schools-processed <.../data/processed/education> --lifelong-handoff <tw-lifelong-learning-recipes.json> \
      --lifelong-processed <.../data/processed/education> --out <staging dir>
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <staging dir> --family twSchools --family twLifelong1
  cp src/data/twSchoolsStatisticsRecipes.json src/data/twSchoolsStatisticsRecipes.catalog.json   # twLifelong1 同
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

OWNERSHIPS = ["all", "national", "county_city", "private"]
CC_KEYS = {("annual", "total"): "AnnualTotal", ("annual", "per1000"): "AnnualPer1000", ("spring", "total"): "SpringTotal", ("spring", "per1000"): "SpringPer1000"}
CRAM_KEYS = {"count": "Count", "per1000": "Per1000"}


def read_bundle(processed: Path, dataset_id: str, release_id: str) -> dict:
    return json.loads((processed / dataset_id / "releases" / f"{release_id}.json").read_text())


def layer_doc(*, key, family, dataset_id, indicator_id, level, boundary_version, unit, aggregation, label, default_release_id, options, breaks, disclosure):
    return {"layer_key": key, "enabled": True, "family": family, "dataset_id": dataset_id, "indicator_id": indicator_id, "level": level,
            "boundary_version": boundary_version, "unit": unit, "aggregation": aggregation, "label": label, "default_release_id": default_release_id,
            "release_options": options, "legend": {"breaks": breaks, "method": "fixed_breaks"}, "disclosure": disclosure}


def schools(handoff: Path, processed: Path) -> list[dict]:
    layers = []
    for recipe in json.loads(handoff.read_text())["recipes"]:
        dims_list = [{"ownership": value} for value in OWNERSHIPS] if any(f["key"] == "ownership" for f in recipe["filters"]) else [{}]
        options = [{"release_id": o["release_id"], "period_start": o["period_start"], "period_end": o["period_end"], "dimensions": dims}
                   for o in recipe["release_options"] for dims in dims_list]
        latest = max(recipe["release_options"], key=lambda o: o["period_end"])["release_id"]
        bundle = read_bundle(processed, recipe["dataset_id"], latest)
        breaks = recipe["legend"]["breaks"]
        if bundle["indicator"]["aggregation"] == "ratio":
            breaks = [round(b * 100, 4) for b in breaks]  # 比率 0–1 → 百分比（前端 value_transform=times_100）
        if recipe["layer_key"] == "statsEducationCountySeniorNeither":
            # 未升學未就業比率：四個設立別共用同一組分級（依 880 筆縣市×學年×設立別合併分布；原 3／4／4.5／5 讓私立多數擠在最高級）
            breaks = [2, 3.5, 5, 7.5]
        layers.append(layer_doc(key=recipe["layer_key"], family="twSchools", dataset_id=recipe["dataset_id"], indicator_id=recipe["indicator_id"], level=recipe["level"],
                                boundary_version=recipe["boundary_version"], unit=bundle["indicator"]["unit"], aggregation=bundle["indicator"]["aggregation"], label=bundle["indicator"]["name"],
                                default_release_id=latest, options=options, breaks=breaks, disclosure=recipe["disclosure"]))
    return layers


def lifelong(handoff: Path, processed: Path) -> list[dict]:
    layers = []
    for base in json.loads(handoff.read_text())["recipes"]:
        for variant in base["variants"]:
            sel = variant["selection"]
            suffix = CC_KEYS[(sel["period"], sel["measure"])] if base["layer_key"] == "statsCommunityCollegeEnrol" else CRAM_KEYS[sel["measure"]]
            key = f"{base['layer_key']}{suffix}" if base["layer_key"] == "statsCommunityCollegeEnrol" else f"statsCramSchool{suffix}Township"
            if base["layer_key"] == "statsCommunityCollegeEnrol":
                key = f"statsCommunityCollegeEnrol{suffix}County"
            bundle = read_bundle(processed, base["dataset_id"], variant["default_release_id"])
            layers.append(layer_doc(key=key, family="twLifelong1", dataset_id=base["dataset_id"], indicator_id=variant["indicator_id"], level=base["level"],
                                    boundary_version=base["boundary_version"], unit=variant["unit"], aggregation=bundle["indicator"]["aggregation"], label=bundle["indicator"]["name"],
                                    default_release_id=variant["default_release_id"], options=[{**o, "dimensions": o.get("dimensions") or {}} for o in variant["release_options"]],
                                    breaks=([1, *variant["legend"]["breaks"]] if key == "statsCramSchoolCountTownship" else variant["legend"]["breaks"]),  # 0 家自成最淺一級（交付規格：0 獨立一類）
                                    disclosure="；".join(base["legend_detail"])))
    return layers


def main() -> None:
    parser = argparse.ArgumentParser()
    for name in ("schools-handoff", "schools-processed", "lifelong-handoff", "lifelong-processed", "out"):
        parser.add_argument(f"--{name}", required=True, type=Path)
    args = parser.parse_args()
    (args.out / "docs/handoff").mkdir(parents=True, exist_ok=True)
    for name, layers in (("tw-schools-layers.json", schools(args.schools_handoff, args.schools_processed)),
                         ("tw-lifelong-layers.json", lifelong(args.lifelong_handoff, args.lifelong_processed))):
        (args.out / "docs/handoff" / name).write_text(json.dumps({"recipes": layers}, ensure_ascii=False))
        print(f"{name}: {len(layers)} layers")
    root = args.out / "data/processed/education"
    root.mkdir(parents=True, exist_ok=True)
    wanted = [(args.schools_processed, "school_statistics"), (args.lifelong_processed, "tw_community_college_enrolment_county"), (args.lifelong_processed, "tw_cram_schools_township")]
    for processed, dataset in wanted:
        link = root / dataset
        if link.is_symlink() or link.exists():
            link.unlink()
        os.symlink((processed / dataset).resolve(), link)


if __name__ == "__main__":
    main()
