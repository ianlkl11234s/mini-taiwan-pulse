import { useCallback, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { cachedRpc } from "../../../lib/cachedRpc";
import { supabase } from "../../../lib/supabase";
import { withLoading } from "../../../lib/loadingRegistry";
import { cachedOnce } from "../../../lib/loaderCache";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { fetchReservoirStatusDay, type ReservoirStatus } from "../../../data/reservoirStatusLoader";
import { fetchRiverLevelDay } from "../../../data/riverLevelLoader";
import { fetchRoadEventsDay } from "../../../data/roadEventsLoader";
import { fetchFloodSensorLatest } from "../../../data/floodSensorLoader";
import type { ActiveAlert } from "../../../data/alertsLoader";
import { getOutages, getThresholds, waterCases, stationThresholds, thresholdSummary } from "./publicMonitorFeeds";
import { loadRain } from "./TopicAnalysis";
import { stamp } from "./ObservationDesk";
import { localDay } from "./monitorHistory";
import {
  basinIndex,
  groupWater,
  storageChange,
  weekHistoryDates,
  currentNotices,
  riverChanges,
  type Basin,
  type Drought,
  type River,
  type BasinGeo,
} from "./waterEvidence";

const empty: never[] = [];
const DAY = 86400000;
function snapshot<T>(name: string, label: string, minutes: number, query: () => PromiseLike<{ data: unknown; error: unknown }> = () => supabase.rpc(name)) {
  return cachedOnce(async () => {
    const { data, error } = await withLoading("water:" + name, label, query());
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("水情格式不符");
    return data as T[];
  }, minutes * 60000);
}
export const readRiver = snapshot<River>("get_river_water_level_latest", "河川水位", 5, () => cachedRpc("get_river_water_level_latest"));
const readStorage = snapshot<ReservoirStatus>("get_reservoir_status_latest", "水庫現況", 10);
export const readWarning = snapshot<Drought>("get_drought_alert_latest", "水利署水情燈號", 60);
const readIndex = cachedOnce(
  () =>
    withLoading(
      "water:basin-index",
      "流域範圍",
      fetch("./geo/water_basins.geojson").then(async (r) => {
        if (!r.ok) throw new Error("流域界讀取失敗");
        const fc = (await r.json()) as BasinGeo;
        if (!fc.features?.length) throw new Error("流域界無資料");
        return basinIndex(fc);
      }),
    ),
  24 * 3600000,
);

function useWaterRows<T>(key: string, load: () => Promise<T[]>, minutes: number) {
  const query = useMonitorResource<T[]>({
    open: true,
    queryKey: "water:" + key,
    load,
    intervalMs: minutes * 60000,
    emptyData: empty,
  });
  return { status: query.status, rows: query.status === "ready" ? query.data : empty };
}
type Locate = (lon: number, lat: number) => void;
const change = (n: number | null, unit: string) =>
  n == null ? "缺比較值" : (n > 0 ? "+" : "") + n + " " + unit;
const date = (str: string | null) => stamp(Date.parse(str ?? ""));
function Site({
  name,
  point,
  locate,
}: {
  name: string;
  point: { lat: number; lng: number };
  locate?: Locate;
}) {
  return locate && Number.isFinite(point.lat) && Number.isFinite(point.lng) ? (
    <button className="mw-site" onClick={() => locate(point.lng, point.lat)}>
      <MapPin size={13} />
      {name}
    </button>
  ) : (
    <span>{name}</span>
  );
}
function StorageRow({ item, locate }: { item: Basin["reservoirs"][number]; locate?: Locate }) {
  return (
    <div className="mw-row">
      <Site name={item.name || item.reservoir_id} point={item} locate={locate} />
      <b>{item.ratio.toFixed(1)}%</b>
      <small>
        {date(item.snapshot_at)} ·{" "}
        {item.delta == null ? "上週同期缺資料" : "一週 " + change(item.delta, "百分點")}
        {item.inflow_cms != null &&
          item.total_outflow_cms != null &&
          " · 入流 " + item.inflow_cms + "、出流 " + item.total_outflow_cms + " m³/s"}
      </small>
    </div>
  );
}
type Result = ReturnType<typeof groupWater>["list"][number];
function Flow({
  b,
  locate,
  thresholds,
  limitsStatus,
}: {
  b: Result;
  locate?: Locate;
  thresholds: ReturnType<typeof stationThresholds>;
  limitsStatus: string;
}) {
  const nearest = thresholds[0];
  const summary = thresholdSummary(limitsStatus, thresholds.length);
  const g = b.rainTop,
    s = b.waterTop,
    r = b.rivers[0],
    road = b.pair?.road ?? b.closures[0];
  const rising = b.rivers.filter((v) => v.delta != null && v.delta > 0).length;
  const comparable = b.rivers.filter((v) => v.delta != null).length;
  const changes = b.reservoirs.filter((d) => d.delta != null);
  const lower = changes.filter((d) => d.delta! < 0).length;
  const linked = b.pair?.road;
  const intro = linked
    ? "同一小區域有降雨、水深正值與封閉通報。尚未確認封閉原因。"
    : b.pair
      ? "雨量站和水深感測器相近，兩者都有正值。未配對到附近封路點。"
      : "流域內未配對到相近的降雨與水深正值。各站讀值分開看。";
  return (
    <>
      <p>
        {b.rain.length && b.water.length ? intro : "缺少有效雨量或水深，無法配對。"}
        {comparable > 0
          ? " " + comparable + " 個可比河川站中 " + rising + " 站上升。"
          : " 河川缺少可比觀測。"}
        {changes.length > 0 ? " 同流域有 " + lower + "／" + changes.length + " 座水庫低於上週同期。" : ""}
      </p>
      <div className="mw-row">
        <b>一小時雨量</b>
        <b>{g ? g.precipitation_1hr + " mm" : "—"}</b>
        {g ? (
          <small>
            <Site name={g.station_name || g.station_id} point={g} locate={locate} /> · {date(g.observed_at)} ·{" "}
            {b.pair ? "配對站" : "最高站"}／{b.rain.length} 站
          </small>
        ) : (
          <small>近 30 分鐘無有效站</small>
        )}
      </div>
      <div className="mw-row">
        <b>河川約三小時變化</b>
        <b>{r ? change(r.delta, "cm") : "—"}</b>
        {r ? (
          <small>
            <Site name={r.station_name || r.station_id} point={r} locate={locate} /> ·{" "}
            {r.prior ? date(r.prior) + " → " : ""}
            {date(r.observed_at)} · 水位 {r.water_level_m} m · {b.rivers.length} 站
          </small>
        ) : (
          <small>近 30 分鐘無有效站</small>
        )}
      </div>
      <div className="mw-row">
        <b>水利署警戒值對照</b>
        <b>{summary.count}</b>
        <small>
          {nearest ? (
            <>
              <Site point={nearest.r} name={nearest.r.station_name!} locate={locate} /> · 水位{" "}
              {nearest.r.water_level_m} m，{nearest.threshold.level}參考值 {nearest.threshold.height} m（差{" "}
              {change(nearest.delta, "cm")}）。同流域站名比對，未核定站號，不作警報。
            </>
          ) : (
            summary.empty
          )}
        </small>
      </div>
      <div className="mw-row">
        <b>路面水深</b>
        <b>{s ? Number(s.cm.toFixed(2)) + " cm" : "—"}</b>
        {s ? (
          <small>
            <Site name={s.name || s.iow_station_id} point={s} locate={locate} /> · {date(s.observed_at)} ·{" "}
            {b.pair ? "配對站" : "最高站"}／{b.water.length} 站
          </small>
        ) : (
          <small>近 30 分鐘無有效站</small>
        )}
      </div>
      <div className="mw-row">
        <b>道路封閉通報</b>
        <b>{road ? b.closures.length + " 處" : "未匹配"}</b>
        {road ? (
          <small>
            <Site
              name={road.event.road_name || road.event.title || road.event.event_id}
              point={road}
              locate={locate}
            />{" "}
            · {linked ? "距水深站一公里內" : "同流域，未確認與降雨相關"} ·{" "}
            {date(new Date(road.event.start_ts * 1000).toISOString())} 起
          </small>
        ) : (
          <small>僅查 TDX 有效點位，不能據此判斷道路暢通</small>
        )}
      </div>
      <div className="mw-row">
        <b>同流域水庫</b>
        <b>{b.reservoirs.length ? b.reservoirs.length + " 座" : "未匹配"}</b>
        <small>依水庫代表點歸區，不能推論上下游或供水範圍。</small>
      </div>
      {b.reservoirs.map((item) => (
        <StorageRow key={item.reservoir_id} item={item} locate={locate} />
      ))}
    </>
  );
}
export function WaterPanel({
  now,
  alerts,
  locate,
}: {
  now: number;
  alerts: ActiveAlert[] | null;
  locate?: Locate;
}) {
  const wateroff = useMonitorResource({
    open: true,
    queryKey: "monitor:wateroff",
    intervalMs: 120000,
    emptyData: empty as Record<string, string>[],
    load: getOutages,
  });
  const limits = useMonitorResource({
    open: true,
    queryKey: "monitor:river-limits",
    intervalMs: DAY,
    emptyData: empty as Record<string, string>[],
    load: getThresholds,
  });
  const cases = wateroff.status === "ready" ? waterCases(wateroff.data, now) : [];
  const [selected, select] = useState("");
  const [allCases, showCases] = useState(false);
  const today = localDay(now),
    early = localDay(now - 4 * 3600000);
  const index = useMonitorResource({
    open: true,
    queryKey: "water:boundaries",
    load: readIndex,
    intervalMs: DAY,
    emptyData: null as ReturnType<typeof basinIndex> | null,
  });
  const rivers = useWaterRows("river", readRiver, 5);
  const rain = useWaterRows("rain", loadRain, 5);
  const sensors = useWaterRows("flood", fetchFloodSensorLatest, 5);
  const storage = useWaterRows("reservoir", readStorage, 10);
  const notices = useWaterRows("warning", readWarning, 60);
  const roads = useWaterRows(
    "roads:" + today,
    useCallback(() => fetchRoadEventsDay(today), [today]),
    10,
  );
  const history = useWaterRows(
    "history:" + today,
    useCallback(async () => {
      const rows = await Promise.all([...new Set([today, early])].map((d) => fetchRiverLevelDay(d)));
      return rows.flat();
    }, [today, early]),
    10,
  );
  const minute = Math.floor(now / 60000) * 60000;
  // 以序列化字串當依賴：每分鐘 tick 產生的新陣列若日期相同，不換 loader、不重開查詢（輪詢仍照 60 分鐘）
  const weekKey = useMemo(() => weekHistoryDates(storage.rows, minute).join(","), [storage.rows, minute]);
  const week = useWaterRows(
    "week:" + weekKey,
    useCallback(
      async () =>
        (await Promise.all((weekKey ? weekKey.split(",") : []).map((d) => fetchReservoirStatusDay(d)))).flat(),
      [weekKey],
    ),
    60,
  );
  const dams = useMemo(
    () => storageChange(storage.rows, week.rows, minute),
    [storage.rows, week.rows, minute],
  );
  const levels = useMemo(
    () => riverChanges(rivers.rows, history.rows, minute),
    [rivers.rows, history.rows, minute],
  );
  const data = useMemo(
    () =>
      index.data ? groupWater(index.data, rain.rows, sensors.rows, roads.rows, levels, dams, minute) : null,
    [index.data, rain.rows, sensors.rows, roads.rows, levels, dams, minute],
  );
  const parts = {
    流域界: index,
    河川: rivers,
    雨量: rain,
    水深: sensors,
    水庫: storage,
    水情公告: notices,
    路況: roads,
    水位歷史: history,
    上週蓄水: week,
  };
  const missing = Object.entries(parts)
    .filter(([, v]) => v.status === "error" || v.status === "denied")
    .map(([label]) => label);
  const loading = Object.values(parts).some((v) => v.status === "unknown");
  const chosen = selected ? data?.list.find((b) => b.id === selected) : data?.list[0];
  const matched = useMemo(
    () =>
      new Map(
        data?.list.map((b) => [b.id, limits.status === "ready" ? stationThresholds(b, limits.data) : []]) ??
          [],
      ),
    [data, limits.status, limits.data],
  );
  const withThreshold = data?.list.find((b) => matched.get(b.id)?.length);
  const withDam = data?.list.find((b) => b.reservoirs.length > 0);
  const withRoad = data?.list.find((b) => b.closures.length > 0);
  const comparable = dams.filter((d) => d.delta != null).sort((a, b) => a.delta! - b.delta!);
  const drop = comparable.find((d) => d.delta! < 0);
  const dropBasin =
    drop && data?.list.find((b) => b.reservoirs.some((d) => d.reservoir_id === drop.reservoir_id));
  const { shown: valid, newest, aged } = currentNotices(notices.rows, now);
  const outages = alerts?.filter(
    (a) =>
      /停水|限水|減壓供水|分區供水/.test(a.term) &&
      a.sent_ts > 0 &&
      a.sent_ts * 1000 <= now &&
      a.expires_ts * 1000 > now,
  );
  const supply = valid.filter((n) => n.alert_label && n.alert_label !== "正常");
  return (
    <div className="ms-brief mw-panel">
      <section className="ms-insight">
        <div className="ms-brief-title">
          <span>供水安全 · {today}</span>
          <span>{loading ? "更新中…" : "臺灣時間"}</span>
        </div>
        <h3>
          {drop
            ? (drop.name || drop.reservoir_id) + " 一週下降 " + Math.abs(drop.delta!) + " 個百分點"
            : comparable.length
              ? "可比水庫均未低於上週同期"
              : loading
                ? "正在核對水庫紀錄"
                : "同庫同期資料不足"}
        </h3>
        <p>
          {drop ? "可比水庫中降幅最大，由 " + drop.previous + "% 降至 " + drop.ratio.toFixed(1) + "%。" : ""}
          供水限制以主管機關公告為準。
        </p>
        <div className="mw-stats">
          <div>
            <small>近 24 小時</small>
            <b>{dams.length || "—"} 座</b>
          </div>
          <div>
            <small>可比上週</small>
            <b>{comparable.length || "—"} 座</b>
          </div>
          <div>
            <small>蓄水率下降</small>
            <b>{comparable.length ? comparable.filter((d) => d.delta! < 0).length + " 座" : "—"}</b>
          </div>
        </div>
        <div className="mw-notice">
          <div className="mw-off">
            <b>台水即時停水</b>
            {" · "}
            {wateroff.status === "ready"
              ? cases.length + " 件 · " + stamp(wateroff.lastSuccessAt) + " 讀取"
              : wateroff.status === "unknown"
                ? "讀取中"
                : "未能取得"}
            {cases.slice(0, allCases ? cases.length : 3).map((c) => (
              <div key={c.id}>
                {c.area} · {c.count} · {c.kind}
                {c.repair ? " · 漏水搶修" : ""}
                <br />
                <small>
                  {c.start} 至 {c.end}（預計）
                </small>
                {c.scope && <div>{c.scope}</div>}
              </div>
            ))}
            {cases.length > 3 && (
              <button onClick={() => showCases(!allCases)}>
                {allCases ? "收合案件" : "查看全部 " + cases.length + " 件"}
              </button>
            )}
            <a href="https://web.water.gov.tw/wateroff/" target="_blank" rel="noreferrer">
              台水公告查詢 ↗
            </a>
            <small>僅計有起訖時間的進行中案件。</small>
          </div>
          <b>供水公告</b>　{valid.length ? supply.length + " 區有提醒或措施" : "缺近期水情燈號"}
          <br />
          {valid.map((n) => (
            <div key={n.region_name}>
              {n.region_name} · {n.alert_label ?? "未列說明"} · 公告 {n.published_date ?? "日期未知"}
            </div>
          ))}
          {aged && newest != null && (
            <small>
              資料庫最後更新於 {localDay(newest)}。水利署未發布新公告時不會重寫，以上為目前最新公告，
              是否仍有效以水利署為準。
            </small>
          )}
          <div>
            {outages ? "另查災防警報有 " + outages.length + " 則停限水相關通報。" : "有效警報未就緒。"}
            {"與台水可能重複，不加總。"}
          </div>
          {outages?.map((a) => (
            <div key={a.id}>
              {a.headline || a.term} · {a.area_desc || a.county}
            </div>
          ))}
        </div>
        <details>
          <summary>各庫蓄水率與一週變化（由低到高）</summary>
          {dams.map((item) => (
            <StorageRow key={item.reservoir_id} item={item} locate={locate} />
          ))}
          <small>
            水利署最新資料取近 24
            小時有蓄水率的水庫。與同庫七日前差一小時內的最近讀值比較，分母採現行有效容量。無可比資料不計入變化。
          </small>
        </details>
      </section>
      <div className="ms-brief-title">
        <b>流域聯查</b>
        <span>{data?.list.length ?? "—"} 個有資料的流域</span>
      </div>
      {missing.length > 0 && <small>未能讀取 {missing.join("、")}，其餘來源仍可查。</small>}
      {selected && !chosen && <button onClick={() => select("")}>所選流域已無資料，返回自動選區</button>}
      {chosen ? (
        <>
          <select aria-label="選擇流域" value={chosen.id} onChange={(e) => select(e.target.value)}>
            {data?.list.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} · {b.count} 項來源{b.pair?.road ? " · 鄰近封路" : b.pair ? " · 雨量與水深" : ""}
              </option>
            ))}
          </select>
          <div className="ms-links">
            <button aria-pressed={!selected} onClick={() => select("")}>
              自動選區
            </button>
            {withDam && <button onClick={() => select(withDam.id)}>有水庫的流域</button>}
            {dropBasin && <button onClick={() => select(dropBasin.id)}>降幅最大水庫所在流域</button>}
            {withThreshold && <button onClick={() => select(withThreshold.id)}>有警戒值的流域</button>}
            {withRoad && <button onClick={() => select(withRoad.id)}>有封路通報</button>}
          </div>
          <Flow b={chosen} locate={locate} thresholds={matched.get(chosen.id) ?? []} limitsStatus={limits.status} />
        </>
      ) : (
        <small>{loading ? "正在比對五項來源…" : "無可用流域配對，請查看上方水庫清單。"}</small>
      )}
      <details>
        <summary>流域與觀測方法</summary>
        <p>
          政府資料開放授權條款第 1 版 ·{" "}
          <a href="https://data.gov.tw/dataset/6050" target="_blank" rel="noreferrer">
            台水停水資訊
          </a>
          、
          <a href="https://data.gov.tw/dataset/36692" target="_blank" rel="noreferrer">
            水利署警戒水位值
          </a>
          。警戒值僅供交叉核對，資料缺欄不補零。
          {limits.status === "ready" ? "已讀 " + limits.data.length + " 筆參考值。" : "未取得警戒值。"}
        </p>
        水利署流域界內按位置配對。優先列出相鄰雨量、水深、封路，再依來源數與最大水位升幅排序。
        {data && (
          <>
            {" "}
            本次 {data.total} 筆中有 {data.outside} 筆未歸區。
          </>
        )}
        近 30 分鐘雨量和感測水深均大於零、時間差不超過 20
        分鐘、相距三公里內才配對，再查一公里內當時已開始、目前仍有效的 TDX
        封閉點。正值不代表淹水。河川以同站約三小時前後 33
        分鐘內的最近觀測比較，排除檢核失敗，未附檢核結果仍列示。水位上升不代表超過警戒。
      </details>
    </div>
  );
}
