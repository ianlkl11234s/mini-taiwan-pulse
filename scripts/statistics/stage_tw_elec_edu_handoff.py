#!/usr/bin/env python3
"""把 analytics 的正式交付（docs/handoff/tw-elec-edu-statistics-recipes.json，用電＋教育合併一檔）整理成 builder 讀的版面。

build_roadmap_batch2_statistics_recipes.py --family twElec／twEdu 各讀 <root>/docs/handoff/<一檔>.json，並從
<root>/data/processed/<theme>/<dataset>/releases/<release_id>.json 逐筆核對 bundle。本腳本只做正規化，不改數值：

  1. 依 family 拆成 tw-electricity-recipes.json 與 tw-education-attainment-recipes.json。
  2. statsResidentialElectricity 不進 builder：它是 regionalStatisticsRecipes.ts 內的既有手寫圖層，期別由線上 manifest 決定。
  3. 教育層的 unit 是顯示單位（%），bundle 的單位是來源單位（比率（0–1））：builder 要與 bundle 比對，所以這裡換回 source_unit。

Usage:
  python3 scripts/statistics/stage_tw_elec_edu_handoff.py --handoff <正式交付 json> --infrastructure <analytics data/processed/infrastructure> \
      --demographics <analytics data/processed/demographics> --out <staging dir>
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <staging dir> --family twElec --family twEdu
  cp src/data/twElecStatisticsRecipes.json src/data/twElecStatisticsRecipes.catalog.json   # 教育同理
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

OUTPUTS = {"twElec": "tw-electricity-recipes.json", "twEdu": "tw-education-attainment-recipes.json"}
EXISTING_HANDWRITTEN = {"statsResidentialElectricity"}


def link(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.is_symlink() or dst.exists():
        dst.unlink()
    os.symlink(src.resolve(), dst)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--handoff", required=True, type=Path)
    parser.add_argument("--infrastructure", required=True, type=Path)
    parser.add_argument("--demographics", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    document = json.loads(args.handoff.read_text())
    head = {k: v for k, v in document.items() if k != "recipes"}
    for family, name in OUTPUTS.items():
        recipes = [r for r in document["recipes"] if r["family"] == family and r["layer_key"] not in EXISTING_HANDWRITTEN]
        for recipe in recipes:
            if recipe.get("source_unit"):
                recipe["unit"] = recipe["source_unit"]
        target = args.out / "docs/handoff" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps({**head, "recipes": recipes}, ensure_ascii=False))
        print(f"{name}: {len(recipes)} recipes")
    link(args.infrastructure, args.out / "data/processed/infrastructure")
    link(args.demographics, args.out / "data/processed/demographics")


if __name__ == "__main__":
    main()
