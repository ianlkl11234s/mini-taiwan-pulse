"""tables.py [window…]：從 samples.csv 產生逐窗口對照表（原始樣本、中位數、範圍、同輪配對差）。只讀。"""
import csv, sys, collections, statistics as st
KEY = {
 "S1": ["map_load_ms", "app_ready_ms", "longtask_max", "longtask_total", "requests", "sent_bytes", "heap_used", "map_sources", "map_layers", "js_event_listeners"],
 "S2": ["layer_drawn_ms", "drag_frame_p95", "drag_frames_over_50ms", "layer_requests", "layer_sent_bytes", "heap_used", "rendered_features"],
 "S3": ["compare_right_ready", "compare_center_gap", "drag_frame_p95", "drag_frames_over_50ms", "heap_used", "js_event_listeners", "rendered_features"],
}
KEY["S2p"] = KEY["S2"]
want = sys.argv[1:]
d = collections.OrderedDict(); load = collections.defaultdict(list)
for r in csv.DictReader(open("samples.csv")):
    if r["iter"] == "warmup" or r["value"] == "" or (want and r["window"] not in want): continue
    d.setdefault((r["window"], r["scenario"], r["cache"], r["metric"], r["unit"]), {}).setdefault(r["variant"], {})[(r["run_ts"], int(r["iter"]))] = float(r["value"])
    if r["load1"]: load[(r["window"], r["scenario"])].append(float(r["load1"]))
f = lambda x: f"{x:,.0f}" if abs(x) >= 100 or x == int(x) else f"{x:.1f}"
last = None
for (w, s, c, m, u), vs in d.items():
    if s in KEY and m not in KEY[s]: continue
    if s not in KEY and not (u == "ms" and any(k in m for k in ("panel", "map", "hex", "open", "town", "reopen"))) and m not in ("drag_frame_p95", "drag_frames_over_50ms", "rendered_features", "visible_layers", "toggle100_elapsed_ms") and not m.startswith("toggle"): continue
    if (w, s) != last:
        L = load[(w, s)]; print(f"\n#### {w}／{s}（負載 {min(L):.0f}–{max(L):.0f}）\n\n| 快取 | 指標 | 版本 | n | 中位數 | 範圍 | 同輪差中位數（範圍） | 較低 | 原始樣本 |\n|---|---|---|---:|---:|---|---|---|---|"); last = (w, s)
    base = vs.get("base", {})
    for v, x in vs.items():
        xs = [x[k] for k in sorted(x)]; df = [x[k] - base[k] for k in x if k in base] if v != "base" else []
        print(f"| {c} | {m} ({u}) | {v} | {len(xs)} | {f(st.median(xs))} | {f(min(xs))}–{f(max(xs))} | " + (f"{f(st.median(df))}（{f(min(df))}～{f(max(df))}） | {sum(z<0 for z in df)}/{len(df)}" if df else "— | —") + f" | {', '.join(f(z) for z in xs)} |")
