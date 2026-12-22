#!/usr/bin/env python3
"""逐層品質總表：把前端事實、樣式盤點、登記簿血緣合成一層一列。只讀，不連網、不讀 env。約 10 秒。

  npx vite-node scripts/audit/layers/dump-layer-facts.ts <facts.json>        # 前端事實，約 1 分鐘
  python3 scripts/audit/layers/build_layer_audit.py --facts <facts.json> --pulse-data <pulse-data> --out docs/audit/<日期>-layer-ux

每格只有四種：通過、不通過、不適用（附理由）、未測。程式看不出來的一律寫未測，不寫通過。
畫面檢查的結果另寫在 <out>/browser.csv（key,結果,日期,截圖,說明），重跑時會併進來。
"""
import argparse
import ast
import collections
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OK, BAD, NA, TODO = "通過", "不通過", "不適用", "未測"
CHECKS = [
    ("登記", "pulse-data 登記簿有這一層，或寫明沒有上游"),
    ("血緣", "查得到來源、產生程式、授權文字，上游編號存在"),
    ("商用標記", "條款看得出可否商用的都有標；來源沒寫的不標"),
    ("來源顯示", "「說明・來源」卡有機關與授權"),
    ("商用顯示一致", "前端寫的授權和登記簿的標記不矛盾"),
    ("圖例", "有圖例，分類色不缺圖例"),
    ("資訊卡", "點選有資訊卡"),
    ("透明度", "有透明度控制"),
    ("點位大小", "點位圖層有大小控制"),
    ("文案", "使用者看得到的名稱、來源、授權沒有內部代碼"),
    ("靜態檔", "引用的靜態檔在部署清單內"),
    ("畫面", "開瀏覽器實際看過"),
]
# 內部字樣：給自己看的狀態字、repo 路徑、壞掉的字串。來源機關自己的資料集名稱（含底線）不算。
INTERNAL = re.compile(r"\bHOLD_\w+|\bLICENSE_\w+|\bATTRIBUTION_REQUIRED\b|\bunverified\b|\bTODO\b|docs/|pipelines/|待補|undefined|\[object", re.I)


def texts(v):
    if isinstance(v, str):
        yield v
    elif isinstance(v, dict):
        for x in v.values():
            yield from texts(x)
    elif isinstance(v, list):
        for x in v:
            yield from texts(x)


def assets(f):
    for s in f["sources"]:
        for a in [s.get("url"), s.get("dataUrl"), *(s.get("staticAssets") or [])]:
            if isinstance(a, str) and re.match(r"^\.?/", a) and "{" not in a and "_empty" not in a:
                yield a.lstrip("./").split("?")[0]


def not_published() -> dict[str, str]:
    """部署清單寫明「刻意不上」的檔案與理由（deploy/cloudflare/site_manifest.py 的 KNOWN_UNMATCHED）。"""
    tree = ast.parse((ROOT / "deploy/cloudflare/site_manifest.py").read_text(encoding="utf-8"))
    for n in tree.body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "KNOWN_UNMATCHED":
            return {k.lstrip("/"): v for k, v in ast.literal_eval(n.value).items()}
    raise SystemExit("找不到 KNOWN_UNMATCHED：site_manifest.py 改了，請同步這裡")


def static_state(paths: list[str], listed: set[str], known: dict[str, str], local) -> tuple[str, str]:
    """引用的靜態檔狀態；local(p) 回傳本機 public/ 有沒有這個檔。"""
    if not paths:
        return NA, "沒有引用站內靜態檔"
    gone = [p for p in paths if p not in listed and not local(p)]
    surprise = [p for p in gone if p not in known]
    if surprise:
        return BAD, "、".join(surprise[:3])
    return (NA, f"刻意不上線：{known[gone[0]]}") if gone else (OK, "")


