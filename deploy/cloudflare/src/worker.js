// Mini Taiwan Pulse 測試站 Worker（第 ③ 關）。
// 站台路由的唯一實作（承接原 nginx.conf 的路由，該檔已於 ZB-1 刪除，歷史版本看 git）：網頁走 Workers 靜態資產、圖層大檔走 R2（data.itsmigu.com/site/）、
// 只有 /api 轉到新主機（ORIGIN）；所有圖層檔一律只讀 R2（sync_site_assets.py 每天與每次發版從 S3 補差異），
// 氣候、GFW 由 sync-rotating.mjs 同步到 R2。新主機不供檔，所以檔案路徑絕不轉 ORIGIN（2026-11-06）。
// 註解中的「nginx Lxxx」是 v2.22.1 的 nginx.conf 行號，僅供對照歷史。

import { liveRpc } from './live-rpc.js';

const R2_BASE = 'https://data.itsmigu.com/site';

const HSTS = 'max-age=31536000';
const CSP_MAIN_ENF = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'";
const CSP_MAIN_RO = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https://protomaps.github.io; worker-src 'self' blob:; child-src 'self' blob:; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://protomaps.github.io https://utcmcikhvxnohbxchbrs.supabase.co wss://utcmcikhvxnohbxchbrs.supabase.co https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https://api.anthropic.com https://api.openai.com https://generativelanguage.googleapis.com https://data.itsmigu.com https://earthquakescanada.nrcan.gc.ca https://opendata.wra.gov.tw https://pub-eae6980c040441adbd1eaded2870d3d2.r2.dev; frame-src 'self' https:; media-src 'self' blob: https:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
const CSP_EMBED = "frame-ancestors *; object-src 'none'; base-uri 'self'";
const CSP_STRICT = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const CSP_CARD = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; child-src 'self' blob:; connect-src 'self' https://utcmcikhvxnohbxchbrs.supabase.co https://data.itsmigu.com https://protomaps.github.io https://pub-eae6980c040441adbd1eaded2870d3d2.r2.dev; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const CSP_LAB = "default-src 'self'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://utcmcikhvxnohbxchbrs.supabase.co; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

