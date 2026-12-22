#!/usr/bin/env python3
"""欄位漂移：前端畫圖用到的欄位，線上檔案裡還有沒有。只讀公開檔案，約 1 分鐘。

  npx vite-node scripts/audit/layers/dump-used-fields.ts <fields.json>
  python3 scripts/audit/layers/check_field_drift.py --fields <fields.json> --out <field_drift.csv>

向量磚讀檔頭的欄位清單（不下載圖磚）；GeoJSON 小於 --max-mb 的整檔讀，較大的只讀開頭（標「抽樣」）。
結果四種：通過、不通過（檔案是空的、欄位不見、讀不到）、待查（只有部分物件有欄位或只抽樣）、不適用。
"""
import argparse
import concurrent.futures as cf
import csv
import gzip
import json
import sys
import urllib.request

from build_layer_audit import not_published

BASE = "https://data.itsmigu.com/site/"
KNOWN = not_published()
UA = {"User-Agent": "Mozilla/5.0 layer-audit"}


def fetch(url, start=None, end=None):
    h = dict(UA)
    if start is not None:
        h["Range"] = f"bytes={start}-{end}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=25) as r:
        return r.read(), r.headers


def pmtiles_fields(head, more):
    """{source-layer: 欄位集合}。head＝檔案開頭；more(offset, length) 取其餘。"""
    if head[:7] != b"PMTiles":
        raise ValueError("不是 PMTiles")
    off, length = (int.from_bytes(head[i:i + 8], "little") for i in (24, 32))
    raw = head[off:off + length] if off + length <= len(head) else more(off, length)
    if head[97] == 2:
        raw = gzip.decompress(raw)
    return {v["id"]: set(v.get("fields") or {}) for v in json.loads(raw).get("vector_layers") or []}


def features_of(text, whole):
    """整檔直接解析；只有開頭時逐筆解到斷掉為止。"""
    if whole:
        return json.loads(text).get("features") or []
    i = text.find("[", text.find('"features"'))
    dec, out = json.JSONDecoder(), []
    if i < 0:
        return out
    i += 1
    while True:
        while i < len(text) and text[i] in " \r\n\t,":
            i += 1
        try:
            o, i = dec.raw_decode(text, i)
        except ValueError:
            return out
        out.append(o)


def judge(used, present, n=None, sampled=False):
    """present：欄位集合。n：物件數（向量磚不知道時為 None）。"""
    if n == 0:
        return "不通過", "檔案沒有任何物件"
    gone = sorted(set(used) - set(present))
    if not gone:
        return "通過", ""
    if gone == ["name"]:
        return "待查", "檔案沒有 name，共用點位樣式不會有文字標籤"
    why = "檔案沒有欄位 " + "、".join(gone[:6])
    return ("待查", why + "（只抽樣開頭）") if sampled else ("不通過", why)


def check(row, max_bytes):
    url = row["url"]
    if not url or url.startswith("http") or "_empty" in url or "{" in url:
        return "不適用", "沒有固定的站內檔案"
    path = url.lstrip("./").split("?")[0]
    if path in KNOWN:
        return "不適用", f"刻意不上線：{KNOWN[path]}"
    u = BASE + path
    try:
        if row["pmtiles"]:
            head, _ = fetch(u, 0, 65535)
            layers = pmtiles_fields(head, lambda o, n: fetch(u, o, o + n - 1)[0])
            if not layers:
                return "不適用", "點陣圖磚，沒有欄位"
            want = row["sourceLayer"]
            if want and want not in layers:
                return "不通過", f"檔案沒有圖層 {want}，只有 {'、'.join(sorted(layers)[:4])}"
            return judge(row["fields"], layers[want] if want else set().union(*layers.values()))
        body, h = fetch(u, 0, max_bytes - 1)
        total = int((h.get("Content-Range") or "/0").split("/")[-1] or 0)
        whole = not total or total <= len(body)
        fs = features_of(body.decode("utf-8", "ignore"), whole)
        return judge(row["fields"], {k for f in fs for k in (f.get("properties") or {})}, len(fs), not whole)
    except Exception as e:  # noqa: BLE001  每一筆各自記錯，不中斷
        return "不通過", f"讀不到：{type(e).__name__} {str(e)[:60]}"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--fields", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-mb", type=float, default=3)
    a = ap.parse_args()
    rows = json.load(open(a.fields, encoding="utf-8"))
    with cf.ThreadPoolExecutor(12) as ex:
        res = list(ex.map(lambda r: check(r, int(a.max_mb * 1e6)), rows))
    with open(a.out, "w", newline="", encoding="utf-8-sig") as fh:
        csv.writer(fh).writerows([["圖層", "檔案", "用到的欄位數", "結果", "說明"],
                                  *[[r["id"], r["url"], len(r["fields"]), *x] for r, x in zip(rows, res)]])
    for s in ("通過", "不通過", "待查", "不適用"):
        print(s, sum(x[0] == s for x in res))
    return 0


if __name__ == "__main__":
    sys.exit(main())
