"""減害服務 public 資產的交付契約（2026-10-06 第二批起含 PMTiles）。

資料檔已移出 git（CI-4），由 deploy/public-assets.lock.json 記錄、R2 供應；Worker（deploy/cloudflare/src/worker.js）
先讀 R2 再 fallback dist，pull 端整夾 sync 保留同構。upload 腳本不逐檔列這個資料夾，由 lock 那一段統一上傳。
"""
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
PMTILES = "public/harm_reduction/dui_crash_points_lt2.pmtiles"


def test_harm_reduction_asset_transport_contract() -> None:
    pull = (ROOT / "scripts/deploy/pull-deploy-assets.sh").read_text()
    upload = (ROOT / "scripts/deploy/upload-deploy-assets.sh").read_text()
    worker = (ROOT / "deploy/cloudflare/src/worker.js").read_text()

    then_dist = worker[worker.index("const DATA_THEN_DIST = ["):]
    then_dist = then_dist[: then_dist.index("];")]
    assert "'harm_reduction'" in then_dist
    assert 'aws s3 sync "$S3/harm_reduction/" "$DATA_DIR/harm_reduction/"' in pull
    assert "public/harm_reduction/" not in upload


def test_harm_reduction_pmtiles_is_delivered_by_lock() -> None:
    lock = json.loads((ROOT / "deploy/public-assets.lock.json").read_text(encoding="utf-8"))
    entry = next((item for item in lock["entries"] if item["path"] == PMTILES), None)
    assert entry and entry["delivery"] == "r2", f"{PMTILES} 不在 lock，正式站會缺檔"
    assert entry["bytes"] < 20 * 1024 * 1024
