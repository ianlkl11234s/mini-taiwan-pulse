#!/bin/bash
# 合併各窗口樣本 → out/samples.csv（多一欄 window），再彙整 → out/analysis.csv
cd "$(dirname "$0")"; first=1; : > samples.csv
for f in bench/*/samples.csv; do w=$(basename "$(dirname "$f")"); [ $first = 1 ] && { echo "window,$(head -1 "$f")" > samples.csv; first=0; }; tail -n +2 "$f" | sed "s/^/$w,/" >> samples.csv; done
python3 -I analyze.py samples.csv > analysis.csv; wc -l samples.csv analysis.csv
