// 大型軌跡 RPC 的共用快取（2026-12-30：訪客暴增時，每人各查一次整天船舶航跡，把資料庫壓到連不上）。
// 這些查詢每位訪客拿到的都一樣，同一份結果在邊緣共用：同一節點在有效時間內最多查一次資料庫。
// 只收白名單 RPC 與格式固定的參數；只用瀏覽器帶來的公開 anon key，絕不轉送 Authorization（不會快取到個人資料）。
const SUPABASE = 'https://utcmcikhvxnohbxchbrs.supabase.co';
const KEEP_S = 6 * 3600; // 資料庫掛掉時，舊資料最多撐 6 小時
const LOCK_S = 45;
const UPSTREAM_TIMEOUT_MS = 40_000;
const WAITS_MS = [400, 400, 600, 600, ...Array(11).fill(2000)]; // 等同節點另一個請求查完，合計約 24 秒
const MIN = 60_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const within = (v, now, days) => Math.abs(Date.parse(v) - now) < days * 86_400_000;
const day = (v, now) => DAY.test(v) && within(v, now, 40);
const at = (v, now) => ISO.test(v) && within(v, now, 100);
const is = (...allowed) => (v) => allowed.includes(v);
const re = (r) => (v) => r.test(v);

// fresh：這段時間內直接用同一份；stale：再久一點先回舊的、背景更新；超過 stale 就等新的（查不到才退回舊的）
const TRAIL = { fresh: 10 * MIN, stale: 60 * MIN };
const DAILY = { fresh: 5 * MIN, stale: 20 * MIN };
const LATEST = { fresh: 2 * MIN, stale: 10 * MIN };
const PAST = { fresh: 60 * MIN, stale: 360 * MIN }; // 已經過完的日子，內容不再變
const LIVE_RPC = {
  get_ship_dates: { ttl: TRAIL, params: {} },
  get_ship_trails: { ttl: TRAIL, params: { target_date: day } },
  get_flight_dates: { ttl: TRAIL, params: {} },
  get_flight_trails: { ttl: TRAIL, params: { target_date: day } },
  get_bus_trails: { ttl: TRAIL, params: { target_date: day, cities: re(/^\{[A-Za-z]{3,30}\}$/) } },
  get_bus_intercity_trails: { ttl: TRAIL, params: { target_date: day } },
  get_tourist_shuttle_trails: { ttl: TRAIL, params: { target_date: day } },
  get_road_events_day: { ttl: DAILY, params: { target_date: day } },
  get_road_congestion_day: { ttl: DAILY, params: { target_date: day } },
  get_freeway_congestion_day: { ttl: DAILY, params: { target_date: day } },
  get_parking_lots_day: { ttl: DAILY, params: { target_date: day } },
  get_parking_segments_day: { ttl: DAILY, params: { target_date: day } },
  get_youbike_h3_snapshots: { ttl: DAILY, params: { target_date: day, h3_resolution: re(/^\d{1,2}$/) } },
  get_uswg_day: { ttl: DAILY, params: { target_date: day, p_offset: re(/^\d{1,6}$/) } },
  get_road_excavation_day: { ttl: DAILY, params: { p_date: day, p_with_geom: is('false') } },
  get_waste_trails: { ttl: LATEST, params: { p_cities: re(/^\{[一-龥]{3}(,[一-龥]{3}){0,21}\}$/), p_since_minutes: re(/^\d{1,3}$/) } },
  get_uswg_latest: { ttl: LATEST, params: { p_hours: is('6') } },
  get_rain_gauge_day: { ttl: DAILY, params: { target_date: day } },
  get_rain_gauge_latest: { ttl: LATEST, params: {} },
  get_river_water_level_latest: { ttl: LATEST, params: {} },
  get_groundwater_latest: { ttl: DAILY, params: {} },
  get_alert_series_24h: { ttl: LATEST, params: {} },
  get_internet_health_timeseries: {
    ttl: DAILY,
    params: { p_entity_type: is('country'), p_entity_id: is('TW'), p_from: at, p_to: at, p_sources: re(/^\{[a-z_]{2,40}\}$/), p_signals: re(/^\{[a-z0-9_]{2,60}(,[a-z0-9_]{2,60}){0,9}\}$/), p_limit: re(/^\d{1,4}$/) },
  },
  // 鐵道時刻表是資料表不是 RPC：固定轉成這兩種查詢
  rail_schedule: {
    ttl: { fresh: 30 * MIN, stale: 360 * MIN },
    params: { system: re(/^[a-z_]{3,30}$/), schedule_date: (v, now) => v === '' || day(v, now) },
    table: 'daily_schedules', profile: 'reference',
    query: (p) => ({ system: `eq.${p.system}`, select: 'data', ...(p.schedule_date ? { schedule_date: `eq.${p.schedule_date}` } : {}) }),
  },
  rail_dates: {
    ttl: { fresh: 30 * MIN, stale: 360 * MIN },
    params: { system: re(/^[a-z_]{3,30}$/), limit: re(/^\d{1,2}$/) },
    table: 'daily_schedules', profile: 'reference',
    query: (p) => ({ system: `eq.${p.system}`, select: 'schedule_date', order: 'schedule_date.desc', limit: p.limit }),
  },
};
const HEAD = { 'Strict-Transport-Security': 'max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'X-Pulse-Src': 'live-rpc' };
const fail = (status, message) => new Response(JSON.stringify({ message }), { status, headers: { ...HEAD, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
// 同一個 isolate 內「正在查」的登記：Cache API 沒有原子鎖，同一刻進來的請求都會看到「沒人在查」，
// 所以在任何 await 之前同步認領（key URL → 查詢 promise）；跨 isolate／跨節點仍只靠下面的快取鎖盡力避免。
const inflight = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 回資料庫取一份並寫進快取；回上游狀態碼。先寫快取再讀出來，不必把數十 MB 複製成兩份。 */
async function refill(cache, key, lock, target, apikey, profile) {
  try {
    const r = await fetch(target, { headers: { apikey, Accept: 'application/json', ...(profile ? { 'Accept-Profile': profile } : {}) }, redirect: 'manual', signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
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
  const names = Object.keys(spec.params);
  if ([...given.keys()].sort().join() !== [...names].sort().join() || names.some((k) => !spec.params[k](given.get(k), now()))) return fail(400, 'bad params');
  const apikey = req.headers.get('apikey');
  if (!apikey) return fail(401, 'missing apikey');

  const target = new URL(spec.table ? `/rest/v1/${spec.table}` : `/rest/v1/rpc/${name}`, SUPABASE);
  const args = Object.fromEntries(names.map((k) => [k, given.get(k)]));
  for (const [k, v] of Object.entries(spec.query ? spec.query(args) : args)) target.searchParams.set(k, v);
  const date = args.target_date ?? args.p_date;
  const yesterday = new Date(now() - 16 * 3600_000).toISOString().slice(0, 10); // 台灣的昨天
  const ttl = date && date < yesterday ? PAST : spec.ttl; // 昨天的資料清晨還可能補寫，不算過完
  const keyUrl = `https://live-rpc.pulse.internal/${name}${target.search}`;
  const key = new Request(keyUrl);
  const lock = new Request(`${keyUrl}${target.search ? '&' : '?'}lock=1`);
  const takeLock = () => cache.put(lock, new Response('1', { headers: { 'Cache-Control': `public, max-age=${LOCK_S}` } }));
  const reply = (hit, state) => {
    const h = new Headers({ ...HEAD, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=60', 'X-Pulse-Cache': state });
    const enc = hit.headers.get('content-encoding'); if (enc) h.set('Content-Encoding', enc);
    return new Response(hit.body, { headers: h });
  };

  const load = () => refill(cache, key, lock, target.href, apikey, spec.profile);
  const age = (r) => now() - Number(r.headers.get('x-fetched-at'));
  const freshCopy = async () => { const r = await cache.match(key); return r && age(r) < ttl.fresh ? r : null; };

  // 認領與檢查之間不可有 await；promise 結束（成功或失敗）就一定移除，不會卡死
  const start = () => {
    const p = (async () => { await takeLock(); return load(); })().finally(() => { if (inflight.get(keyUrl) === p) inflight.delete(keyUrl); });
    inflight.set(keyUrl, p);
    ctx.waitUntil(p); // 訪客中途離開也把這份寫完，下一位就不用再查
    return p;
  };
  const settle = async (status, kept, state) => {
    const got = status === 200 ? await cache.match(key) : null;
    if (got) return reply(got, state);
    return kept ? reply(kept, 'old') : fail(status === 200 ? 502 : status, 'upstream unavailable');
  };

  const kept = await cache.match(key);
  if (kept && age(kept) < ttl.fresh) return reply(kept, 'hit');
  if (kept && age(kept) < ttl.stale) {
    const locked = await cache.match(lock);
    if (!locked && !inflight.has(keyUrl)) start();
    return reply(kept, 'stale');
  }
  // 沒有快取或太舊：同一節點只放一個請求去查，其他人等它寫好；查不到才用太舊的那份撐著
  if (inflight.has(keyUrl)) return settle(await inflight.get(keyUrl), kept, 'wait');
  if (await cache.match(lock)) {
    for (const ms of WAITS_MS) {
      await wait(ms);
      const got = await freshCopy();
      if (got) return reply(got, 'wait');
      if (!(await cache.match(lock))) break;
    }
    if (await cache.match(lock)) return kept ? reply(kept, 'old') : fail(503, 'busy');
  }
  if (inflight.has(keyUrl)) return settle(await inflight.get(keyUrl), kept, 'wait');
  return settle(await start(), kept, 'miss');
}
