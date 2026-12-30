// 大型軌跡 RPC 的共用快取（2026-12-30：訪客暴增時，每人各查一次整天船舶航跡，把資料庫壓到連不上）。
// 軌跡每 30–60 分鐘才重算一次，同一份結果在邊緣共用：資料庫每個節點每 10 分鐘最多查一次。
// 只收白名單 RPC 與格式固定的參數；只用瀏覽器帶來的公開 anon key，絕不轉送 Authorization（不會快取到個人資料）。
const SUPABASE = 'https://utcmcikhvxnohbxchbrs.supabase.co';
const FRESH_MS = 10 * 60 * 1000;
const KEEP_S = 6 * 3600; // 過了 FRESH 仍保留：先回舊的再背景更新；資料庫掛掉時最多撐 6 小時
const LOCK_S = 45;
const UPSTREAM_TIMEOUT_MS = 40_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CITY = /^\{[A-Za-z]{3,30}\}$/;
const day = (v, now) => DAY.test(v) && Math.abs(Date.parse(v) - now) < 40 * 86_400_000;
const LIVE_RPC = {
  get_ship_dates: {},
  get_ship_trails: { target_date: day },
  get_flight_dates: {},
  get_flight_trails: { target_date: day },
  get_bus_trails: { target_date: day, cities: (v) => CITY.test(v) },
  get_bus_intercity_trails: { target_date: day },
};
const HEAD = { 'Strict-Transport-Security': 'max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'X-Pulse-Src': 'live-rpc' };
const fail = (status, message) => new Response(JSON.stringify({ message }), { status, headers: { ...HEAD, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 回資料庫取一份並寫進快取；回上游狀態碼。先寫快取再讀出來，不必把數十 MB 複製成兩份。 */
async function refill(cache, key, lock, target, apikey) {
  try {
    const r = await fetch(target, { headers: { apikey, Accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
    if (r.status !== 200) { await r.body?.cancel(); return r.status; }
    const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${KEEP_S}`, 'X-Fetched-At': String(Date.now()) });
    const enc = r.headers.get('content-encoding'); if (enc) h.set('Content-Encoding', enc);
    await cache.put(key, new Response(r.body, { headers: h }));
    return 200;
  } catch (e) {
    console.warn('live rpc failed', new URL(target).pathname, String(e));
    return 504;
  } finally {
    await cache.delete(lock);
  }
}

export async function liveRpc(req, name, ctx, { cache = globalThis.caches?.default, now = Date.now, wait = sleep } = {}) {
  const spec = Object.hasOwn(LIVE_RPC, name) ? LIVE_RPC[name] : null;
  if (!spec) return fail(404, 'unknown rpc');
  if (req.method !== 'GET') return fail(405, 'GET only');
  const given = new URL(req.url).searchParams;
  const names = Object.keys(spec);
  if ([...given.keys()].sort().join() !== [...names].sort().join() || names.some((k) => !spec[k](given.get(k), now()))) return fail(400, 'bad params');
  const apikey = req.headers.get('apikey');
  if (!apikey) return fail(401, 'missing apikey');

  const target = new URL(`/rest/v1/rpc/${name}`, SUPABASE);
  for (const k of names) target.searchParams.set(k, given.get(k));
  const keyUrl = `https://live-rpc.pulse.internal/${name}${target.search}`;
  const key = new Request(keyUrl);
  const lock = new Request(`${keyUrl}${target.search ? '&' : '?'}lock=1`);
  const takeLock = () => cache.put(lock, new Response('1', { headers: { 'Cache-Control': `public, max-age=${LOCK_S}` } }));
  const reply = (hit, state) => {
    const h = new Headers({ ...HEAD, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=60', 'X-Pulse-Cache': state });
    const enc = hit.headers.get('content-encoding'); if (enc) h.set('Content-Encoding', enc);
    return new Response(hit.body, { headers: h });
  };

  let hit = await cache.match(key);
  if (hit) {
    if (now() - Number(hit.headers.get('x-fetched-at')) < FRESH_MS) return reply(hit, 'hit');
    if (!(await cache.match(lock))) {
      await takeLock();
      ctx.waitUntil(refill(cache, key, lock, target.href, apikey));
    }
    return reply(hit, 'stale');
  }
  // 沒有快取：同一節點只放一個請求去查，其他人等它寫好（最多約 24 秒）
  if (await cache.match(lock)) {
    for (let i = 0; i < 12; i++) {
      await wait(2000);
      hit = await cache.match(key);
      if (hit) return reply(hit, 'wait');
      if (!(await cache.match(lock))) break;
    }
    if (await cache.match(lock)) return fail(503, 'busy');
  }
  await takeLock();
  const work = refill(cache, key, lock, target.href, apikey);
  ctx.waitUntil(work); // 訪客中途離開也把這份寫完，下一位就不用再查
  const status = await work;
  hit = status === 200 ? await cache.match(key) : null;
  return hit ? reply(hit, 'miss') : fail(status === 200 ? 502 : status, 'upstream unavailable');
}
