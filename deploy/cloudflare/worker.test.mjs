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

// 內部工具頁正式站不公開：dist 裡有檔也要 404（nginx.conf 同規則，但正式站走 Worker，nginx 那份不會生效）
for (const p of ['/tools', '/tools/', '/tools/design-system.html', '/three-showcase.html', '/statistics-accessibility-review.html']) {
  test(`內部工具頁回 404：${p}`, async () => {
    const { res, hits } = await route(p, { dist: { [p]: 'x', '/index.html': '<html></html>' } });
    assert.equal(res.status, 404);
    assert.equal(hits.length, 0);
  });
}
