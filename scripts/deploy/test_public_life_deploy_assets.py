from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_public_life_asset_transport_contract() -> None:
    upload = (ROOT / "scripts/deploy/upload-deploy-assets.sh").read_text()
    pull = (ROOT / "scripts/deploy/pull-deploy-assets.sh").read_text()
    worker = (ROOT / "deploy/cloudflare/src/worker.js").read_text()

    assert "public/public_life/*.geojson" in upload
    assert "public/public_life/*.pmtiles" in upload
    assert 'deploy-assets/public_life/' not in upload  # prefix is composed from variables
    assert '$PREFIX/public_life/$name' in upload
    assert 'aws s3 sync "$S3/public_life/" "$DATA_DIR/public_life/"' in pull
    fire_sync = next(line for line in pull.splitlines() if '"$DATA_DIR/fire/"' in line)
    assert '--exclude "public_life/*"' in fire_sync
    then_dist = worker[worker.index("const DATA_THEN_DIST = ["):]
    then_dist = then_dist[: then_dist.index("];")]
    assert "'public_life'" in then_dist
