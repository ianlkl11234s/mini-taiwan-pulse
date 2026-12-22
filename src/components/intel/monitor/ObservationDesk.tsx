import { useEffect, useState } from "react";
import { MapPin, Play, Pause, Layers, ArrowLeft } from "lucide-react";
import type { ActiveAlert } from "../../../data/alertsLoader";
import type { PowerDailyTrendRow, PowerDashboard } from "../../../data/energyLoader";
import type { IntelQueryState } from "../../../hooks/useIntelPollingQuery";
import type { IntelCardEvent } from "../IntelCard";
import { matchesBulletin, reviewScore, related } from "./observation";
import { basinScore, days, replay, times } from "./replay";
import "./observation.css";

type Alerts = IntelQueryState<ActiveAlert[]>;
type Power = IntelQueryState<PowerDashboard | null>;
type Trend = IntelQueryState<PowerDailyTrendRow[]>;
export const stamp = (t: number | null) =>
  t && Number.isFinite(t) && Math.abs(t) <= 8640000000000000
    ? new Date(t + 28800000).toISOString().slice(5, 16).replace("T", " ")
    : "未知";
function bulletinTime(seconds: number | null) {
  if (!seconds || stamp(seconds * 1000) === "未知") return "未知";
  return new Date(seconds * 1000 + 28800000).toISOString().slice(0, 16).replace("T", " ");
}
export function health(q: Pick<Alerts, "status" | "lastSuccessAt">, now: number, minutes: number) {
  if (q.status === "denied") return "拒絕存取";
  if (q.status === "unknown") return "讀取中";
  if (q.status === "error") return q.lastSuccessAt ? "讀取錯誤 · 前值已過期" : "讀取錯誤";
  if (!q.lastSuccessAt) return "時間未知";
  return now - q.lastSuccessAt > minutes * 60000 ? "停更 · 已過期" : "已讀取";
}
/** 同一則特報會一再改版重發，舊版在來源仍是「有效」。只留每種特報、每個水庫的最新一版。 */
function latestVersions(rows: ActiveAlert[]) {
  const key = (a: ActiveAlert) =>
    a.headline?.includes("特報") ? a.term : a.term === "水庫放流" ? a.term + a.headline : a.id;
  const newest = new Map<string, number>();
  for (const a of rows) newest.set(key(a), Math.max(newest.get(key(a)) ?? 0, a.sent_ts));
  return rows.filter((a) => a.sent_ts === newest.get(key(a)));
}
export function alertRows(alerts: Alerts, now: number) {
  if (alerts.status !== "ready" && !(alerts.status === "error" && alerts.lastSuccessAt)) return [];
  return latestVersions([...new Map(alerts.data.map((a) => [a.id, a])).values()])
    .filter((a) => !a.expires_ts || a.expires_ts * 1000 > now)
    .sort((a, b) => b.severity - a.severity || b.sent_ts - a.sent_ts);
}
export function DailyNotes({
  alerts,
  now,
  onSelect,
  expanded = false,
}: {
  expanded?: boolean;
  alerts: Alerts;
  now: number;
  onSelect: (id: string) => void;
}) {
  const rows = alertRows(alerts, now);
  const daily = rows
    .filter((a, i) => rows.findIndex((b) => a.term === b.term && a.county === b.county) === i)
    .slice(0, 5);
  const state = health(alerts, now, 3);
  return (
    <div className="mon-analysis ma-daily">
      <div className="ma-line">
        <b>每日觀察</b>
        <span>{state === "已讀取" ? "嚴重度優先 · 含跨日" : state}</span>
      </div>
      {expanded && (
        <small>
          截至 {stamp(alerts.lastSuccessAt)}　以官方嚴重度、發布時間排序，最多五則。點選可看同一筆警報。
        </small>
      )}
      {daily.map((a) => (
        <button key={a.id} className="ma-row" onClick={() => onSelect(a.id)}>
          <strong>{a.severity >= 3 ? "嚴重" : "通報"}</strong>
          <b>
            {a.county} · {a.term}
            {expanded && (
              <small>
                　
                {!a.sent_ts
                  ? "發布未知"
                  : Math.floor((a.sent_ts + 28800) / 86400) < Math.floor((now / 1000 + 28800) / 86400)
                    ? "跨日持續"
                    : "今日發布"}
              </small>
            )}
          </b>
          <time>{stamp(a.sent_ts * 1000)}</time>
        </button>
      ))}
      {!daily.length && <p>{state === "已讀取" ? "目前無有效警報" : state}</p>}
      <small>同地同類取一則 · 未含完整解除紀錄</small>
      {expanded && (
        <>
          <p>觀察盲區　有效清單未提供完整解除史。回放中的到期只代表效期結束，取消通報單獨列出。</p>
          {state === "已讀取" && (
            <a
              className="ms-download"
              download={"monitor-" + new Date(now + 28800000).toISOString().slice(0, 10) + ".json"}
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(
                  JSON.stringify(
                    {
                      source: "get_active_alerts",
                      readAt: alerts.lastSuccessAt,
                      scope: "有效警報摘要，含跨日，不含完整解除紀錄。時間為 Unix 秒，讀取時間為毫秒。",
                      items: daily.map((a) => ({
                        area: a.county,
                        term: a.term,
                        severity: a.severity,
                        published: a.sent_ts || null,
                        occurred: a.occurred_ts || null,
                        expires: a.expires_ts || null,
                      })),
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              下載每日觀察 JSON
            </a>
          )}
        </>
      )}
    </div>
  );
}
export function AlertEvidence({
  alerts,
  now,
  id,
  news,
  onNews,
}: {
  alerts: Alerts;
  now: number;
  id: string;
  news?: IntelCardEvent[] | null;
  onNews?: (id: number) => void;
}) {
  const [category, setCategory] = useState("全部");
  const [selected, select] = useState(id);
  const rows = alertRows(alerts, now);
  const labels = ["全部", ...new Set(rows.map((a) => a.term))];
  const filter = labels.includes(category) ? category : "全部";
  const [sort, setSort] = useState("優先查閱");
  const [severeOnly, setSevereOnly] = useState(false);
  const state = health(alerts, now, 3);
  const ready = state === "已讀取";
  const ranked = rows
    .filter((a) => filter === "全部" || a.term === filter)
    .map((a) => ({ a, score: ready ? reviewScore(a, now) : null }));
  const severeCount = ranked.filter(({ a }) => a.severity >= 3).length;
  const shown = ranked.filter(({ a }) => !severeOnly || a.severity >= 3);
  if (sort === "最新發布") shown.sort((x, y) => y.a.sent_ts - x.a.sent_ts);
  else if (sort === "即將到期")
    shown.sort((x, y) => (x.a.expires_ts || Infinity) - (y.a.expires_ts || Infinity));
  else
    shown.sort(
      (x, y) =>
        Number(y.a.severity >= 3) - Number(x.a.severity >= 3) ||
        (y.score?.total ?? -1) - (x.score?.total ?? -1),
    );
  const current = shown.find(({ a }) => a.id === selected) ?? shown[0];
  const item = current?.a;
  const score = current?.score;
  const candidates =
    item && health(alerts, now, 3) === "已讀取"
      ? Array.from(new Map(news?.filter((e) => matchesBulletin(item, e)).map((e) => [e.id, e])).values())
      : [];
  return (
    <div className="mon-analysis">
      <div className="ma-line">
        <b>有效警報 · {rows.length || (state === "已讀取" ? 0 : "—")}</b>
        <span>
          {state} {stamp(alerts.lastSuccessAt)}
        </span>
      </div>
      <div className="ma-line">
        {labels.map((c) => (
          <button
            key={c}
            aria-pressed={c === filter}
            onClick={() => {
              setCategory(c);
              select("");
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="ma-line ma-sort">
          {["優先查閱", "最新發布", "即將到期"].map((v) => (
            <button
              key={v}
              aria-pressed={sort === v}
              onClick={() => {
                setSort(v);
                select("");
              }}
            >
              {v}
            </button>
          ))}
          <button
            aria-pressed={severeOnly}
            onClick={() => {
              setSevereOnly(!severeOnly);
              select("");
            }}
          >
            只看嚴重 {severeCount}
          </button>
        </div>
      )}
      {item ? (
        <>
          <div className="ma-summary">
            <div className="ma-line ma-priority">
              <b>{item.severity >= 3 ? "嚴重" : "通報"} · 查閱分</b>
              <output>
                {score?.total ?? "—"} <small>/ 100</small>
              </output>
              {score ? (
                <span>
                  等級 {score.level} ＋ 時效 {score.recent}
                </span>
              ) : (
                <span>{ready ? "時間或等級不完整" : "資料未更新"}，暫不計分</span>
              )}
            </div>
            <details className="ma-method">
              <summary>試算依據 · 僅供排序，非官方風險等級</summary>
              嚴重通報優先。資料等級 1–4 各計 20、40、60、80 分，來源未分級時載入器可能歸為 1。發布未滿 1
              小時加 20 分，1 至未滿 6 小時加 10 分。時間或等級無法確認時不計分。新聞數量不影響分數。
            </details>
          </div>
          <div className="ma-summary" key={item.id}>
            <b>
              {item.county} · {item.term}
            </b>
            <div className="ma-dates">
              <time>發布 {bulletinTime(item.sent_ts)}</time>
              <time>預計到期 {bulletinTime(item.expires_ts)}</time>
              <time>事件 {bulletinTime(item.occurred_ts)}</time>
            </div>
            {item.area_desc && item.area_desc !== item.county && (
              <details key={item.id}>
                <summary>完整示警範圍</summary>
                {item.area_desc}
              </details>
            )}
            <small>臺灣時間 · 來源資料截至時間未知</small>
            {(item.description || item.instruction) && (
              <details>
                <summary>查看原文與應變說明</summary>
                {item.description && <p>{item.description}</p>}
                {item.instruction && <p>{item.instruction}</p>}
              </details>
            )}
          </div>
          {news !== undefined && (
            <div className="ma-summary">
              <b>可能相關的新聞</b>　<small>同縣市、標題含警報類型，發布時段重疊。無法推斷因果。</small>
              {candidates.length ? (
                candidates.map((e) => (
                  <button className="ma-row" key={e.id} onClick={() => onNews?.(e.id)}>
                    <time>{stamp(e.published_ts * 1000)}</time>
                    <b>{e.title}</b>
                    <span>看新聞</span>
                  </button>
                ))
              ) : (
                <p>
                  {!news || state !== "已讀取" ? "來源未就緒，暫不比對" : "目前篩選下沒有足夠證據連結新聞"}
                </p>
              )}
            </div>
          )}
          <div className="ma-scroll mtp-scroll">
            {shown.map(({ a, score: points }) => (
              <button
                className="ma-row"
                key={a.id}
                aria-pressed={item.id === a.id}
                onClick={(e) => {
                  select(a.id);
                  e.currentTarget.closest(".ms-detail")?.scrollTo({ top: 0 });
                }}
              >
                <span className="ma-points">
                  {a.severity >= 3 && <strong>嚴重 </strong>}
                  {points ? points.total + " 分" : "未計分"}
                </span>
                <b>
                  {a.county} · {a.term}
                </b>
                <time>
                  {sort === "即將到期" ? "到期 " : "發布 "}
                  {stamp((sort === "即將到期" ? a.expires_ts : a.sent_ts) * 1000)}
                </time>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>{rows.length ? "此篩選沒有符合的警報" : ready ? "目前無有效警報" : state}</p>
      )}
      <small>災防科技中心＋氣象署 · 每分鐘查詢，讀取時間含快取</small>
    </div>
  );
}
export function PowerEvidence({ power, trend, now }: { power: Power; trend: Trend; now: number }) {
  const point =
    power.status === "ready" || (power.status === "error" && power.lastSuccessAt) ? power.data?.status : null;
  const observed = Date.parse(point?.observed_at ?? "");
  const status = health(power, now, 15);
  const today = Math.floor((now + 28800000) / 86400000) * 86400 - 28800;
  const history =
    trend.status === "ready"
      ? trend.data
          .filter((r) => r.day_ts < today && r.snap_cnt >= 144 && Number.isFinite(r.peak_load_mw))
          .sort((a, b) => b.day_ts - a.day_ts)
      : [];
  const latest = history[0];
  const prior = history.find((r) => latest && r.day_ts === latest.day_ts - 604800);
  const diff = latest && prior ? latest.peak_load_mw - prior.peak_load_mw : null;
  return (
    <div className="mon-analysis">
      <div className="ma-line">
        <b>全台負載 · {point?.curr_load_mw?.toLocaleString("en-US") ?? "—"} MW</b>
        <span>
          {status !== "已讀取"
            ? status
            : !point
              ? "未涵蓋"
              : !Number.isFinite(observed)
                ? "時間未知"
                : now - observed > 1200000
                  ? "停更 · 已過期"
                  : status}
        </span>
      </div>
      <span>
        台電觀測 {stamp(observed)}　讀取 {stamp(power.lastSuccessAt)}
      </span>
      <div className="ma-summary">
        <b>最近完整日尖峰 · {latest ? stamp(latest.day_ts * 1000).slice(0, 5) : "—"}</b>
        <div>
          {latest?.peak_load_mw.toLocaleString("en-US") ?? "—"} MW　
          <strong>
            {diff === null
              ? "缺少同星期對照"
              : "較前週同日 " + (diff > 0 ? "+" : "") + diff.toLocaleString("en-US") + " MW"}
          </strong>
        </div>
        <small>僅比較每日尖峰。即時負載缺少八週同時段樣本，未判異常。</small>
      </div>
      <div className="ma-line">
        完整日 {history.length} 天 · 每天至少 144 筆<span>{health(trend, now, 65)}</span>
      </div>
      {history.slice(0, 8).map((r) => (
        <div className="ma-row" key={r.day_ts}>
          <time>{stamp(r.day_ts * 1000).slice(0, 5)}</time>
          <i
            style={{
              width: (100 * r.peak_load_mw) / Math.max(1, ...history.map((h) => h.peak_load_mw)) + "%",
            }}
          />
          <b>{r.peak_load_mw.toLocaleString("en-US")} MW</b>
        </div>
      ))}
    </div>
  );
}
export function EventReplay() {
  const [step, seek] = useState(5);
  const [day, setDay] = useState(days[0]!);
  const [playing, play] = useState(false);
  const [split, setSplit] = useState(false);
  const [map, setMap] = useState(false);
  const [filter, choose] = useState("全部");
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      seek(step + 1);
      if (step + 1 === times.length - 1) play(false);
    }, 1600);
    return () => clearTimeout(timer);
  }, [playing, step]);
  const { now, rows, values, ref, state, threshold } = replay(day, step);
  const basin = basinScore(rows, now);
  const shown = rows.filter(
    (r) => filter === "全部" || (r.end !== null && r.end <= now ? "解除" : "持續") === filter,
  );
  const anchor = shown.find((r) => r.id === "R01") ?? shown.find((r) => r.id === "H03");
  const linked = anchor ? shown.filter((r) => r === anchor || related(anchor, r)) : [];
  const grouped = !split && linked.length > 1;
  const locations = shown.filter((r) => r.point);
  return (
    <div className="mon-analysis ma-replay">
      <div className="ma-line">
        <strong>合成回放</strong>
        <select
          aria-label="回放日期"
          value={day}
          onChange={(e) => {
            setDay(e.target.value);
            seek(5);
            play(false);
            choose("全部");
            setMap(false);
          }}
        >
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <button
          aria-label={playing ? "暫停回放" : "播放回放"}
          onClick={() => {
            if (step === times.length - 1) seek(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {times[step]}
        </button>
        <span>僅此卡</span>
      </div>
      <div className="ma-line">
        <b>烏來　{values[step]} mm/h</b>
        <strong>
          {state}　{ref.delta > 0 ? "+" : ""}
          {ref.delta} mm/h
        </strong>
        <span>
          中位 {ref.median} · {ref.count} 日
        </span>
      </div>
      <div className="ma-summary ma-basin">
        <div className="ma-line ma-priority">
          <b>新店溪 · 合成訊號分</b>
          <output>
            {basin.total} <small>/ 100</small>
          </output>
        </div>
        <div className="ma-factors">
          {basin.factors.map((f) => (
            <span key={f.label} data-active={f.points > 0}>
              {f.label} +{f.points}
            </span>
          ))}
        </div>
        <details>
          <summary>依回放時刻計算 · 非實際災情</summary>只計入已收到且仍有效的同流域水情訊號。雨量站
          40、水位站 30、道路通報 30，各計一次。僅測試訊號匯集程度，清單篩選不改變分數。
        </details>
      </div>
      <div className="ma-plot">
        {times.map((t, i) => (
          <button
            key={t}
            aria-label={t}
            aria-pressed={step === i}
            onClick={() => {
              seek(i);
              play(false);
            }}
          >
            <i style={{ height: (values[i] ?? 0) + "px" }} />
            {t}
          </button>
        ))}
        <div style={{ bottom: threshold + 22 }} />
      </div>
      <small>
        同星期同時段 P10–90　{ref.low.toFixed(1)}–{ref.high.toFixed(1)}　連續兩次 ≥ {threshold.toFixed(1)}{" "}
        mm/h
      </small>
      <div className="ma-line">
        {["全部", "持續", "解除"].map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => choose(f)}>
            {f}
          </button>
        ))}
        <button onClick={() => setSplit(!split)}>
          <Layers />
          {split ? "合併" : "拆分"}
        </button>
        <button onClick={() => setMap(!map)} disabled={!locations.length && !map}>
          {map ? <ArrowLeft /> : <MapPin />}
          {map ? "返回" : "定位"}
        </button>
      </div>
      {!shown.length ? (
        <p>{rows.length ? "此狀態沒有事件" : "目前無可靠異常"}</p>
      ) : map ? (
        <>
          <small>合成測點 · 北朝上，非真實災區</small>
          <svg viewBox="0 0 320 145" role="img" aria-label="合成位置示意">
            <path
              d="M0 36H320M0 72H320M0 108H320M80 0V145M160 0V145M240 0V145"
              stroke="currentColor"
              opacity=".2"
            />
            {locations.map((r) => {
              const [x, y] = r.point!;
              return (
                <g
                  key={r.id}
                  transform={"translate(" + (20 + (x - 121.44) * 950) + " " + (18 + (25.17 - y) * 370) + ")"}
                >
                  <circle r="3" fill="currentColor" />
                  <text x="8" y="3" fill="currentColor">
                    {r.place} {x}°E {y}°N
                  </text>
                </g>
              );
            })}
          </svg>
        </>
      ) : (
        <>
          {grouped && (
            <b>
              新店溪 · {linked.length} 來源可能相關 <small>同區同類、時段重疊，因果未知</small>
            </b>
          )}
          <div className="ma-scroll mtp-scroll">
            {[...linked, ...shown.filter((r) => !linked.includes(r))].map((r) => (
              <div className={"ma-row" + (grouped && linked.includes(r) ? " ma-linked" : "")} key={r.id}>
                <time>{stamp(r.start).slice(-5)}</time>
                <b>
                  {split ? r.source + " · " : ""}
                  {r.place} {r.title} {r.value != null ? r.value + " " + r.unit : ""}
                  {r.received !== r.start && <small>　收到 {stamp(r.received).slice(-5)}</small>}
                </b>
                <strong>{r.end !== null && r.end <= now ? "解除 " + stamp(r.end).slice(-5) : "持續"}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