const SEC = { 'Strict-Transport-Security': HSTS, 'X-Content-Type-Options': 'nosniff' };
const HTML = (csp) => ({ 'Cache-Control': 'no-cache', ...SEC, 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Content-Security-Policy': csp });
const MAIN = { ...HTML(CSP_MAIN_ENF), 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy-Report-Only': CSP_MAIN_RO };

// nginx L7-13 $static_cache_control
const CC_RULES = [
  [/manifest[^/]*\.json$/i, 'public, max-age=300, must-revalidate'],
  [/_current\.[^/]+$/i, 'public, max-age=300, must-revalidate'],
  [/_(19|20)[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])([^0-9/][^/]*)?$/i, 'public, max-age=31536000, immutable'],
  [/\.[0-9a-f]{8,}\.[a-z0-9.]+$/i, 'public, max-age=31536000, immutable'],
];
const ccMap = (p) => (CC_RULES.find(([re]) => re.test(p)) || [, 'public, max-age=86400'])[1];
const CC_1Y = 'public, max-age=31536000, immutable';
// ^~ 純 R2 家族的 Cache-Control（nginx L776-831）：版本化 release 1 年，指標檔短效
const R2_FAMILY = ['jp-heights', 'jp-medical', 'flight-trails'];
const familyCc = (seg, path) => /^\/(jp-heights\/assets|jp-medical\/releases|flight-trails\/releases)\//.test(path) ? CC_1Y : (seg === 'flight-trails' ? 'no-store' : 'public,max-age=60');

// nginx L284-542：先 /data 再 dist
const DATA_THEN_DIST = ['geo', 'h3', 'bus', 'forestry', 'fishery', 'flood', 'urban', 'culture', 'civic_facilities', 'religion', 'funeral', 'welfare', 'hazards', 'indigenous_rural', 'marine', 'environment', 'public_life', 'poi', 'harm_reduction', 'world', 'tourism', 'coverage',
  // CI-4（2026-11-08）：原本只在 dist 的 git 大檔目錄，改成先 R2 再 dist，之後可移出 git
  'finance', 'energy', 'mapchallenge', 'statistics', 'state_assets', 'statistics-accessibility'];
// CI-4：移出 git 的資料檔裡，落在特殊路由的少數檔（.png 副檔名規則、根目錄）也先讀 R2 再退 dist
const LOCKED_DATA_FILES = ['/base_map/hillshade.png', '/station_pillars.json', '/mapchallenge/day08_plan1955.jpg', '/mapchallenge/day17_skyglow_2025.png', '/mapchallenge/day17_ground_radiance_2025.png', '/mapchallenge/day19_potential_iso.png', '/mapchallenge/day19_potential_winter.png', '/mapchallenge/day19_potential_summer.png'];
// 同上，但以目錄計：整個目錄都是 lock 資料檔、檔數多（台灣圖層延伸 B6 月幀年拼圖 .png 共 69 張），不逐檔列
const LOCKED_DATA_DIRS = ['/marine/odb_mhw/', '/marine/crw_heat_stress/'];
// 純 /data（非 ^~），值為固定 Cache-Control，null = map
const DATA_ONLY = { water_resources: null, agriculture: null, business_registry: CC_1Y, industrial_zone: CC_1Y, sports: null, education: null, 'static-rpc': null, medical: null, base_map: null, fire: null, police_justice: null, road: null, rail: null, 'embed-snapshots': CC_1Y, 'embed-rail': CC_1Y,
  // 門牌搜尋公開分片（地址搜尋第二階段，lock 資產、只在 R2）
  'address-index': null };
// ^~ 前綴：不受 L893 副檔名正則影響
const CARET = ['/climate/', '/network_structures/', '/global-maritime/', '/jp-heights/', '/jp-medical/', '/flight-trails/', '/blog/', '/card/', '/lab/', '/assets/', '/api/research/v1/', '/.private-allen'];
const INTERNAL_PAGES = ['/tools/', '/three-showcase', '/statistics-accessibility-review'];
// 短效指標檔：先 R2、再 dist（例如 /public_life/manifest.json 在 dist），都沒有回 404
const SHORT_LIVED = [/manifest[^/]*\.json$/i, /_current\.[^/]+$/i, /^\/jp-heights\/catalog\.json$/];

const MIME = { pmtiles: 'application/vnd.pmtiles', geojson: 'application/geo+json', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', csv: 'text/csv', txt: 'text/plain', bin: 'application/octet-stream', gz: 'application/octet-stream', arrow: 'application/octet-stream', mp4: 'video/mp4' };
const extOf = (p) => (p.match(/\.([A-Za-z0-9]+)$/) || [, ''])[1].toLowerCase();

function withHeaders(res, extra, { status, drop = [] } = {}) {
  const h = new Headers(res.headers);
  for (const k of drop) h.delete(k);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(res.body, { status: status ?? res.status, statusText: res.statusText, headers: h });
}
const notFound = (extra = SEC) => new Response('<html><head><title>404 Not Found</title></head><body><center><h1>404 Not Found</h1></center></body></html>', { status: 404, headers: { 'Content-Type': 'text/html', ...extra } });
// R2 沒有的檔：404，並標 X-Pulse-Src: r2-miss 方便清點（取代切換前的 origin-miss）
const r2Miss = () => notFound({ 'X-Pulse-Src': 'r2-miss' });
const redirect = (loc, status, extra = SEC) => new Response(null, { status, headers: { Location: loc, ...extra } });

// br;q=0 是明確拒收（RFC 9110 §12.5.3）；* 也算，除非 br 自己另外寫了 q
export function acceptsBrotli(header) {
  let star = false;
  for (const part of header.toLowerCase().split(',')) {
    const [name, ...params] = part.split(';').map((x) => x.trim());
    const q = params.find((x) => x.startsWith('q='));
    const ok = !q || Number(q.slice(2)) > 0;
    if (name === 'br') return ok;
    if (name === '*') star = ok;
  }
  return star;
}

// 部署時預先壓好的 js／css（scripts/deploy/precompress-assets.mjs）；沒有 .br 檔或瀏覽器不收 br 就走原檔
async function precompressed(env, req, path) {
  if (!/\.(js|css)$/.test(path) || req.headers.get('range')) return null;
  // Cloudflare 會改寫 Accept-Encoding，瀏覽器原本送的在 cf.clientAcceptEncoding
  if (!acceptsBrotli(req.cf?.clientAcceptEncoding ?? req.headers.get('accept-encoding') ?? '')) return null;
  const u = new URL(req.url); u.pathname = `${path}.br`; u.search = '';
  const r = await env.ASSETS.fetch(new Request(u, { method: req.method, headers: req.headers }));
  if (r.status !== 200 && r.status !== 304) { await r.body?.cancel(); return null; }
  const h = new Headers({ 'Content-Type': path.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8', 'Content-Encoding': 'br', Vary: 'Accept-Encoding', 'Cache-Control': CC_1Y, ...SEC });
  const etag = r.headers.get('etag'); if (etag) h.set('ETag', etag);
  return new Response(r.body, { status: r.status, headers: h, encodeBody: 'manual' });
}

async function asset(env, req, path) {
  const u = new URL(req.url); u.pathname = path; u.search = '';
  const r = await env.ASSETS.fetch(new Request(u, req));
  if (r.status === 404) return null;
  const h = new Headers(r.headers);
  if (!h.get('content-type') && MIME[extOf(path)]) h.set('Content-Type', MIME[extOf(path)]);
  h.set('Accept-Ranges', 'bytes');
  // 靜態資產 binding 不處理 Range → 自己切（PMTiles 必須 206）
  const m = r.status === 200 && (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    const buf = await r.arrayBuffer();
    const size = buf.byteLength;
    let start, end;
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) {
      h.set('Content-Range', `bytes */${size}`); h.delete('content-length');
      return new Response(null, { status: 416, headers: h });
    }
    h.set('Content-Range', `bytes ${start}-${end}/${size}`);
    h.set('Content-Length', String(end - start + 1));
    return new Response(req.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers: h });
  }
  return new Response(r.body, { status: r.status, headers: h });
}

// R2 公開網域（走 Cloudflare 邊緣快取）；保留 Range／條件請求
async function fromR2(req, path, cc) {
  const h = new Headers();
  for (const k of ['range', 'if-none-match', 'if-modified-since', 'if-range']) { const v = req.headers.get(k); if (v) h.set(k, v); }
  const r = await fetch(R2_BASE + path, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: h });
  if (r.status === 404 || r.status === 403) return null;
  const out = new Headers();
  for (const k of ['content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) { const v = r.headers.get(k); if (v) out.set(k, v); }
  out.set('Content-Type', MIME[extOf(path)] || 'application/octet-stream');
  if (cc && r.status < 400) out.set('Cache-Control', cc);
  out.set('X-Pulse-Src', 'r2');
  return new Response(r.body, { status: r.status, headers: out });
}

// 新主機（Cloudflare Tunnel 後的 Caddy）的入口驗證 header：值一律來自 Worker secret
// （wrangler secret put，不寫進 wrangler.jsonc）。瀏覽器送來的同名 header 一律先刪，回應也不帶出。
const ORIGIN_AUTH_HEADERS = [
  ['CF-Access-Client-Id', 'CF_ACCESS_CLIENT_ID'],
  ['CF-Access-Client-Secret', 'CF_ACCESS_CLIENT_SECRET'],
  ['X-Pulse-Origin-Auth', 'PULSE_ORIGIN_SECRET'],
];
const ORIGIN_AUTH_NAMES = ORIGIN_AUTH_HEADERS.map(([name]) => name);

// 轉到 ORIGIN（新主機，只處理 /api）。
export async function fromOrigin(req, env, url, tag = 'origin') {
  const target = new URL(url.pathname + url.search, env.ORIGIN);
  const h = new Headers(req.headers);
  h.delete('host'); h.delete('cookie');
  for (const name of ORIGIN_AUTH_NAMES) h.delete(name);
  for (const [name, key] of ORIGIN_AUTH_HEADERS) if (env[key]) h.set(name, env[key]);
  h.delete('x-real-ip'); h.delete('x-forwarded-for'); // 新主機只信 Worker 設的值
  const ip = req.headers.get('cf-connecting-ip'); if (ip) { h.set('X-Forwarded-For', ip); h.set('X-Real-IP', ip); }
  const init = { method: req.method, headers: h, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(req.method)) { init.body = req.body; init.duplex = 'half'; }
  const r = await fetch(target, init);
  return withHeaders(r, { 'X-Pulse-Src': tag }, { drop: ORIGIN_AUTH_NAMES });
}

// Monitor 的公開來源（MON-FEEDS）：瀏覽器受 CORS 限制不能直連，由 Worker 代取固定網址並在邊緣快取。
// 不收任何參數；上游失敗、轉址、非預期格式一律 502，前端才分得出「讀不到」和「沒有資料」。
// 桃機與水利署擋或慢於境外節點：改由台灣 VM 定時抓好放 R2（data-collectors external/tw_live_archive_vm）。
// 有 maxAgeMin 的檔看 Last-Modified（VM 最後抓成功的時間），超過就當讀不到，不把舊資料當現況。
const MONITOR_FEEDS = {
  taoyuan: { url: 'https://data.itsmigu.com/live/tw/tpe_flights/latest.csv', ttl: 60, maxAgeMin: 20, type: 'text/csv', ok: (s) => s.slice(0, 2000).includes('表訂日期') },
  wateroff: { url: 'https://web.water.gov.tw/wateroffapi/openData/export/json', ttl: 120, type: 'application/json', ok: (s) => s.trimStart().startsWith('[') },
  // Claude 整理的說明（VM 產生、程式檢查後上傳；scripts/monitor-brief）。檔案還沒有時回 502，前端就不顯示
  'ai-brief': { url: 'https://monitor-brief.itsmigu.com/ai-brief.json', ttl: 300, type: 'application/json', ok: (s) => s.includes('"notes"') },
  // 氣象署公開檔（免金鑰）：36 小時縣市預報、測站現況
  forecast: { url: 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Forecast/F-C0032-001.json', ttl: 1800, type: 'application/json', ok: (s) => s.includes('"cwaopendata"') },
  weather: { url: 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0003-001.json', ttl: 600, type: 'application/json', ok: (s) => s.includes('"cwaopendata"') },
  'river-levels': { url: 'https://data.itsmigu.com/live/tw/wra_river_alert_levels/latest.json', ttl: 600, maxAgeMin: 2880, type: 'application/json', ok: (s) => s.trimStart().startsWith('[') },
};
export async function monitorFeed(req, name) {
  const head = { ...SEC, 'Cache-Control': 'no-store' };
  const feed = Object.hasOwn(MONITOR_FEEDS, name) ? MONITOR_FEEDS[name] : null;
  if (!feed) return notFound(head);
  if (req.method !== 'GET') return new Response('Method Not Allowed', { status: 405, headers: { ...head, Allow: 'GET' } });
  // 上游偶爾很快就拒絕海外節點：共 14 秒預算內重試一次；逾時就不再試
  const signal = AbortSignal.timeout(14000);
  // data.itsmigu.com 會把 .csv 在邊緣快取 4 小時（蓋掉物件自己的 60 秒）：快照網址每個 ttl 換一次參數，才讀得到新檔
  const target = feed.maxAgeMin ? `${feed.url}?t=${Math.floor(Date.now() / (feed.ttl * 1000))}` : feed.url;
  for (let attempt = 1; ; attempt++) try {
    const r = await fetch(target, { redirect: 'manual', signal, headers: { 'User-Agent': 'mini-taiwan-pulse-worker/1.0' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200': feed.ttl, '201-599': 0 } } });
    if (r.status !== 200) throw new Error(`upstream ${r.status}`);
    const at = Date.parse(r.headers.get('last-modified') ?? '');
    if (feed.maxAgeMin && !(Date.now() - at <= feed.maxAgeMin * 60000)) throw new Error('stale snapshot');
    const body = await r.text();
    if (!feed.ok(body)) throw new Error('unexpected body');
    return new Response(body, { headers: { ...head, ...(feed.maxAgeMin ? { 'X-Pulse-Fetched-At': new Date(at).toISOString() } : {}), 'Content-Type': `${feed.type}; charset=utf-8`, 'X-Pulse-Src': 'monitor-feed' } });
  } catch (e) {
    if (attempt < 2 && !signal.aborted) continue;
    console.warn('monitor feed failed', name, String(e));
    return new Response('Source unavailable', { status: 502, headers: { ...head, 'Content-Type': 'text/plain' } });
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return notFound(); }

    // L32 dotfile（含 /.well-known、/.private-allen）
    if (path.includes('/.')) return notFound();

    // 內部工具頁（設計系統、3D 元件展示、教育可達性試算）只給本機開發用，正式站一律 404；（原 nginx.conf 也是同規則）
    if (path === '/tools' || INTERNAL_PAGES.some((p) => path.startsWith(p))) return notFound();

    if (path.startsWith('/api/monitor/')) return monitorFeed(req, path.slice('/api/monitor/'.length));

    if (path.startsWith('/api/live-rpc/')) return liveRpc(req, path.slice('/api/live-rpc/'.length), ctx);

    // /api/*：research-gateway 與私有 sidecar 只能轉回正式站
    if (path.startsWith('/api/')) return fromOrigin(req, env, url);

    // HTML 入口（L683-772）
    if (path === '/embed' || path === '/embed.html') {
      const r = await asset(env, req, '/embed.html');
      return r ? withHeaders(r, HTML(CSP_EMBED)) : notFound();
    }
    if (path === '/privacy' || path === '/privacy.html') {
      const r = await asset(env, req, '/privacy.html');
      return r ? withHeaders(r, HTML(CSP_STRICT)) : notFound();
    }
    if (path === '/blog') return redirect('/blog/' + url.search, 301);
    if (path.startsWith('/blog/')) {
      let m;
      if (/^\/blog\/rail\/?$/.test(path)) return redirect('/blog/layers/' + url.search, 301, HTML(CSP_STRICT));
      if ((m = path.match(/^\/blog\/rail\/([a-z0-9-]+)(\/.*)?$/))) return redirect(`/blog/${m[1]}${m[2] || ''}${url.search}`, 301, HTML(CSP_STRICT));
      if (/^\/blog(?:\/[a-z0-9-]+){1,2}$/.test(path)) return redirect(path + '/' + url.search, 301, HTML(CSP_STRICT));
      const r = (await asset(env, req, path)) || (path.endsWith('/') ? await asset(env, req, path + 'index.html') : null);
      return r ? withHeaders(r, HTML(CSP_STRICT)) : notFound(HTML(CSP_STRICT));
    }
    if (path === '/card') return notFound();
    if (path.startsWith('/card/')) {
      const r = await asset(env, req, '/card.html');
      return r ? withHeaders(r, { 'Cache-Control': 'no-store', ...SEC, 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': CSP_CARD }, { status: 200 }) : notFound();
    }
    if (path === '/lab') return redirect('/lab/', 308);
    if (path.startsWith('/lab/')) {
      const r = (path.endsWith('/') ? null : await asset(env, req, path)) || (await asset(env, req, '/lab/index.html'));
      return r ? withHeaders(r, { 'Cache-Control': 'no-store', ...SEC, 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': CSP_LAB }, { status: 200 }) : notFound();
    }
    // AG-10：建置版本檔，前端每 12 分鐘與回到前景時比對；一律 no-cache，發版後舊分頁才看得到新版本
    if (path === '/version.json') {
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': 'no-cache', ...SEC, 'Content-Type': 'application/json' }) : notFound({ 'Cache-Control': 'no-cache' });
    }
    if (path.startsWith('/assets/')) {
      const packed = await precompressed(env, req, path);
      if (packed) return packed;
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': CC_1Y, ...SEC }) : notFound();
    }

    const seg = path.split('/')[1] || '';
    const isCaret = CARET.some((p) => path.startsWith(p));

    // 輪替資料（sync-rotating.mjs 每小時同步到 R2）：L443-489、L586
    if (seg === 'climate') return (await fromR2(req, path, ccMap(path))) || notFound({});
    if (seg === 'global-maritime') {
      const cc = /^\/global-maritime\/gfw-hourly\/(v3-shadow\/|v4\/)?manifest\.json$/.test(path) ? 'public,max-age=60,s-maxage=60,stale-while-revalidate=300'
        : /^\/global-maritime\/gfw-hourly\/(v3-shadow\/|v4\/)?releases\//.test(path) ? 'public,max-age=604800,s-maxage=604800,immutable' : null;
      return (await fromR2(req, path, cc)) || notFound(cc ? { 'Cache-Control': cc } : SEC);
    }

    // 短效指標檔：R2 → dist → 404（不轉 ORIGIN）
    if (SHORT_LIVED.some((re) => re.test(path))) {
      const cc = R2_FAMILY.includes(seg) ? familyCc(seg, path) : ccMap(path);
      const r2 = await fromR2(req, path, cc);
      if (r2) return r2;
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': cc }) : notFound({});
    }

    // ^~ 純 R2 家族（L562、L776-831）
    if (seg === 'network_structures') return (await fromR2(req, path, ccMap(path))) || r2Miss();
    if (R2_FAMILY.includes(seg)) return (await fromR2(req, path, familyCc(seg, path))) || r2Miss();

    // ookla（L277）：CI-4 起與其他 /geo/ 檔相同，先 R2 再 dist（內容由 deploy/public-assets.lock.json 的 sha256 把關）

    if (LOCKED_DATA_FILES.includes(path) || LOCKED_DATA_DIRS.some((d) => path.startsWith(d))) {
      const r2 = await fromR2(req, path, ccMap(path));
      if (r2) return r2;
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': ccMap(path) }) : notFound({});
    }

    // L893 靜態副檔名正則：非 ^~ 路徑一律從 dist 供檔、7 天 immutable
    if (!isCaret && /\.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$/i.test(path)) {
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': 'public, max-age=604800, immutable', ...SEC }) : notFound();
    }

    // 先 R2 再 dist（L284-542）
    if (DATA_THEN_DIST.includes(seg)) {
      const r2 = await fromR2(req, path, ccMap(path));
      if (r2) return r2;
      const r = await asset(env, req, path);
      return r ? withHeaders(r, { 'Cache-Control': ccMap(path) }) : notFound({});
    }
    // 純 R2（L319-673）：R2 沒有就 404（nginx 原本也是 /data 沒有就 404）
    if (seg in DATA_ONLY) {
      return (await fromR2(req, path, DATA_ONLY[seg] || ccMap(path))) || r2Miss();
    }

    // location /（L843）：dist → 目錄 index → SPA fallback（有副檔名回 404）
    const r = (await asset(env, req, path)) || (path.endsWith('/') ? await asset(env, req, path + 'index.html') : null);
    if (r) return withHeaders(r, MAIN);
    if (/\.[A-Za-z0-9]+$/.test(path)) return notFound();
    const idx = await asset(env, req, '/index.html');
    return withHeaders(idx, MAIN, { status: 200 });
  },
};
