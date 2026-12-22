import { useId, useRef, useCallback, useState, useEffect } from "react";
import { ChevronDown, ArrowLeft, MapPin, Play, Pause } from "lucide-react";
import { fetchDisasterAlertDates, type DisasterAlertDateInfo } from "../../../data/disasterAlertLoader";
import type { ActiveAlert } from "../../../data/alertsLoader";
import { TopicAnalysis, type TopicInputs } from "./TopicAnalysis";
import { topics, topicLabel, type BriefTopic, type Topic, type WatchValues } from "./monitorTopics";
import type { PressureIndexNow, SourceHealthSummary } from "../../../data/intelLoaders";
import type { PowerDashboard } from "../../../data/energyLoader";
import type { IntelQueryState } from "../../../hooks/useIntelPollingQuery";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { alertRows, EventReplay, health, stamp } from "./ObservationDesk";
import { localDay, loadHistory, phase, type DayNotice, type AlertBounds } from "./monitorHistory";
import type { MonitorWidgetId } from "./monitorLayout";
import { MONITOR_CARD_META } from "./monitorCardMeta";
import { MONITOR_SPLIT_VISIBLE_LAYOUT } from "./monitorSplitLayout";
import "./monitorSide.css";

type Alerts = IntelQueryState<ActiveAlert[]>;
type Power = IntelQueryState<PowerDashboard | null>;
type Sources = IntelQueryState<SourceHealthSummary>;
export type LagSamples = Map<string, number[]>;
export function useSourceSamples(open: boolean, sources: Sources) {
  const [samples, setSamples] = useState<LagSamples>(() => new Map());
  useEffect(() => {
    if (!open || sources.status === "denied" || sources.status === "unknown") {
      setSamples(new Map());
      return;
    }
    if (sources.status !== "ready") return;
    setSamples((previous) => {
      const next = new Map<string, number[]>();
      for (const r of sources.data.rows) {
        const key = r.feed_url || r.source;
        const current = previous.get(key) ?? [];
        next.set(
          key,
          r.lag_sec != null && Number.isFinite(r.lag_sec) && r.lag_sec >= 0
            ? [...current.slice(-59), r.lag_sec]
            : current,
        );
      }
      return next;
    });
  }, [open, sources.status, sources.data]);
  return samples;
}
type Target = (lon: number, lat: number, bounds?: AlertBounds) => void;
const emptyDates: DisasterAlertDateInfo[] = [];
const emptyDay: DayNotice[] = [];
const names = {
  alertBoard: "有效警報",
  timeline: "歷史警報與回放",
  triage: "每日觀察 · 警報摘要",
  powerCard: "供電歷史比較",
  situationOverview: "資料來源與延遲",
};
function CardFinder({ jump }: { jump: (id: MonitorWidgetId) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const matches = MONITOR_SPLIT_VISIBLE_LAYOUT.filter(({ i }) =>
    MONITOR_CARD_META[i].title.includes(query.trim()),
  );
  return (
    <div
      className="ms-finder"
      onMouseDown={(e) => {
        // Safari may blur the search field before a mouse click on a button.
        if ((e.target as Element).closest("button")) e.preventDefault();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (!open || e.nativeEvent.isComposing) return;
        if (e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input,.ms-results button"));
        const index = items.indexOf(e.target as HTMLElement);
        if (e.key === "Enter" && index === 0) {
          e.preventDefault();
          items[1]?.click();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => {
          setQuery("");
          setOpen(!open);
        }}
      >
        找卡片 <ChevronDown size={14} />
      </button>
      {open && (
        <div id={listId} className="ms-picker">
          <input
            autoFocus
            aria-label="搜尋卡片"
            placeholder="搜尋卡片名稱"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="ms-results mtp-scroll" key={query}>
            {matches.map(({ i }) => (
              <button
                type="button"
                key={i}
                onClick={() => {
                  setOpen(false);
                  jump(i);
                }}
              >
                {MONITOR_CARD_META[i].title}
              </button>
            ))}
            {!matches.length && <p>找不到符合的卡片</p>}
          </div>
        </div>
      )}
    </div>
  );
}
export function SideNav({
  topic,
  switchTopic,
  active,
  go,
  jump,
  alerts,
  power,
  now,
  sources,
  showMap,
}: {
  topic: Topic | null;
  switchTopic: (t: Topic | null) => void;
  showMap: () => void;
  active: MonitorWidgetId | null;
  go: (id: MonitorWidgetId | null) => void;
  jump: (id: MonitorWidgetId) => void;
  alerts: Alerts;
  power: Power;
  now: number;
  sources: Sources;
}) {
  const rows = alertRows(alerts, now);
  const severe = rows.filter((r) => r.severity >= 3).length;
  const alertState = health(alerts, now, 3);
  const point = power.data?.status;
  const age = now - Date.parse(point?.observed_at ?? "");
  const powerState = health(power, now, 15);
  const sourceState = health(sources, now, 3);
  const issue = sources.data.degraded + sources.data.lagging;
  return (
    <div className="ms-nav">
      <nav aria-label="側欄檢視">
        <button aria-pressed={!topic} onClick={() => switchTopic(null)}>
          總覽
        </button>
        {(Object.keys(topics) as Topic[]).map((t) => (
          <button key={t} aria-pressed={topic === t} onClick={() => switchTopic(t)}>
            {topicLabel(t)}
          </button>
        ))}
        <button className="ms-map" onClick={showMap}>
          看地圖
        </button>
        <CardFinder jump={jump} />
      </nav>
      {!active && !topic && (
        <div className="ms-strip">
          <button onClick={() => go("alertBoard")}>
            <span>有效警報</span>
            {alertState === "已讀取" ? (
              <>
                <b>
                  {rows.length}
                  <small> 則</small>
                </b>
                <span className={severe ? "ms-critical" : undefined}>
                  {rows.length ? `嚴重 ${severe} 則` : "無有效警報"}
                </span>
              </>
            ) : (
              <span className="ms-state">{alertState}</span>
            )}
          </button>
          <button onClick={() => go("powerCard")}>
            <span>全台用電</span>
            {powerState === "已讀取" && point?.curr_load_mw != null ? (
              <>
                <b>
                  {point.curr_load_mw.toLocaleString("en-US")}
                  <small> MW</small>
                </b>
                <span className={age > 1200000 ? "ms-late" : undefined}>
                  {Number.isFinite(age) && age >= 0
                    ? age > 1200000
                      ? "觀測已過期"
                      : stamp(Date.parse(point.observed_at)).slice(-5) + " 觀測"
                    : "觀測時間未知"}
                </span>
              </>
            ) : (
              <span className="ms-state">{powerState === "已讀取" ? "未涵蓋" : powerState}</span>
            )}
          </button>
          <button onClick={() => go("situationOverview")}>
            <span>正常新聞來源</span>
            {sourceState === "已讀取" && sources.data.total ? (
              <>
                <b>
                  {sources.data.ok}
                  <small> / {sources.data.total}</small>
                </b>
                <span className={issue ? "ms-late" : undefined}>
                  {issue
                    ? `${issue} 延遲或異常`
                    : sources.data.unknown
                      ? `${sources.data.unknown} 未知`
                      : "全部正常"}
                </span>
              </>
            ) : (
              <span className="ms-state">{sourceState === "已讀取" ? "未涵蓋" : sourceState}</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
export function SourceDetails({
  sources,
  alerts,
  power,
  now,
  samples,
}: {
  samples: LagSamples;
  sources: Sources;
  alerts: Alerts;
  power: Power;
  now: number;
}) {
  const [problems, setProblems] = useState(false);
  const rows = sources.status === "ready" ? sources.data.rows : [];
  const delays = rows
    .map((r) => r.lag_sec)
    .filter((n): n is number => n != null && Number.isFinite(n) && n >= 0)
    .sort((a, b) => a - b);
  const percentile = (p: number) =>
    delays.length ? Math.round(delays[Math.ceil(delays.length * p) - 1]! / 60) + " 分" : "未知";
  return (
    <div className="mon-analysis">
      {(
        [
          ["官方警報", alerts, 3],
          ["台電負載", power, 15],
          ["新聞來源", sources, 3],
        ] as const
      ).map(([label, q, age]) => (
        <div className="ma-row" key={label}>
          <b>{label}</b>
          <span>{health(q, now, age)}</span>
          <time>讀取 {stamp(q.lastSuccessAt)}</time>
        </div>
      ))}
      <small>清單讀取含快取。警報發生時間依原始欄位，供電與來源狀態各自更新。</small>
      <div className="ma-summary">
        <b>新聞來源延遲分布</b>　{delays.length} / {rows.length} 筆有延遲值
        <p>
          中位 {percentile(0.5)}　P90 {percentile(0.9)}
        </p>
        <small>比較各來源目前的延遲，排除未知值。</small>
      </div>
      <small>每個來源保留最近 60 筆讀值，滿 4 筆才計算。關閉監看即清除。</small>
      <div className="ma-line">
        <button aria-pressed={problems} onClick={() => setProblems(!problems)}>
          只看待確認
        </button>
        <span>上次成功 · 台北時間</span>
      </div>
      {rows
        .filter((r) => !problems || r.status !== "ok")
        .sort((a, b) => (b.lag_sec ?? -1) - (a.lag_sec ?? -1))
        .map((r, i) => {
          const values = [...(samples.get(r.feed_url || r.source) ?? [])].sort((a, b) => a - b);
          return (
            <div className="ma-row" key={i}>
              <span>{{ ok: "正常", lagging: "延遲", degraded: "異常", unknown: "未知" }[r.status]}</span>
              <b>
                {r.source}　
                <span className="ms-keep">
                  {r.lag_sec == null ? "—" : Math.round(r.lag_sec / 60) + " 分"}
                </span>
                <br />
                <small>
                  {values.length} 筆 ·{" "}
                  {values.length < 4
                    ? "樣本不足"
                    : "中位 " +
                      values[Math.ceil(values.length * 0.5) - 1] +
                      " 秒 ／ P90 " +
                      values[Math.ceil(values.length * 0.9) - 1] +
                      " 秒"}
                </small>
              </b>
              <time>{stamp(Date.parse(r.last_success_at ?? ""))}</time>
            </div>
          );
        })}
      {problems && rows.length > 0 && rows.every((r) => r.status === "ok") && <p>目前沒有待確認的來源</p>}
      {!rows.length && <p>{sources.status === "ready" ? "目前未涵蓋新聞來源" : health(sources, now, 3)}</p>}
    </div>
  );
}
function areaSummary(text: string) {
  const parts = text.split(/\s*\/\s*/).filter(Boolean);
  return parts.length > 1 ? parts[0] + " 等 " + parts.length + " 個範圍" : text;
}
function DayHistory({ now, locate }: { now: number; locate?: Target }) {
  const dates = useMonitorResource({
    open: true,
    queryKey: "monitor:alert-dates",
    load: fetchDisasterAlertDates,
    emptyData: emptyDates,
    intervalMs: 600000,
  });
  const [chosen, setDay] = useState(() => localDay(now - 86400000));
  const [playing, play] = useState(false);
  const [filter, setFilter] = useState("全部");
  const [minute, seek] = useState(1439);
  const [selected, select] = useState("");
  const today = localDay(now);
  const options = dates.data.filter((r) => r.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  const day = chosen;
  const load = useCallback(() => loadHistory(day), [day]);
  const history = useMonitorResource({
    open: !!day,
    queryKey: "monitor:history:" + day,
    emptyData: emptyDay,
    load,
    intervalMs: 600000,
  });
  const start = Date.parse(day + "T00:00:00+08:00");
  const limit = day === today ? Math.floor((now - start) / 60000) : 1439;
  const cursor = Math.min(limit, minute);
  const cutoff = Math.min(now, start + cursor * 60000 + 59999);
  const rows =
    history.status === "ready" ? history.data.filter((r) => r.sent !== null && r.sent <= cutoff) : [];
  const visible = rows.filter(
    (r) =>
      filter === "全部" ||
      (filter === "跨日"
        ? r.sent! < start
        : filter === "有效"
          ? ["有效", "跨日有效"].includes(phase(r, cutoff))
          : phase(r, cutoff) === filter),
  );
  const row = visible.find((r) => r.id === selected) ?? visible[0];
  useEffect(() => {
    if (!playing) return;
    if (cursor >= limit) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(Math.min(limit, cursor + 60)), 1100);
    return () => clearTimeout(timer);
  }, [cursor, limit, playing]);
  const change = (date: string) => {
    if (!date || date > today || date < "1900-01-01") return;
    play(false);
    setDay(date);
    select("");
    seek(1439);
    setFilter("全部");
  };
  const pos = row?.location;
  const issuedToday = rows.filter((r) => r.sent! >= start).length;
  const cancelled = rows.filter((r) => r.cancelled).length;
  const expired = rows.filter((r) => phase(r, cutoff) === "已到期").length;
  const query = history;
  return (
    <div className="mon-analysis">
      <div className="ma-line ms-date">
        <button onClick={() => change(localDay(start - 86400000))}>前日</button>
        <input
          type="date"
          aria-label="歷史警報日期"
          max={today}
          min="1900-01-01"
          value={day}
          onChange={(e) => change(e.target.value)}
        />
        <button disabled={day >= today} onClick={() => change(localDay(start + 86400000))}>
          次日
        </button>
        <button
          disabled={history.status !== "ready" || limit === 0}
          onClick={() => {
            if (cursor >= limit) seek(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "暫停" : "逐時播放"}
        </button>
      </div>
      <div className="ma-line">
        <b>截至 {stamp(cutoff).slice(-5)}</b>
        {history.status === "ready" && (
          <span>
            累計 {rows.length} 則 · 含跨日 {rows.filter((r) => r.sent! < start).length} 則
          </span>
        )}
      </div>
      <div className="ms-hours">
        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => (
          <button
            key={h}
            title={h === 24 ? "當日最後可查時間" : `截至 ${h} 時`}
            disabled={h < 24 && h * 60 > limit}
            aria-pressed={cursor === (h === 24 ? limit : h * 60)}
            onClick={() => {
              play(false);
              seek(h === 24 ? limit : h * 60);
            }}
          >
            {h === 24 ? "末" : String(h).padStart(2, "0")}
          </button>
        ))}
      </div>
      <small>災防科技中心 · 不含地震。依發布時間回看，無完整修訂史。到期不代表解除。</small>
      {query.status !== "ready" ? (
        <p>{health(query, now, 22)}</p>
      ) : (
        <>
          {dates.status === "ready" && !options.some((d) => d.date === day) && history.data.length > 0 && (
            <small>日期索引漏列此日，已直接查得紀錄。</small>
          )}
          <small>
            讀取 {stamp(history.lastSuccessAt)}（含快取） · 發布未知{" "}
            {history.data.filter((r) => r.sent === null).length} 則不入軸。
          </small>
          <div className="ma-line ms-tally">
            <b>當日新發 {issuedToday}</b>
            <b>已到期 {expired}</b>
            <b>取消通報 {cancelled}</b>
          </div>
          <div className="ma-line">
            {["全部", "跨日", "有效", "已到期", "取消通報"].map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f}
              </button>
            ))}
          </div>
          {row ? (
            <div className="ma-summary ms-notice">
              <strong>{phase(row, cutoff)}</strong>
              <b>
                {row.term} · {areaSummary(row.area)}
              </b>
              {areaSummary(row.area) !== row.area && (
                <details key={row.id}>
                  <summary>展開完整範圍</summary>
                  <p>{row.area}</p>
                </details>
              )}
              <dl className="ms-clocks">
                <div>
                  <dt>發布</dt>
                  <dd>{stamp(row.sent)}</dd>
                </div>
                <div>
                  <dt>生效</dt>
                  <dd>{stamp(row.effective)}</dd>
                </div>
                <div>
                  <dt>預計起始</dt>
                  <dd>{stamp(row.onset)}</dd>
                </div>
                <div>
                  <dt>預計到期</dt>
                  <dd>{stamp(row.expires)}</dd>
                </div>
              </dl>
              {pos && locate ? (
                <button onClick={() => locate(pos.lon, pos.lat, pos.bounds)}>
                  <MapPin />
                  {pos.point ? "定位來源點" : "定位範圍外框"}
                </button>
              ) : (
                <small>無可定位幾何或未連接地圖</small>
              )}
            </div>
          ) : (
            <p>
              {history.data.length ? "此時段與篩選條件沒有已知發布紀錄" : "查無當日資料，無法確認是否涵蓋。"}
            </p>
          )}
          {visible.map((r) => (
            <button
              key={r.id}
              className="ma-row"
              aria-pressed={r.id === row?.id}
              onClick={(e) => {
                select(r.id);
                e.currentTarget.closest(".ms-detail")?.scrollTo({ top: 0 });
              }}
            >
              <time>{stamp(r.sent)}</time>
              <b>
                {r.term} · {areaSummary(r.area)}
              </b>
              <span>{phase(r, cutoff)}</span>
            </button>
          ))}
        </>
      )}
    </div>
  );
}
export function SideReplay({ now, locate }: { now: number; locate?: Target }) {
  const [demo, setDemo] = useState(false);
  return (
    <div className="mon-analysis">
      <div className="ma-line">
        <button aria-pressed={!demo} onClick={() => setDemo(false)}>
          歷史警報
        </button>
        <button aria-pressed={demo} onClick={() => setDemo(true)}>
          合成流域回放
        </button>
      </div>
      {demo ? <EventReplay /> : <DayHistory now={now} locate={locate} />}
    </div>
  );
}
export function SideDetail({
  id,
  back,
  children,
}: {
  id: MonitorWidgetId;
  back: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="ms-detail mtp-scroll" key={id} aria-label={names[id as keyof typeof names]}>
      <div className="ma-line">
        <button className="ma-shortcut" onClick={back}>
          <ArrowLeft size={14} />
          返回卡片
        </button>
        <b>{names[id as keyof typeof names] ?? MONITOR_CARD_META[id].title}</b>
      </div>
      {children}
    </section>
  );
}

export function TopicBrief({
  openWater,
  inputs,
  topic,
  pressure,
  watch,
  news,
  now,
  jump,
  go,
}: {
  inputs: TopicInputs;
  openWater: () => void;
  topic: BriefTopic;
  pressure: IntelQueryState<PressureIndexNow>;
  watch: WatchValues;
  news: { day: string; count: number; severe: number; status: string };
  now: number;
  jump: (id: MonitorWidgetId) => void;
  go: (id: MonitorWidgetId) => void;
}) {
  const time = Date.parse(pressure.data.asof ?? "");
  const date =
    pressure.status !== "ready"
      ? health(pressure, now, 3)
      : !Number.isFinite(time) || time > now
        ? "時間待確認"
        : stamp(time) + (now - time > 3600000 ? " · 超過一小時" : "");
  return (
    <section className="ms-brief" aria-label={topicLabel(topic) + "摘要"}>
      <TopicAnalysis
        inputs={inputs}
        topic={topic}
        current={pressure.status === "ready" ? pressure.data : null}
        watch={watch}
        now={now}
        jump={jump}
      />
      {topic === "威脅" ? (
        <>
          <div className="ms-metrics">
            {topics.威脅.map((id, i) => {
              const m = watch[id];
              return (
                <button key={id} onClick={() => jump(id)}>
                  <span>{["共機活動", "船舶接近", "衛星過境"][i]}</span>
                  <b>
                    {m?.value ?? "—"} <small>{["架次", "艘", "次"][i]}</small>
                  </b>
                  <small>{m?.day ?? "無有效值"}</small>
                </button>
              );
            })}
          </div>
          <small>上列按各來源最新日期，船舶限有接近紀錄日。過境不代表偵察意圖。</small>
        </>
      ) : topic === "社會" ? (
        <>
          <div className="ms-brief-title">
            <b>新聞焦點</b>
            <span>{news.day} · 依目前篩選</span>
          </div>
          <div className="ms-news-count">
            {news.status === "ready" ? (
              <>
                共 <b>{news.count}</b> 則　嚴重度 ≥ 3 有 <b>{news.severe}</b> 則
              </>
            ) : news.status === "unknown" ? (
              "讀取中"
            ) : (
              "新聞資料未就緒"
            )}
          </div>
        </>
      ) : (
        <>
          <small>
            分項時間 {date} · 藍線為現值，刻度為平常中位數。{topic === "交通" && "空域活動上限 50 分。"}
          </small>
        </>
      )}
      <div className="ms-links">
        {topic !== "威脅" &&
          topics[topic].map((id) => (
            <button key={id} onClick={() => jump(id)}>
              {id === "timeline" ? "時間軸" : MONITOR_CARD_META[id].title}
            </button>
          ))}
        {(topic === "民生" || topic === "災防") && (
          <button className="ms-tool" onClick={openWater}>
            水情與供水
          </button>
        )}
        {topic === "災防" && (
          <button className="ms-tool" onClick={() => go("timeline")}>
            歷史回放
          </button>
        )}
        {topic === "社會" && (
          <button className="ms-tool" onClick={() => go("situationOverview")}>
            來源狀態
          </button>
        )}
      </div>
    </section>
  );
}
