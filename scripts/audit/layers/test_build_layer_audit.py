"""逐層總表與欄位漂移的壞資料案例：python3 scripts/audit/layers/test_build_layer_audit.py"""
import unittest

import build_layer_audit as B
import check_field_drift as D


class Cases(unittest.TestCase):
    def test_internal_text(self):
        for bad in ("LICENSE_UNVERIFIED", "HOLD_GEOMETRY", "unverified：欄位為空", "來源待補", "undefined", "見 docs/x.md"):
            self.assertTrue(B.INTERNAL.search(bad), bad)
        for ok in ("政府資料開放授權條款-第1版", "資料集 a_b_c", "CC BY 4.0"):
            self.assertFalse(B.INTERNAL.search(ok), ok)

    def test_static_files(self):
        known = {"a.pmtiles": "研究層"}
        missing = lambda p: False
        self.assertEqual(B.static_state([], set(), known, missing)[0], B.NA)
        self.assertEqual(B.static_state(["b.json"], {"b.json"}, known, missing)[0], B.OK)
        self.assertEqual(B.static_state(["a.pmtiles"], set(), known, missing)[0], B.NA)
        self.assertEqual(B.static_state(["a.pmtiles", "c.json"], set(), known, missing), (B.BAD, "c.json"))

    def test_orphans(self):
        E = {"a": {"consumers": {"pulse_layers": ["gone"]}}, "b": {}, "c": {"consumers": {"warehouse_tables": ["t"]}}}
        got = B.orphans(E, lambda i: [], {"here"}, ["public/x/used.json", "public/x/lost.pmtiles"], 'url: "./x/used.json"')
        self.assertEqual([r[:2] for r in got], [["登記的圖層不存在", "a"], ["登記了但沒有任何使用者", "b"], ["線上檔案查不到引用", "public/x/lost.pmtiles"]])

    def test_known_list_is_readable(self):
        self.assertTrue(B.not_published())

    def test_assets_skip_templates_and_remote(self):
        f = {"sources": [{"url": "./x/a.json?v=1", "dataUrl": "https://e.org/b.json"}, {"staticAssets": ["/y/{z}.png", "./c.geojson"]}]}
        self.assertEqual(list(B.assets(f)), ["x/a.json", "c.geojson"])


class Drift(unittest.TestCase):
    def test_empty_file(self):
        self.assertEqual(D.judge(["a"], [], 0)[0], "不通過")

    def test_missing_or_renamed_field(self):
        self.assertEqual(D.judge(["有無電梯"], ["有無電梯_1"], 5)[0], "不通過")
        self.assertEqual(D.judge(["a"], ["b"], 5, True)[0], "待查")
        self.assertEqual(D.judge(["a"], ["a", "b"], 5)[0], "通過")

    def test_truncated_geojson(self):
        text = '{"type":"FeatureCollection","features":[{"properties":{"a":1}},{"properties":{"b"'
        self.assertEqual(len(D.features_of(text, False)), 1)
        with self.assertRaises(ValueError):
            D.features_of(text, True)

    def test_not_pmtiles(self):
        with self.assertRaises(ValueError):
            D.pmtiles_fields(b"<html>not found</html>", None)


if __name__ == "__main__":
    unittest.main()
