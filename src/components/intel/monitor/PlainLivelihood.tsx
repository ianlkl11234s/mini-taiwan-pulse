import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { MapPin } from "lucide-react";
import { fetchFoodPriceDaily, fetchFoodPriceSummary, type FoodPriceDay, type FoodPriceSummary } from "../../../data/intelLoaders";
import { fetchErWaitTotal14d, type ErWaitTotal14dRow } from "../../../data/erHospitalLoader";
import { fetchInternetHealthTimeline, type InternetHealthTimelineSummary } from "../../../data/internetHealthLoader";
import type { PowerDashboard } from "../../../data/energyLoader";
import type { IntelQueryState } from "../../../hooks/useIntelPollingQuery";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { MONITOR_CARD_META } from "./monitorCardMeta";
import type { MonitorWidgetId } from "./monitorLayout";
import { getOutages } from "./publicMonitorFeeds";
import { stamp } from "./ObservationDesk";
import {
  erItem,
  foodItem,
  networkItem,
  plainHeadline,
  powerItem,
  sortItems,
  waterItem,
  type PlainChart,
  type PlainItem,
  type PlainPlace,
} from "./livelihoodItems";

type Locate = (lon: number, lat: number) => void;
const loadFood = () => fetchFoodPriceSummary(180);
const loadFoodDays = () => fetchFoodPriceDaily(60);
const none: never[] = [];

function useItems(now: number, power: IntelQueryState<PowerDashboard | null>) {
  const loadNetwork = useCallback(
    () => fetchInternetHealthTimeline({ range: "7d", source: "ripe_atlas", metric: "ping_success_ratio" }),
    [],
  );
  const water = useMonitorResource<Record<string, string>[]>({
    open: true, queryKey: "monitor:wateroff", intervalMs: 120000, emptyData: none, load: getOutages,
  });
  const er = useMonitorResource<ErWaitTotal14dRow[]>({
    open: true, queryKey: "topic:er", intervalMs: 5 * 60000, emptyData: none, load: fetchErWaitTotal14d,
  });
  const food = useMonitorResource<FoodPriceSummary[]>({
    open: true, queryKey: "topic:food", intervalMs: 60 * 60000, emptyData: none, load: loadFood,
  });
  const foodDays = useMonitorResource<FoodPriceDay[]>({
    open: true, queryKey: "plain:food-days", intervalMs: 60 * 60000, emptyData: none, load: loadFoodDays,
  });
  const network = useMonitorResource<InternetHealthTimelineSummary | null>({
    open: true, queryKey: "network-evidence:ripe-atlas:ping-success:7d", intervalMs: 5 * 60000, emptyData: null, load: loadNetwork,
  });
  const loading = [water, er, food, network, power].some((q) => q.status === "unknown");
  const items = useMemo(
    () =>
      sortItems([
        waterItem(water.status === "ready" ? water.data : null, now),
        foodItem(food.status === "ready" ? food.data : null, foodDays.status === "ready" ? foodDays.data : null, now),
        erItem(er.status === "ready" ? er.data : null, now),
        powerItem(power.status === "ready" ? power.data?.status : null, now),
        networkItem(network.status === "ready" ? network.data : null, now),
      ]),
    [now, water.status, water.data, food.status, food.data, foodDays.status, foodDays.data, er.status, er.data, power.status, power.data, network.status, network.data],
  );
  return { items, loading };
}

function Chart({ chart, title }: { chart: PlainChart; title: string }) {
  const { points, usual } = chart;
  const W = 560,
    H = 96,
    top = 18;
  const values = points.map((p) => p.value);
  const lo = Math.min(0, ...values),
    hi = Math.max(usual, ...values) || 1;
  const y = (v: number) => top + (H - top) * (1 - (v - lo) / (hi - lo || 1));
  const step = W / points.length;
  const last = points[points.length - 1]!;
  const x = (i: number) => 4 + (i * (W - 64)) / Math.max(1, points.length - 1);
  return (
    <figure className="mp-chart">
      <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label={`${title}。${chart.note}`}>
        <line className="mp-usual" x1="0" x2={W} y1={y(usual)} y2={y(usual)} />
        {chart.kind === "bars" ? (
          points.map((p, i) => (
            <g key={p.label} data-now={p.now || undefined}>
              <rect x={i * step + step * 0.2} y={y(p.value)} width={step * 0.6} height={Math.max(1, H - y(p.value))} rx="2" />
              <text className="mp-value" x={(i + 0.5) * step} y={H - 7}>{p.value.toLocaleString("zh-TW")}</text>
              <text className="mp-axis" x={(i + 0.5) * step} y={H + 15}>{p.label.replace(/（.*）/, "")}</text>
            </g>
          ))
        ) : (
          <g data-now>
            <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} />
            <circle cx={x(points.length - 1)} cy={y(last.value)} r="4" />
            <text className="mp-end" x={x(points.length - 1) + 9} y={y(last.value) + 4}>
              {(last.value > 0 ? "+" : "") + Math.round(last.value)}%
            </text>
            <text className="mp-axis mp-end" x="0" y={H + 15}>{points[0]!.label}</text>
            <text className="mp-axis" x={x(points.length - 1)} y={H + 15}>{last.label}</text>
          </g>
        )}
      </svg>
      <figcaption>{chart.note}</figcaption>
    </figure>
  );
}