def orphans(entries, downstream, layer_keys, lock_paths, corpus) -> list[list[str]]:
    """孤立資料。downstream(id)＝用到它的其他登記；corpus＝會引用檔案的程式碼全文。只列候選，不代表可以刪。"""
    out = []
    for i, e in sorted(entries.items()):
        c = e.get("consumers") or {}
        ghost = [k for k in c.get("pulse_layers") or [] if k not in layer_keys]
        if ghost:
            out.append(["登記的圖層不存在", i, "、".join(ghost[:5])])
        if not any(c.values()) and not downstream(i):
            out.append(["登記了但沒有任何使用者", i, "沒有圖層、倉庫表，也沒有其他資料用到"])
    words = set(re.findall(r"[\w.-]+", corpus))
    words |= {w.split(".")[0] for w in words}
    lost = [p for p in lock_paths if not {p.rsplit("/", 1)[-1], p.rsplit("/", 1)[-1].split(".")[0]} & words]
    # 一整個資料夾由程式組檔名讀取的（例如索引分片）：程式裡有寫到資料夾就算有引用
    used_dirs = {d for d in {p.removeprefix("public/").rsplit("/", 1)[0] for p in lost} if d.count("/") and d in corpus}
    for p in lost:
        if p.removeprefix("public/").rsplit("/", 1)[0] not in used_dirs:
            out.append(["線上檔案查不到引用", p, "可能由程式組出檔名，刪除前要人工確認"])
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--facts", required=True)
    ap.add_argument("--pulse-data", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    sys.path.insert(0, a.pulse_data)
    import yaml
    from pulse_data import lineage as L
    from pulse_data.commercial_use import classify

    facts = json.loads(Path(a.facts).read_text(encoding="utf-8"))
    style = json.loads((ROOT / "docs/design-system/layer-style-inventory.json").read_text(encoding="utf-8"))["layers"]
    reg_dir = Path(a.pulse_data) / "registry"
    entries = L.load_registry(reg_dir)
    no_up = {r["layer"]: r.get("reason", "") for r in yaml.safe_load((reg_dir / "_no_upstream.yaml").read_text(encoding="utf-8"))["layers"]}
    by_layer = collections.defaultdict(list)
    for i, e in entries.items():
        for k in L.layers(e):
            by_layer[k].append(i)
    ids = set(entries)
    lock = (ROOT / "deploy/public-assets.lock.json").read_text(encoding="utf-8")
    listed = {p.lstrip("./").removeprefix("public/") for p in re.findall(r'"([^"\s]+\.\w+)"', lock)}
    for f in ("public-git-baseline.txt", "public-assets-not-in-lock.txt"):
        listed |= {x.split()[0].removeprefix("public/") for x in (ROOT / "deploy" / f).read_text(encoding="utf-8").splitlines() if x.strip() and x[0] != "#"}
    known_off = not_published()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    seen = {}
    if (out / "browser.csv").exists():
        seen = {r["key"]: r for r in csv.DictReader((out / "browser.csv").open(encoding="utf-8-sig"))}

    rows, issues = [], []
    for f in facts:
        k, st = f["key"], style.get(f["key"]) or {}
        mine = {i: entries[i] for i in by_layer.get(k, [])}
        info = f["sourceInfo"] or {}
        r = {}

        def put(name, state, why=""):
            r[name] = state if state in (OK, TODO) and not why else f"{state}：{why}"
            if state == BAD:
                issues.append([k, f["country"] or "", (f["name"] or {}).get("zh", ""), name, why])

        if mine:
            put("登記", OK)
            miss = sorted({f"{i} {g}" for i, e in mine.items() for g in L.gaps(e, ids)})
            put("血緣", BAD if miss else OK, "；".join(miss))
            errs = [m for e in mine.values() for m in L.commercial_errors(e)]
            uses = {L._dict(e.get("source")).get("commercial_use") for e in mine.values()}
            if errs:
                put("商用標記", BAD, errs[0])
            elif None in uses:
                put("商用標記", NA, "來源沒寫清楚可否商用，依規則不標")
            else:
                put("商用標記", OK)
        elif k in no_up:
            for n in ("登記", "血緣", "商用標記"):
                put(n, NA, f"沒有上游（{no_up[k]}）")
            uses = set()
        else:
            put("登記", BAD, "登記簿沒有這一層")
            put("血緣", BAD, "沒有登記，查不到來源")
            put("商用標記", TODO, "先補登記")
            uses = set()

        if info.get("org") and info.get("license"):
            put("來源顯示", OK)
        elif f.get("statistics"):
            put("來源顯示", OK)  # 統計圖層由 statisticsDataSources 供應機關與授權
        elif info.get("org"):
            put("來源顯示", NA, "有寫機關；來源沒有明示授權")
        elif f["datasets"]:
            put("來源顯示", TODO, "靠資料目錄即時補，程式看不出結果")
        else:
            put("來源顯示", BAD, "來源表沒有機關或授權，也沒有對應資料目錄")
        front = classify(" ".join(texts(info.get("license"))))[0] if info.get("license") else None
        if any(x.get("kind") == "nonCommercial" for x in info.get("restrictions") or []):
            front = "non_commercial"
        known = uses - {None}
        if not front or not known:
            put("商用顯示一致", NA, "其中一邊沒有寫")
        elif front == "allowed" and known == {"mixed"}:
            put("商用顯示一致", TODO, "登記簿涵蓋多層，部分來源不可商用；本層要人工確認")
        elif front == "allowed" and "allowed" not in known or front == "non_commercial" and known == {"allowed"}:
            put("商用顯示一致", BAD, f"前端看起來是 {front}，登記簿是 {'／'.join(sorted(known))}")
        else:
            put("商用顯示一致", OK)

        rules = st.get("ironRules") or {}
        put("圖例", *((OK,) if f["legend"] else (NA, "已登記豁免（layerConsistency）")))
        put("資訊卡", *((OK,) if f["popup"] else (NA, "已登記豁免（layerConsistency）")))
        put("透明度", *((OK,) if (st.get("params") or {}).get("opacity") else (NA, "已登記豁免或沒有透明度可調")))
        geo = st.get("geometry") or []
        if (st.get("params") or {}).get("size"):
            put("點位大小", OK)
        elif not geo:
            put("點位大小", TODO, "程式看不出幾何類型")
        elif "point" not in geo:
            put("點位大小", NA, "不是點位")
        elif (st.get("params") or {}).get("lineWidth"):
            put("點位大小", NA, "寬度控制同時調整線與點")
        else:
            put("點位大小", BAD if rules.get("pointSize") is False else TODO, "點位圖層沒有大小控制")
        bad = [m.group(0) for t in [*texts(f["name"]), *texts(info.get("org")), *texts(info.get("license")), *texts(info.get("restrictions"))]
               for m in [INTERNAL.search(re.sub(r"https?://\S+", "", t))] if m]
        put("文案", BAD if bad else OK, "、".join(sorted(set(bad))[:3]))
        paths = sorted(set(assets(f)))
        put("靜態檔", *static_state(paths, listed, known_off, lambda p: (ROOT / "public" / p).exists()))
        b = seen.get(k)
        put("畫面", *((b["結果"], b["說明"] if b["結果"] != OK else "") if b else (TODO,)))
        rows.append([k, f["country"] or "", (f["section"] or {}).get("theme", ""), (f["name"] or {}).get("zh", ""),
                     "是" if f["gated"] else "", "／".join(mine), "／".join(sorted(known)) or "未標",
                     *[r[c] for c, _ in CHECKS]])

    names = [c for c, _ in CHECKS]
    with (out / "layers.csv").open("w", newline="", encoding="utf-8-sig") as fh:
        csv.writer(fh).writerows([["圖層", "國家", "主題", "名稱", "站主限定", "登記資料", "可否商用", *names], *rows])
    with (out / "issues.csv").open("w", newline="", encoding="utf-8-sig") as fh:
        csv.writer(fh).writerows([["圖層", "國家", "名稱", "檢查項", "問題"], *issues])
    corpus = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for d in ("src", "server", "deploy/cloudflare", "supabase", "scripts/preprocess")
                       for p in (ROOT / d).rglob("*") if p.suffix in {".ts", ".tsx", ".mjs", ".js", ".py", ".json", ".yaml"} and "__tests__" not in p.parts)
    lost = orphans(entries, lambda i: L.downstream_ids(entries, i), {f["key"] for f in facts},
                   [e["path"] for e in json.loads(lock)["entries"] if e.get("delivery") == "r2"], corpus)
    with (out / "orphans.csv").open("w", newline="", encoding="utf-8-sig") as fh:
        csv.writer(fh).writerows([["類型", "項目", "說明"], *lost])
    count = {n: collections.Counter(r[7 + i].split("：")[0] for r in rows) for i, n in enumerate(names)}
    (out / "summary.json").write_text(json.dumps({"layers": len(rows), "checks": count, "orphans": collections.Counter(r[0] for r in lost)}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(rows)} 層，不通過 {len(issues)} 項")
    print("孤立候選", dict(collections.Counter(r[0] for r in lost)))
    for n in names:
        c = count[n]
        print(f"  {n}｜" + "　".join(f"{s} {c[s]}" for s in (OK, BAD, NA, TODO)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
