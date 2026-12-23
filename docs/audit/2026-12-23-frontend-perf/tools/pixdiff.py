"""pixdiff.py <截圖資料夾> <場景…>：同版本之間 vs 不同版本之間的像素差，看差異是不是自然波動。只讀。"""
import itertools, sys
from PIL import Image, ImageChops
d, scen = sys.argv[1], sys.argv[2:]
V = ("base", "combo2")
for s in scen:
    im = {(v, i): Image.open(f"{d}/{v}-{s}-{i}.png").convert("RGB") for v in V for i in (1, 2, 3)}
    out = {"同版本": [], "跨版本": []}
    for a, b in itertools.combinations(im, 2):
        x = ImageChops.difference(im[a], im[b]).convert("L")
        h = x.histogram()
        out["同版本" if a[0] == b[0] else "跨版本"].append((sum(h[9:]), max(i for i, n in enumerate(h) if n), f"{a[0][0]}{a[1]}-{b[0][0]}{b[1]}"))
    for k, v in out.items():
        print(s, k, sorted(v))