async function findTown(place: PlainPlace) {
  const points = Object.values(
    (await import("../../../data/townRepresentativePoints.json")).default as unknown as Record<string, [number, number, string]>,
  );
  const norm = (s: string) => s.replace(/台/g, "臺");
  return points.find((p) => norm(p[2]) === norm(place.county + place.town)) ?? null;
}
function Places({ places, locate }: { places: PlainPlace[]; locate?: Locate }) {
  return (
    <span className="mp-places">
      {places.map((p) =>
        locate && p.town ? (
          <button
            key={p.label}
            title="在地圖上看"
            onClick={() => void findTown(p).then((hit) => { if (hit) locate(hit[0], hit[1]); }).catch(() => undefined)}
          >
            <MapPin size={13} aria-hidden="true" />
            {p.label}
          </button>
        ) : (
          <span key={p.label}>{p.label}</span>
        ),
      )}
    </span>
  );
}

function Item({ item, locate, jump }: { item: PlainItem; locate?: Locate; jump: (id: MonitorWidgetId) => void }) {
  const lifted = item.state === "affected" || item.state === "unusual";
  const more = item.rows.length > 0 || !!item.chart || !!item.card;
  const body = (
    <>
      <dl>
        {item.places && item.places.length > 0 && (
          <div><dt>哪裡</dt><dd><Places places={item.places} locate={locate} /></dd></div>
        )}
        {item.rows.map((r) => (
          <div key={r.label}><dt>{r.label}</dt><dd>{r.text}</dd></div>
        ))}
      </dl>
      {item.chart && <Chart chart={item.chart} title={item.title} />}
      {item.card && (
        <button className="mp-jump" onClick={() => jump(item.card!)}>看「{MONITOR_CARD_META[item.card].title}」圖表 ↓</button>
      )}
    </>
  );
  const head = (
    <>
      <span className="mp-name">{item.name}</span>
      <span className="mp-tag" data-state={item.state}>{item.tag}</span>
    </>
  );
  return lifted ? (
    <article className="mp-item">
      <header>{head}</header>
      <h4>{item.title}</h4>
      {body}
    </article>
  ) : more ? (
    <details className="mp-item mp-quiet">
      <summary>{head}<span className="mp-line">{item.title}</span></summary>
      {body}
    </details>
  ) : (
    <div className="mp-item mp-quiet"><div className="mp-row">{head}<span className="mp-line">{item.title}</span></div></div>
  );
}

/** 民生頁上層：有沒有異常、哪裡、為什麼。下層原有圖表卡由 MonitorPanel 照舊渲染，順序由 onOrder 回報。 */
export function PlainLivelihood({
  now, power, locate, jump, onOrder, water, waterOpen,
}: {
  now: number;
  power: IntelQueryState<PowerDashboard | null>;
  locate?: Locate;
  jump: (id: MonitorWidgetId) => void;
  onOrder: (ids: MonitorWidgetId[]) => void;
  /** 流域細節：展開才掛載，收合時不發請求 */
  water: () => ReactNode;
  waterOpen: boolean;
}) {
  const { items, loading } = useItems(now, power);
  const [open, setOpen] = useState(waterOpen);
  const flagged = items.filter((i) => i.state === "affected" || i.state === "unusual").flatMap((i) => (i.card ? [i.card] : []));
  const key = loading ? "" : flagged.join(",");
  useEffect(() => { onOrder(key ? (key.split(",") as MonitorWidgetId[]) : []); }, [key, onOrder]);
  const head = plainHeadline(items);
  return (
    <section className="mp" aria-label="民生現況" aria-busy={loading}>
      <h3>{loading ? "正在確認民生現況…" : head.title}</h3>
      {!loading && (
        <>
          <p className="mp-note">{[head.note, stamp(now)].filter(Boolean).join(" · ")}</p>
          {items.map((i) => <Item key={i.id} item={i} locate={locate} jump={jump} />)}
        </>
      )}
      <details className="mp-item mp-quiet" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary><span className="mp-name">水庫與河川</span><span className="mp-line">各流域的蓄水、水位與雨量細節</span></summary>
        {open && water()}
      </details>
    </section>
  );
}
