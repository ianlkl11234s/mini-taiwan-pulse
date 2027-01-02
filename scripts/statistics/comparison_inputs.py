"""比較統計的固定來源：網址與 SHA-256 都登記在這裡，缺檔時從登記的網址補，內容不符就停。

檔案放在 `scripts/statistics/.cache/`（不進版控），要換位置用 `--data-root`。
行政區對照檔在 taipei-gis-analytics，位置用環境變數 `GIS_ANALYTICS_ROOT` 或 `--crosswalk` 指定。
"""
import hashlib
import os
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen

CDN = 'https://data.itsmigu.com/statistics/v1/'
DATA_ROOT = Path(__file__).resolve().parent / '.cache'
ANALYTICS_ROOT = Path(os.environ.get('GIS_ANALYTICS_ROOT', '/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/taipei-gis-analytics'))
CROSSWALK = ANALYTICS_ROOT / 'data/processed/demographics/township_boundary/township_boundary_20260626.geojson'

_MOI = 'https://opdadm.moi.gov.tw/api/v1/no-auth/resource/api/dataset/'
_MANIFEST_SHA = 'd8aefb0375568a57126283e7fbd3901ee0c46cbb25c68af2c12647a14d35165a'
SOURCES = {
    # 比較統計的分子來自這一版（2026-09-16）公開清單；換版會讓結果和線上對不起來
    'manifest': {'file': 'source-manifest.json', 'url': f'{CDN}manifests/{_MANIFEST_SHA}.json', 'sha256': _MANIFEST_SHA},
    # 警政署 114 年 A1／A2 事故（data.gov.tw 177136）；analytics 已登記同一份，有就直接用
    'accidents': {'file': '177136-114.zip', 'local': ANALYTICS_ROOT / 'data/raw/transportation/npa_a1_accident_county_177136/177136-114.zip',
                  'url': _MOI + 'FCD9C2D4-CB71-4EAA-AA4C-B088E5FE3157/resource/EF9B9192-7E4D-4E48-BF8A-AA3D4B298788/download',
                  'sha256': '2a8e32266708fba9bd9764cefc07717ded978f65bae834c3b6795a992d04fbc7'},
    # 戶政司 114 年各鄉鎮市區人口密度（data.gov.tw 8410，政府資料開放授權條款第 1 版）；檔案小，直接放在版控
    'density': {'file': 'township_density_114.csv', 'local': Path(__file__).resolve().parent / 'sources/township_density_114.csv',
                'url': _MOI + 'D1450798-F85B-4063-9761-A24B8929A684/resource/B7938B44-1E42-4ED2-A980-31629877B152/download',
                'sha256': '8706fcc4c70a6315d26b3e18aa4ac04fe1691ff844d53265881e494761ea6bd0'},
}


def sha256(path):
    digest = hashlib.sha256()
    with Path(path).open('rb') as file:
        for block in iter(lambda: file.read(1 << 20), b''):
            digest.update(block)
    return digest.hexdigest()


def _download(url, path, expected, label):
    path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(3):  # 官方站傳大檔偶爾中途斷線
        try:
            with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=300) as response:
                raw = response.read()
            break
        except (OSError, HTTPException) as error:
            if attempt == 2:
                raise FileNotFoundError(f'缺少{label}：{path} 不存在，從 {url} 下載也失敗（{error}）') from error
    got = hashlib.sha256(raw).hexdigest()
    if got != expected:
        raise ValueError(f'{label}和登記的版本不同：{url}\n登記 {expected}\n下載 {got}')
    path.write_bytes(raw)
    return path


def source(name, root=DATA_ROOT):
    """回傳登記來源的本機路徑；沒有就下載。內容和登記的 SHA-256 不同一律停下，不拿別版資料頂替。"""
    spec = SOURCES[name]
    path = Path(root) / spec['file']
    if not path.exists() and spec.get('local') and spec['local'].exists():
        path = spec['local']
    if not path.exists():
        return _download(spec['url'], path, spec['sha256'], f'來源 {name}')
    got = sha256(path)
    if got != spec['sha256']:
        raise ValueError(f'來源 {name} 和登記的版本不同：{path}\n登記 {spec["sha256"]}\n目前 {got}')
    return path


def artifact_path(selector, root=DATA_ROOT):
    """公開 CDN 上的分子檔（檔名就是內容雜湊），沒有就下載。"""
    ref = selector['artifact']
    path = Path(root) / ref['path']
    return path if path.exists() else _download(CDN + ref['path'], path, ref['sha256'], '分子檔')


def require(path, label):
    if not Path(path).exists():
        raise FileNotFoundError(f'缺少{label}：{path}')
    return Path(path)


def add_arguments(parser):
    parser.add_argument('--data-root', type=Path, default=DATA_ROOT, help='來源與產出的資料夾')
    parser.add_argument('--crosswalk', type=Path, default=CROSSWALK, help='鄉鎮市區邊界 GeoJSON（取行政區代碼）')
