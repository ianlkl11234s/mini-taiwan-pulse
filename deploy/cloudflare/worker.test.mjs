// node --test deploy/cloudflare/worker.test.mjs
// fromOrigin()：新主機入口驗證 header（Access service token＋X-Pulse-Origin-Auth）只來自 Worker env。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromOrigin } from './src/worker.js';

const FORGED = {
  'CF-Access-Client-Id': 'forged-id',
  'CF-Access-Client-Secret': 'forged-secret',
  'X-Pulse-Origin-Auth': 'forged-auth',
  'X-Real-IP': '6.6.6.6',
  'X-Forwarded-For': '6.6.6.6',
  Cookie: 'session=abc',
  'CF-Connecting-IP': '203.0.113.7',
  Range: 'bytes=0-15',
};

async function call(env, { method = 'GET', originHeaders = {} } = {}) {
  const seen = {};
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    seen.target = String(target);
    seen.headers = init.headers;
    return new Response('ok', { status: 200, headers: originHeaders });
  };
  try {
    const url = new URL('https://pulse.example/api/private-research/coral?x=1');
    const req = new Request(url, { method, headers: FORGED });
    const res = await fromOrigin(req, { ORIGIN: 'https://origin.example', ...env }, url);
    return { seen, res };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test('env 沒設：不帶任何入口驗證 header，偽造版本被刪掉', async () => {
  const { seen, res } = await call({});
  assert.equal(seen.target, 'https://origin.example/api/private-research/coral?x=1');
  for (const k of ['cf-access-client-id', 'cf-access-client-secret', 'x-pulse-origin-auth', 'cookie']) {
    assert.equal(seen.headers.get(k), null, k);
  }
  assert.equal(seen.headers.get('range'), 'bytes=0-15');
  assert.equal(res.headers.get('x-pulse-src'), 'origin');
});

test('X-Real-IP／X-Forwarded-For 一律用 CF-Connecting-IP 覆寫', async () => {
  const { seen } = await call({});
  assert.equal(seen.headers.get('x-real-ip'), '203.0.113.7');
  assert.equal(seen.headers.get('x-forwarded-for'), '203.0.113.7');
});

test('env 有設：以 env 值覆寫，不沿用瀏覽器送來的值', async () => {
  const { seen } = await call({ CF_ACCESS_CLIENT_ID: 'id.access', CF_ACCESS_CLIENT_SECRET: 'sec', PULSE_ORIGIN_SECRET: 'shared' });
  assert.equal(seen.headers.get('cf-access-client-id'), 'id.access');
  assert.equal(seen.headers.get('cf-access-client-secret'), 'sec');
  assert.equal(seen.headers.get('x-pulse-origin-auth'), 'shared');
});

test('只設 PULSE_ORIGIN_SECRET 時，Access header 仍不帶偽造值', async () => {
  const { seen } = await call({ PULSE_ORIGIN_SECRET: 'shared' });
  assert.equal(seen.headers.get('x-pulse-origin-auth'), 'shared');
  assert.equal(seen.headers.get('cf-access-client-id'), null);
  assert.equal(seen.headers.get('cf-access-client-secret'), null);
});

test('回應不帶出入口驗證 header', async () => {
  const { res } = await call(
    { CF_ACCESS_CLIENT_ID: 'id.access', CF_ACCESS_CLIENT_SECRET: 'sec', PULSE_ORIGIN_SECRET: 'shared' },
    { originHeaders: { 'CF-Access-Client-Id': 'id.access', 'CF-Access-Client-Secret': 'sec', 'X-Pulse-Origin-Auth': 'shared', 'Content-Type': 'text/plain' } },
  );
  for (const k of ['cf-access-client-id', 'cf-access-client-secret', 'x-pulse-origin-auth']) assert.equal(res.headers.get(k), null, k);
  assert.equal(res.headers.get('content-type'), 'text/plain');
  assert.equal(await res.text(), 'ok');
});

// 路由：只有 /api 轉 ORIGIN；檔案路徑 R2 → dist → 404，絕不轉新主機（新主機只處理 /api，2026-11-06）
import worker from './src/worker.js';

async function route(path, { r2 = {}, dist = {} } = {}) {
  const hits = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const t = String(target);
    hits.push(t);
    const m = t.match(/^https:\/\/data\.itsmigu\.com\/site(\/.*)$/);
    if (m && r2[m[1]]) return new Response(r2[m[1]], { status: 200 });
    if (m) return new Response('nf', { status: 404 });
    return new Response('origin', { status: 200 });
  };
  const env = {
    ORIGIN: 'https://origin.example',
    ASSETS: { fetch: async (req) => {
      const p = new URL(req.url).pathname;
      return dist[p] ? new Response(dist[p], { status: 200 }) : new Response('nf', { status: 404 });
    } },
  };
  try {
    const res = await worker.fetch(new Request('https://pulse.example' + path), env);
    return { res, hits, toOrigin: hits.some((h) => h.startsWith('https://origin.example')) };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test('短效指標檔：R2 有就從 R2 回', async () => {
  const { res, toOrigin } = await route('/jp-heights/catalog.json', { r2: { '/jp-heights/catalog.json': '{}' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-pulse-src'), 'r2');
  assert.equal(res.headers.get('cache-control'), 'public,max-age=60');
  assert.equal(toOrigin, false);
});

test('門牌搜尋分片只讀 R2：/address-index/v1/t/63000-1.json', async () => {
  const p = '/address-index/v1/t/63000-1.json';
  const { res, toOrigin } = await route(p, { r2: { [p]: '{}' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-pulse-src'), 'r2');
  assert.equal(toOrigin, false);
});

test('短效指標檔：R2 沒有就讀 dist（/public_life/manifest.json）', async () => {
  const { res, toOrigin } = await route('/public_life/manifest.json', { dist: { '/public_life/manifest.json': '{}' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=300, must-revalidate');
  assert.equal(toOrigin, false);
});

test('短效指標檔：R2、dist 都沒有回 404，不轉 ORIGIN', async () => {
  const { res, toOrigin } = await route('/embed-rail/rail-manifest.json');
  assert.equal(res.status, 404);
  assert.equal(toOrigin, false);
});

for (const p of ['/medical/x.pmtiles', '/address-index/v1/t/63000-1.json', '/network_structures/a.pmtiles', '/jp-medical/releases/a.json', '/flight-trails/releases/a.bin']) {
  test(`R2 沒有的檔回 404 並標 r2-miss，不轉 ORIGIN：${p}`, async () => {
    const { res, toOrigin } = await route(p);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('x-pulse-src'), 'r2-miss');
    assert.equal(toOrigin, false);
  });
}

// CI-4：git 大檔目錄與 ookla 改成先 R2 再 dist（之後才能移出 git）；B2 起 .png 副檔名規則與根目錄的 lock 資料檔（LOCKED_DATA_FILES）也先 R2
for (const p of ['/geo/ookla_tw_z14.pmtiles', '/world/a.pmtiles', '/finance/a.pmtiles', '/energy/a.pmtiles', '/mapchallenge/a.geojson', '/mapchallenge/a.pmtiles', '/statistics/a.geojson', '/state_assets/a.geojson', '/bus/a_bus_routes.json', '/statistics-accessibility/a.geojson', '/base_map/hillshade.png', '/station_pillars.json', '/mapchallenge/day08_plan1955.jpg', '/mapchallenge/day17_skyglow_2025.png', '/mapchallenge/day17_ground_radiance_2025.png', '/mapchallenge/day19_potential_iso.png', '/mapchallenge/day19_potential_winter.png', '/mapchallenge/day19_potential_summer.png', '/marine/odb_mhw/odb_mhw_2024_v1.png', '/marine/crw_heat_stress/crw_heat_stress_2024_v1.png']) {
  test(`先 R2 再 dist：${p}`, async () => {
    const fromR2 = await route(p, { r2: { [p]: 'r2' }, dist: { [p]: 'dist' } });
    assert.equal(fromR2.res.headers.get('x-pulse-src'), 'r2');
    assert.equal(await fromR2.res.text(), 'r2');
    const fromDist = await route(p, { dist: { [p]: 'dist' } });
    assert.equal(fromDist.res.status, 200);
    assert.equal(await fromDist.res.text(), 'dist');
    assert.equal(fromDist.toOrigin, false);
  });
}

test('/version.json 從 dist 回、no-cache，不轉 ORIGIN', async () => {
  const { res, toOrigin } = await route('/version.json', { dist: { '/version.json': '{"version":"1.0.0","build":"abc"}' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-cache');
  assert.equal(res.headers.get('content-type'), 'application/json');
  assert.equal(toOrigin, false);
});

test('/version.json 不存在回 404（不落到 SPA index.html）', async () => {
  const { res, toOrigin } = await route('/version.json', { dist: { '/index.html': '<html></html>' } });
  assert.equal(res.status, 404);
  assert.equal(toOrigin, false);
});

test('/api 仍轉 ORIGIN', async () => {
  const { res, toOrigin } = await route('/api/research/v1/health');
  assert.equal(toOrigin, true);
  assert.equal(res.headers.get('x-pulse-src'), 'origin');
});

test('flight-trails 指標檔維持 no-store', async () => {
  const { res } = await route('/flight-trails/manifest.json', { r2: { '/flight-trails/manifest.json': '{}' } });
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

// 內部工具頁正式站不公開：dist 裡有檔也要 404（原 nginx.conf 同規則，已於 ZB-1 刪除）
for (const p of ['/tools', '/tools/', '/tools/design-system.html', '/three-showcase.html', '/statistics-accessibility-review.html']) {
  test(`內部工具頁回 404：${p}`, async () => {
    const { res, hits } = await route(p, { dist: { [p]: 'x', '/index.html': '<html></html>' } });
    assert.equal(res.status, 404);
    assert.equal(hits.length, 0);
  });
}

// ── ZB-1：nginx.conf 退役後，安全標頭／快取政策／SPA fallback／blog 轉址的契約改由 Worker 守（原 nginx*.test.ts 的等價斷言）──
const HSTS_VALUE = 'max-age=31536000'; // 不帶 includeSubDomains／preload（itsmigu.com 底下還有其他子網域）
const MUTABLE = 'public, max-age=300, must-revalidate';
const IMMUTABLE = 'public, max-age=31536000, immutable';
const ONE_DAY = 'public, max-age=86400';
const SWR = 'public,max-age=60,s-maxage=60,stale-while-revalidate=300';
const hdr = (res, k) => res.headers.get(k);

test('主站 /：只允許同源嵌入，並強制 object-src／base-uri；HSTS 不帶 includeSubDomains', async () => {
  for (const p of ['/', '/about', '/map/taiwan']) {
    const { res } = await route(p, { dist: { '/index.html': '<html></html>' } });
    assert.equal(res.status, 200, p);
    assert.equal(hdr(res, 'x-frame-options'), 'SAMEORIGIN', p);
    assert.equal(hdr(res, 'content-security-policy'), "frame-ancestors 'self'; object-src 'none'; base-uri 'self'", p);
    assert.equal(hdr(res, 'strict-transport-security'), HSTS_VALUE, p);
    assert.equal(hdr(res, 'cache-control'), 'no-cache', p);
    assert.ok(!hdr(res, 'content-security-policy').includes('frame-ancestors *'), p);
  }
});

test('/embed 與 /embed.html：可被任意網站嵌入，不送 X-Frame-Options', async () => {
  for (const p of ['/embed', '/embed.html']) {
    const { res } = await route(p, { dist: { '/embed.html': '<html></html>' } });
    assert.equal(res.status, 200, p);
    assert.equal(hdr(res, 'content-security-policy'), "frame-ancestors *; object-src 'none'; base-uri 'self'", p);
    assert.equal(hdr(res, 'x-frame-options'), null, p);
    assert.equal(hdr(res, 'strict-transport-security'), HSTS_VALUE, p);
  }
});

test('/privacy 與 /privacy.html：不給 iframe、每次 revalidate、可被收錄', async () => {
  for (const p of ['/privacy', '/privacy.html']) {
    const { res } = await route(p, { dist: { '/privacy.html': '<html></html>' } });
    assert.equal(res.status, 200, p);
    assert.match(hdr(res, 'content-security-policy'), /frame-ancestors 'none'/, p);
    assert.equal(hdr(res, 'cache-control'), 'no-cache', p);
    assert.equal(hdr(res, 'x-content-type-options'), 'nosniff', p);
    assert.equal(hdr(res, 'strict-transport-security'), HSTS_VALUE, p);
    assert.equal(hdr(res, 'x-robots-tag'), null, p);
  }
});

test('/card/<slug> 回 card.html：不給 iframe、不快取、不收錄、CSP 只開必要來源；/card 本身 404', async () => {
  const { res } = await route('/card/abc', { dist: { '/card.html': '<html></html>' } });
  assert.equal(res.status, 200);
  const csp = hdr(res, 'content-security-policy');
  assert.match(csp, /frame-ancestors 'none'/);
  assert.ok(!csp.includes('frame-ancestors *'));
  assert.equal(hdr(res, 'cache-control'), 'no-store');
  assert.equal(hdr(res, 'x-robots-tag'), 'noindex');
  assert.equal(hdr(res, 'x-content-type-options'), 'nosniff');
  for (const host of ['https://utcmcikhvxnohbxchbrs.supabase.co', 'https://data.itsmigu.com', 'https://protomaps.github.io']) assert.ok(csp.includes(host), host);
  const bare = await route('/card', { dist: { '/card.html': '<html></html>' } });
  assert.equal(bare.res.status, 404);
});

test('dotfile 一律 404，不回 SPA index.html', async () => {
  for (const p of ['/.well-known/x', '/.git/config', '/geo/.hidden.json']) {
    const { res, hits } = await route(p, { dist: { [p]: 'x', '/index.html': '<html></html>' } });
    assert.equal(res.status, 404, p);
    assert.equal(hits.length, 0, p);
  }
});

test('/assets/ 一年 immutable', async () => {
  const { res } = await route('/assets/main-abc123.js', { dist: { '/assets/main-abc123.js': 'x' } });
  assert.equal(res.status, 200);
  assert.equal(hdr(res, 'cache-control'), IMMUTABLE);
});

// 靜態資料快取政策（原 nginx map $uri $static_cache_control）：manifest／_current 指標短快取、帶日期或內容雜湊檔名 immutable、其餘一天
for (const [p, expected] of [
  ['/world/jp_accommodation_density_450m_20260910.pmtiles', IMMUTABLE],
  ['/network_structures/official_bridges_hsinchu_20260924.pmtiles', IMMUTABLE],
  ['/embed-rail/rail_slim.0a1b2c3d4e.json.gz', IMMUTABLE],
  ['/public_life/manifest.json', MUTABLE],
  ['/police_justice/speed_zone_segments/_manifest.json', MUTABLE],
  ['/world/jp_world_heritage_unesco_current.geojson', MUTABLE],
  ['/x/manifest_20260101.json', MUTABLE], // 指標規則優先於日期規則
  ['/world/jp_railways.pmtiles', ONE_DAY],
  ['/world/jp_wildlife_protection_moe_202504.pmtiles', ONE_DAY],
  ['/geo/h3_8a2a1072b59ffff.json', ONE_DAY],
]) {
  test(`快取政策：${p} → ${expected}`, async () => {
    const { res } = await route(p, { r2: { [p]: 'x' }, dist: { [p]: 'x' } });
    assert.equal(res.status, 200);
    assert.equal(hdr(res, 'cache-control'), expected);
  });
}

// SPA fallback 不產生 soft-404（SEO-3）：無副檔名 → index.html 200；有副檔名找不到 → 404
test('SPA fallback：缺的檔（有副檔名）回 404，路由（無副檔名）回 index.html 200', async () => {
  const dist = { '/index.html': '<html></html>' };
  for (const missing of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/foo.png', '/a/b.geojson']) {
    const { res } = await route(missing, { dist });
    assert.equal(res.status, 404, missing);
  }
  for (const spa of ['/', '/about', '/map/taiwan', '/some-route']) {
    const { res } = await route(spa, { dist });
    assert.equal(res.status, 200, spa);
  }
});

test('/blog：無斜線 301、舊 /blog/rail/… 301 到新網址、缺頁 404、安全標頭 script-src 只開 self', async () => {
  const loc = async (p) => { const { res } = await route(p); return [res.status, hdr(res, 'location')]; };
  assert.deepEqual(await loc('/blog'), [301, '/blog/']);
  assert.deepEqual(await loc('/blog/foo'), [301, '/blog/foo/']);
  assert.deepEqual(await loc('/blog/layers/bar'), [301, '/blog/layers/bar/']);
  assert.deepEqual(await loc('/blog/rail'), [301, '/blog/layers/']);
  assert.deepEqual(await loc('/blog/rail/foo'), [301, '/blog/foo']);
  const ok = await route('/blog/foo/', { dist: { '/blog/foo/index.html': '<html></html>' } });
  assert.equal(ok.res.status, 200);
  const csp = hdr(ok.res, 'content-security-policy');
  assert.match(csp, /script-src 'self';/);
  assert.equal(hdr(ok.res, 'cache-control'), 'no-cache');
  assert.equal(hdr(ok.res, 'x-content-type-options'), 'nosniff');
  assert.equal(hdr(ok.res, 'strict-transport-security'), HSTS_VALUE);
  const miss = await route('/blog/nope/');
  assert.equal(miss.res.status, 404);
});

// R2 純供應家族與 GFW 的 Cache-Control（原 deployContract 對 nginx location 的斷言）
for (const [p, expected] of [
  ['/jp-heights/assets/a.bin', IMMUTABLE],
  ['/jp-medical/releases/a.json', IMMUTABLE],
  ['/flight-trails/releases/20260918-v1/a.geojson', IMMUTABLE],
  ['/global-maritime/gfw-hourly/manifest.json', SWR],
  ['/global-maritime/gfw-hourly/v3-shadow/manifest.json', SWR],
  ['/global-maritime/gfw-hourly/v4/manifest.json', SWR],
  ['/global-maritime/gfw-hourly/releases/r1/a.bin', 'public,max-age=604800,s-maxage=604800,immutable'],
  ['/global-maritime/gfw-hourly/v3-shadow/releases/r1/a.bin', 'public,max-age=604800,s-maxage=604800,immutable'],
  ['/global-maritime/gfw-hourly/v4/releases/r1/a.bin', 'public,max-age=604800,s-maxage=604800,immutable'],
]) {
  test(`R2 供應的 Cache-Control：${p}`, async () => {
    const { res, toOrigin } = await route(p, { r2: { [p]: 'x' } });
    assert.equal(res.status, 200);
    assert.equal(hdr(res, 'cache-control'), expected);
    assert.equal(toOrigin, false);
  });
}

async function feed(name, upstream, method = 'GET') {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (u, init) => { calls.push([String(u), init]); return upstream(); };
  try {
    const res = await worker.fetch(new Request(`https://pulse.example/api/monitor/${name}?url=https://evil.example`, { method }), {});
    return { res, calls };
  } finally { globalThis.fetch = real; }
}

test('Monitor 公開來源：只抓固定網址，不帶使用者參數', async () => {
  const { res, calls } = await feed('wateroff', () => new Response('[{"案件編號":"1"}]'));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '[{"案件編號":"1"}]');
  assert.deepEqual(calls.map(([u]) => u), ['https://web.water.gov.tw/wateroffapi/openData/export/json']);
  assert.equal(calls[0][1].redirect, 'manual');
});

test('Monitor 公開來源：空清單是正常結果，不算失敗', async () => {
  const { res } = await feed('wateroff', () => new Response('[]'));
  assert.equal(res.status, 200);
});

test('Monitor 公開來源：上游錯誤、轉址、攔截頁、斷線都回 502', async () => {
  const bad = [() => new Response('x', { status: 503 }), () => new Response(null, { status: 302, headers: { Location: 'https://evil.example' } }), () => new Response('<html>blocked</html>'), () => { throw new Error('timeout'); }];
  for (const name of ['taoyuan', 'wateroff', 'river-levels', 'forecast', 'weather', 'ai-brief']) for (const up of bad) assert.equal((await feed(name, up)).res.status, 502, name);
});

test('Monitor 公開來源：未知名稱 404、非 GET 405，都不連上游', async () => {
  for (const [name, method, status] of [['nope', 'GET', 404], ['constructor', 'GET', 404], ['taoyuan', 'POST', 405]]) {
    const { res, calls } = await feed(name, () => new Response('[]'), method);
    assert.equal(res.status, status); assert.equal(calls.length, 0);
  }
});

test('Monitor 公開來源：第一次被拒會重試一次', async () => {
  let n = 0;
  const { res, calls } = await feed('wateroff', () => (++n === 1 ? new Response('x', { status: 503 }) : new Response('[]')));
  assert.equal(res.status, 200); assert.equal(calls.length, 2);
});

test('Monitor 公開來源：桃機與警戒水位讀 R2 快照，過期或沒有時間就回 502', async () => {
  const body = { taoyuan: '航廈,方向,表訂日期\n', 'river-levels': '[]' };
  const url = { taoyuan: 'https://data.itsmigu.com/live/tw/tpe_flights/latest.csv', 'river-levels': 'https://data.itsmigu.com/live/tw/wra_river_alert_levels/latest.json' };
  const limit = { taoyuan: 20, 'river-levels': 2880 };
  for (const name of Object.keys(url)) {
    const snap = (min) => () => new Response(body[name], { headers: min === null ? {} : { 'Last-Modified': new Date(Date.now() - min * 60000).toUTCString() } });
    const { res, calls } = await feed(name, snap(limit[name] - 2));
    assert.equal(res.status, 200, name);
    assert.equal(calls.length, 1);
    assert.match(calls[0][0].replace(url[name], ''), /^\?t=\d+$/, name); // 換參數避開邊緣的 4 小時快取
    assert.ok(Math.abs(Date.now() - Date.parse(hdr(res, 'x-pulse-fetched-at')) - (limit[name] - 2) * 60000) < 5000, name);
    assert.equal((await feed(name, snap(limit[name] + 2))).res.status, 502, name);
    assert.equal((await feed(name, snap(null))).res.status, 502, name);
  }
});

// ── 大型軌跡 RPC 共用快取（live-rpc.js）──
const { liveRpc } = await import('./src/live-rpc.js');
const NOW = Date.parse('2026-12-30T14:00:00Z');
const SHIP = 'get_ship_trails?target_date=2026-12-30';
const tick = () => new Promise((r) => setImmediate(r));
function liveEnv({ upstream = async () => new Response('[{"mmsi":"1"}]'), method = 'GET', headers = { apikey: 'anon', Authorization: 'Bearer user' } } = {}) {
  const store = new Map(); const waits = []; const calls = []; const st = { now: NOW, upstream };
  const cache = {
    match: async (k) => { const e = store.get(k.url); return e && new Response(e.body, { headers: e.headers }); },
    put: async (k, r) => { store.set(k.url, { body: await r.text(), headers: new Headers(r.headers) }); },
    delete: async (k) => store.delete(k.url),
  };
  const get = async (q) => {
    const real = globalThis.fetch;
    const realNow = Date.now;
    Date.now = () => st.now;
    globalThis.fetch = async (u, init) => { calls.push({ url: String(u), headers: new Headers(init.headers) }); return st.upstream(); };
    try {
      const all = [];
      for (const x of [].concat(q)) { all.push(liveRpc(new Request(`https://pulse.example/api/live-rpc/${x}`, { method, headers }), x.split('?')[0], { waitUntil: (p) => waits.push(p) }, { cache, now: () => st.now, wait: tick })); await tick(); }
      const out = await Promise.all(all); await Promise.all(waits); return Array.isArray(q) ? out : out[0];
    } finally { globalThis.fetch = real; Date.now = realNow; }
  };
  // 不錯開、同一刻全部送出（真實湧入的樣子）
  const burst = async (q, n) => {
    const real = globalThis.fetch;
    globalThis.fetch = async (u, init) => { calls.push({ url: String(u), headers: new Headers(init.headers) }); return st.upstream(); };
    try {
      const all = Array.from({ length: n }, () => liveRpc(new Request(`https://pulse.example/api/live-rpc/${q}`, { method, headers }), q.split('?')[0], { waitUntil: (p) => waits.push(p) }, { cache, now: () => st.now, wait: tick }));
      const out = await Promise.all(all); await Promise.all(waits); return out;
    } finally { globalThis.fetch = real; }
  };
  return { get, burst, calls, st, store };
}

test('live-rpc：第一次查資料庫，之後共用同一份，不轉送使用者身分', async () => {
  const e = liveEnv();
  assert.equal((await e.get(SHIP)).headers.get('x-pulse-cache'), 'miss');
  const r = await e.get(SHIP);
  assert.equal(r.headers.get('x-pulse-cache'), 'hit');
  assert.equal(await r.text(), '[{"mmsi":"1"}]');
  assert.equal(e.calls.length, 1);
  assert.equal(e.calls[0].url, 'https://utcmcikhvxnohbxchbrs.supabase.co/rest/v1/rpc/get_ship_trails?target_date=2026-12-30');
  assert.equal(e.calls[0].headers.get('authorization'), null);
});

test('live-rpc：同時多人第一次進站，只查一次資料庫，其他人等那一份', async () => {
  const e = liveEnv({ upstream: async () => { for (let i = 0; i < 8; i++) await tick(); return new Response('[1]'); } });
  const rs = await e.get([SHIP, SHIP, SHIP]);
  assert.deepEqual(rs.map((r) => r.headers.get('x-pulse-cache')), ['miss', 'wait', 'wait']);
  assert.equal(e.calls.length, 1);
});

test('live-rpc：同一刻湧入 10 個請求（沒有快取），只查一次資料庫', async () => {
  const e = liveEnv({ upstream: async () => { for (let i = 0; i < 8; i++) await tick(); return new Response('[1]'); } });
  const rs = await e.burst(SHIP, 10);
  assert.equal(e.calls.length, 1);
  assert.deepEqual(rs.map((r) => r.status), Array(10).fill(200));
  assert.equal(rs.filter((r) => r.headers.get('x-pulse-cache') === 'miss').length, 1);
  for (const r of rs) assert.equal(await r.text(), '[1]');
  assert.equal((await e.get(SHIP)).headers.get('x-pulse-cache'), 'hit');
});

test('live-rpc：同一刻湧入 10 個請求（快取過期可先用舊的），只背景更新一次', async () => {
  const e = liveEnv();
  await e.get(SHIP);
  e.st.now += 11 * 60_000; e.calls.length = 0;
  e.st.upstream = async () => { for (let i = 0; i < 8; i++) await tick(); return new Response('[2]'); };
  const rs = await e.burst(SHIP, 10);
  assert.equal(e.calls.length, 1);
  assert.deepEqual(rs.map((r) => r.headers.get('x-pulse-cache')), Array(10).fill('stale'));
  assert.equal((await e.get(SHIP)).headers.get('x-pulse-cache'), 'hit');
});

test('live-rpc：湧入時查詢失敗，每個人拿到同樣的錯誤，且之後可以重試', async () => {
  const e = liveEnv({ upstream: async () => new Response('x', { status: 500 }) });
  const rs = await e.burst(SHIP, 5);
  assert.equal(e.calls.length, 1);
  assert.deepEqual(rs.map((r) => r.status), Array(5).fill(500));
  e.st.upstream = async () => new Response('[1]');
  assert.equal((await e.get(SHIP)).headers.get('x-pulse-cache'), 'miss');
});

test('live-rpc：等太久就回 503，不再多查一次', async () => {
  const e = liveEnv();
  e.store.set('https://live-rpc.pulse.internal/get_ship_trails?target_date=2026-12-30&lock=1', { body: '1', headers: new Headers() });
  assert.equal((await e.get(SHIP)).status, 503);
  assert.equal(e.calls.length, 0);
});

test('live-rpc：過期先回舊的並背景更新；資料庫掛掉仍供應舊的', async () => {
  const e = liveEnv();
  await e.get(SHIP);
  e.st.now += 11 * 60_000; e.st.upstream = async () => new Response('x', { status: 522 });
  let r = await e.get(SHIP);
  assert.equal(r.status, 200); assert.equal(r.headers.get('x-pulse-cache'), 'stale');
  e.st.upstream = async () => new Response('[2]');
  await e.get(SHIP);
  r = await e.get(SHIP);
  assert.equal(r.headers.get('x-pulse-cache'), 'hit'); assert.equal(await r.text(), '[2]');
});

test('live-rpc：失敗不快取；名單外、參數不合、缺 key、非 GET 都不碰資料庫', async () => {
  const bad = liveEnv({ upstream: async () => new Response('x', { status: 500 }) });
  assert.equal((await bad.get(SHIP)).status, 500);
  assert.equal(bad.store.size, 0);
  const e = liveEnv();
  assert.equal((await e.get('delete_my_account')).status, 404);
  for (const q of ['get_ship_trails', 'get_ship_trails?target_date=2020-01-01', 'get_ship_trails?target_date=abc', `${SHIP}&x=1`, 'get_ship_dates?select=a', 'get_bus_trails?target_date=2026-12-30&cities={a,b}']) assert.equal((await e.get(q)).status, 400, q);
  assert.equal((await e.get('get_bus_trails?target_date=2026-12-30&cities={Taipei}')).status, 200);
  assert.equal((await liveEnv({ headers: {} }).get(SHIP)).status, 401);
  assert.equal((await liveEnv({ method: 'POST' }).get(SHIP)).status, 405);
  assert.equal(e.calls.length, 1);
});

test('live-rpc：太舊的先等新的；資料庫掛掉才退回舊的', async () => {
  const e = liveEnv({ upstream: async () => new Response('[1]') });
  await e.get('get_rain_gauge_latest');
  e.st.now += 11 * 60_000; e.st.upstream = async () => new Response('x', { status: 522 });
  let r = await e.get('get_rain_gauge_latest');
  assert.equal(r.status, 200); assert.equal(r.headers.get('x-pulse-cache'), 'old'); assert.equal(await r.text(), '[1]');
  e.st.upstream = async () => new Response('[2]');
  r = await e.get('get_rain_gauge_latest');
  assert.equal(r.headers.get('x-pulse-cache'), 'miss'); assert.equal(await r.text(), '[2]');
});

test('live-rpc：已過完的日子快取較久，今天與昨天照一般時間', async () => {
  for (const [date, expected] of [['2026-12-28', 'hit'], ['2026-12-29', 'stale'], ['2026-12-30', 'stale']]) {
    const e = liveEnv(); const q = `get_road_events_day?target_date=${date}`;
    await e.get(q); e.st.now += 6 * 60_000;
    assert.equal((await e.get(q)).headers.get('x-pulse-cache'), expected, date);
  }
});

test('live-rpc：時刻表轉成固定的資料表查詢，不能帶別的條件', async () => {
  const e = liveEnv();
  assert.equal((await e.get('rail_schedule?system=tra_daily&schedule_date=2026-12-30')).status, 200);
  assert.equal((await e.get('rail_schedule?system=trtc_fixed&schedule_date=')).status, 200);
  assert.equal((await e.get('rail_dates?system=tra_daily&limit=30')).status, 200);
  assert.deepEqual(e.calls.map((c) => decodeURIComponent(new URL(c.url).pathname + new URL(c.url).search)), [
    '/rest/v1/daily_schedules?system=eq.tra_daily&select=data&schedule_date=eq.2026-12-30',
    '/rest/v1/daily_schedules?system=eq.trtc_fixed&select=data',
    '/rest/v1/daily_schedules?system=eq.tra_daily&select=schedule_date&order=schedule_date.desc&limit=30',
  ]);
  assert.equal(e.calls[0].headers.get('accept-profile'), 'reference');
  for (const q of ['rail_schedule?system=a.b&schedule_date=', 'rail_schedule?system=tra_daily', 'get_road_excavation_day?p_date=2026-12-30&p_with_geom=true', 'get_waste_trails?p_cities={x}&p_since_minutes=60', 'get_uswg_latest?p_hours=48']) assert.equal((await e.get(q)).status, 400, q);
  assert.equal(e.calls.length, 3);
});

test('/assets/ 有預先壓好的 .br：瀏覽器收 br 才送，類型要對；否則送原檔', async () => {
  const files = { '/assets/a.js': 'raw', '/assets/a.js.br': 'packed', '/assets/a.css': 'raw', '/assets/a.css.br': 'packed', '/assets/b.js': 'raw' };
  const env = { ASSETS: { fetch: async (r) => { const f = files[new URL(r.url).pathname]; return f ? new Response(f, { headers: { etag: '"1"' } }) : new Response('', { status: 404 }); } } };
  const get = (path, headers, cf) => { const r = new Request('https://pulse.example' + path, { headers }); if (cf) Object.defineProperty(r, 'cf', { value: cf }); return worker.fetch(r, env); };
  const br = { 'accept-encoding': 'gzip, br' };
  for (const [path, type] of [['/assets/a.js', 'text/javascript; charset=utf-8'], ['/assets/a.css', 'text/css; charset=utf-8']]) {
    const r = await get(path, br);
    assert.equal(await r.text(), 'packed'); assert.equal(r.headers.get('content-encoding'), 'br'); assert.equal(r.headers.get('content-type'), type); assert.match(r.headers.get('cache-control'), /immutable/);
  }
  for (const r of [await get('/assets/b.js', br), await get('/assets/a.js', {}), await get('/assets/a.js', { ...br, range: 'bytes=0-1' }), await get('/assets/a.js', br, { clientAcceptEncoding: 'gzip' })]) assert.equal(r.headers.get('content-encoding'), null);
});
