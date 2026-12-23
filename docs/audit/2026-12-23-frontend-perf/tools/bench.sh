#!/bin/bash
# C 組 A/B 量測。用法：bench.sh <開始ISO或now> <截止ISO> <標籤> [bench.mjs 其他參數…]
# 例：bench.sh now 2026-12-23T00:39:00+08:00 s4-4g --scenarios S4 --net 4g --iters 5
set -u
RUN="${RUN:-<RUN>}"; W="$RUN/workers/W2-bench"; D="$RUN/src/dist"
start=$1; end=$2; tag=$3; shift 3
if [ "$start" != now ]; then s=$(( $(date -j -f '%Y-%m-%dT%H:%M:%S%z' "${start%:*}${start##*:}" +%s) - $(date +%s) )); [ $s -gt 0 ] && sleep $s; fi
mkdir -p "$RUN/out/bench/$tag"; { date; uptime; sysctl -n vm.swapusage; } > "$RUN/out/bench/$tag/machine-before.txt"
TMPDIR="$RUN/tmp" node "$W/bench/bench.mjs" --variants "${VARIANTS:-base=$W/dist-base,A=$D/dist-a,B=$D/dist-b}" --out "$RUN/out/bench/$tag" --deadline "$end" "$@" > "$RUN/out/bench/$tag/console.log" 2>&1
rc=$?; { date; uptime; } > "$RUN/out/bench/$tag/machine-after.txt"; echo "rc=$rc"; tail -4 "$RUN/out/bench/$tag/console.log"
