import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronRight, MapPin } from "lucide-react";
import { MONITOR_CARD_META } from "./monitorCardMeta";
import type { MonitorWidgetId } from "./monitorLayout";
import { stamp } from "./ObservationDesk";
import { plainHeadline, sortItems, type PlainChart, type PlainItem, type PlainPlace } from "./livelihoodItems";
import { noteFor, summaryFor, type AiNote } from "./aiBrief";
import { topicLabel, type BriefTopic, type Topic } from "./monitorTopics";
import { findPlace, usePlainMarkers } from "./plainMap";
import { useAiBrief, usePlainItems, type PlainGroup, type PlainInputs } from "./usePlainItems";

type Locate = (lon: number, lat: number) => void;
const lifted = (i: PlainItem) => i.state === "affected" || i.state === "unusual";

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

function Places({ places, locate }: { places: PlainPlace[]; locate?: Locate }) {
  return (
    <span className="mp-places">
      {places.map((p) =>
        locate && (p.county || p.lon != null) ? (
          <button
            key={p.label}
            title="在地圖上看"
            onClick={() => void findPlace(p).then((hit) => { if (hit) locate(hit[0], hit[1]); }).catch(() => undefined)}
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

function Table({ table }: { table: NonNullable<PlainItem["table"]> }) {
  const [all, setAll] = useState(false);
  return (
    <div className="mp-table">
      <table>
        <thead><tr>{table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {(all ? table.rows : table.rows.slice(0, table.lead)).map((r) => (
            <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>
          ))}
        </tbody>
      </table>
      <button className="mp-jump" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "只看主要縣市" : `看全部 ${table.rows.length} 個縣市`}</button>
      <p className="mp-note">{table.note}</p>
    </div>
  );
}

const AiTag = () => <span className="mp-ai-tag">AI 整理・測試中</span>;
function Note({ note, at }: { note: AiNote; at: number }) {
  return (
    <aside className="mp-ai">
      <AiTag />
      <p>{note.text}</p>
      <small>
        來源：{note.sources.map((s, i) => <span key={s.url}>{i > 0 && "、"}<a href={s.url} target="_blank" rel="noreferrer nofollow">{s.title}</a></span>)}
        {" · "}{stamp(at)} 整理
      </small>
    </aside>
  );
}

function Item({ item, ai, locate, jump }: { item: PlainItem; ai: ReactNode; locate?: Locate; jump: (id: MonitorWidgetId) => void }) {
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
      {ai}
      {item.table && <Table table={item.table} />}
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
  return lifted(item) || item.pin ? (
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

/** 總覽的一類：有事的列出哪裡、為什麼；沒事的縮成一行。國家安全固定三項並列。 */
function Category({ group, locate, open }: { group: PlainGroup; locate?: Locate; open: (t: Topic) => void }) {
  const { topic, items, loading } = group;
  const name = topicLabel(topic);
  const pinned = items.find((i) => i.pin);
  const top = sortItems(items.filter((i) => !i.pin))[0];
  const go = <button className="mp-go" onClick={() => open(topic)} aria-label={`看${name}細節`}>看細節<ChevronRight size={14} aria-hidden="true" /></button>;
  if (loading || !top)
    return <div className="mp-item mp-quiet"><div className="mp-row"><span className="mp-name">{name}</span><span className="mp-line">讀取中…</span>{go}</div></div>;
  const trio = topic === "威脅" ? items.map((i) => i.short ?? `${i.name}：${i.title}`).join("、") : "";
  const head = plainHeadline(items);
  const hot = items.filter(lifted);
  if (!hot.length) {
    // 只要有一項讀得到就照實說平常，其餘列在後面；全部讀不到才標無法判斷。
    const calm = items.filter((i) => i.state === "normal" && !i.pin);
    const state = calm.length ? "normal" : "unknown";
    return (
      <div className="mp-item mp-quiet">
        <div className="mp-row">
          <span className="mp-name">{name}</span>
          <span className="mp-tag" data-state={state}>{state === "normal" ? "平常" : "無法判斷"}</span>
          <span className="mp-line">{trio || [pinned?.title ?? "", calm.map((i) => i.name).join("、") + (calm.length ? "都在平常範圍" : ""), head.note].filter(Boolean).join("；")}</span>
          {go}
        </div>
      </div>
    );
  }
  const why = top.rows.find((r) => r.label === "為什麼" || r.label === "在報什麼");
  return (
    <article className="mp-item">
      <header><span className="mp-name">{name}</span><span className="mp-tag" data-state={top.state}>{top.tag}</span>{go}</header>
      <h4>{(trio ? top.name : "") + top.title}</h4>
      <dl>
        {top.places && top.places.length > 0 && <div><dt>哪裡</dt><dd><Places places={top.places} locate={locate} /></dd></div>}
        {why && <div><dt>{why.label}</dt><dd>{why.text}</dd></div>}
        {pinned && <div><dt>{pinned.name}</dt><dd>{pinned.title}</dd></div>}
        {trio && <div><dt>三項一起看</dt><dd>{trio}</dd></div>}
        {!trio && hot.length > 1 && <div><dt>另外</dt><dd>{hot.slice(1).map((i) => i.brief ?? i.title).join("、")}</dd></div>}
        {!trio && head.note && <div><dt>其他</dt><dd>{head.note}</dd></div>}
      </dl>
    </article>
  );
}

function overviewTitle(groups: PlainGroup[]) {
  const items = groups.flatMap((g) => g.items).filter((i) => !i.pin);
  const count = (s: PlainItem["state"]) => items.filter((i) => i.state === s).length;
  const affected = count("affected"), unusual = count("unusual"), missing = count("unknown");
  return {
    title: affected ? `現在有 ${affected} 件事影響生活` : unusual ? `沒有影響生活的事，${unusual} 項和平常不同` : "目前都在平常範圍",
    note: [affected && unusual ? `另有 ${unusual} 項和平常不同` : "", missing ? `${missing} 項無法判斷` : ""].filter(Boolean).join("、"),
  };
}

/** 上層：有沒有異常、哪裡、為什麼。下層原有圖表卡由 MonitorPanel 照舊渲染，有異常的卡由 onOrder 回報。 */
export function PlainBoard({
  topic, inputs, now, locate, getMap, jump, open, onOrder, detail, detailOpen,
}: {
  /** null＝總覽 */
  topic: BriefTopic | null;
  inputs: PlainInputs;
  now: number;
  locate?: Locate;
  getMap?: () => mapboxgl.Map | null;
  jump: (id: MonitorWidgetId) => void;
  open: (t: Topic) => void;
  onOrder: (ids: MonitorWidgetId[]) => void;
  /** 收合的細節；展開才掛載，收合時不發請求 */
  detail: () => ReactNode;
  detailOpen: boolean;
}) {
  const groups = usePlainItems(topic, inputs, now);
  const brief = useAiBrief();
  const loading = groups.some((g) => g.loading);
  const [extraOpen, setExtraOpen] = useState(detailOpen);
  const [extraName, extraLine] = topic === "民生"
    ? ["水庫與河川", "各流域的蓄水、水位與雨量細節"] : ["比較數字", "各項分數、比較方法與資料限制"];
  const ready = groups.filter((g) => !g.loading).flatMap((g) => g.items);
  // now 每分鐘更新會重建 items；標記與排序只在內容真的變了才重做。
  const key = JSON.stringify(ready.filter(lifted).map((i) => [i.id, i.card, i.state, i.mark, i.places]));
  const marked = useMemo(() => ready.filter(lifted), [key]);
  usePlainMarkers(marked, getMap);
  useEffect(() => { onOrder(marked.flatMap((i) => (i.card ? [i.card] : []))); }, [marked, onOrder]);
  const head = topic ? plainHeadline(ready) : overviewTitle(groups);
  const name = topic ? topicLabel(topic) : "總覽";
  const summary = topic || loading ? null : summaryFor(brief, ready.filter(lifted), now);
  return (
    <section className="mp" aria-label={name + "現況"} aria-busy={loading}>
      <h3>{loading ? `正在確認${topic ? name : ""}現況…` : head.title}</h3>
      {!loading && <p className="mp-note">{[head.note, stamp(now)].filter(Boolean).join(" · ")}</p>}
      {summary && <aside className="mp-ai mp-ai-top"><AiTag /><p>{summary}</p></aside>}
      {topic
        ? !loading && ready.map((i) => {
            const note = lifted(i) ? noteFor(brief, i, now) : null;
            return <Item key={i.id} item={i} ai={note && brief && <Note note={note} at={brief.generatedAt} />} locate={locate} jump={jump} />;
          })
        : [...groups]
            .sort((a, b) => rank(a) - rank(b))
            .map((g) => <Category key={g.topic} group={g} locate={locate} open={open} />)}
      {topic && (
        <details className="mp-item mp-quiet" open={extraOpen} onToggle={(e) => setExtraOpen(e.currentTarget.open)}>
          <summary><span className="mp-name">{extraName}</span><span className="mp-line">{extraLine}</span></summary>
          {extraOpen && detail()}
        </details>
      )}
    </section>
  );
}
const rank = (g: PlainGroup) =>
  g.items.some((i) => i.state === "affected") ? 0 : g.items.some((i) => i.state === "unusual") ? 1 : 2;
