import { useState } from "react";
import { Bookmark, Check, ChevronDown, ChevronUp, Copy, LocateFixed, MessageSquarePlus, RotateCcw, Share2 } from "lucide-react";
import { useLocale } from "../state/localeStore";
import { type Activity, isActivityBusy } from "./researchActivity";
import type { StudyArea, StudySlice, StudyView } from "./studyReviewModel";
import "./studyReview.css";

export function StudyLog({ history }: { history: readonly Activity[] }) {
  const { t } = useLocale();
  const current = history[0];
  if (!current) return null;
  return <details className="study-log">
    <summary>{t("research.review.log")} · {history.length}<span aria-busy={isActivityBusy(current)}>{current.title}</span></summary>
    <ol>{history.map((entry, i) => <li key={i} data-phase={entry.phase}>{entry.title}{entry.detail && <small>{entry.detail}</small>}</li>)}</ol>
  </details>;
}

type Props = {
  slices: StudySlice[]; current: StudySlice; area: string | null; studyId: string;
  onSwitch: (id: string) => void; onFocus: (id: string, area: StudyArea) => void;
};

function recall(key: string): StudyView | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return typeof value?.area === "string" && typeof value?.year === "number" && typeof value?.radius === "number" ? value : null;
  } catch { return null; }
}

export function StudyReview({ slices, current, area, studyId, onSwitch, onFocus }: Props) {
  const { t } = useLocale();
  const key = `pulse.study.view.v1:${studyId}:${current.snapshot}`;
  const [saved, setSaved] = useState(() => recall(key));
  const [compact, setCompact] = useState(false);
  const [notice, setNotice] = useState("");
  const [action, setAction] = useState<"ask" | "card" | null>(null);
  const selected = current.areas.find(r => r.name === area) ?? current.areas.find(r => r.name === "臺北市") ?? current.areas[0]!;
  const match = (year: number, radius: number) => slices.find(s => s.year === year && s.radius === radius);
  const alternate = slices.find(s => s.year !== current.year && s.radius === current.radius);
  const other = alternate?.areas.find(r => r.name === selected.name);
  const flip = (a: StudyArea, b: StudyArea) => a.gap !== null && b.gap !== null && a.gap * b.gap < 0;
  const opposite = current.areas.filter(r => flip(selected, r) && r.cells.every(c => c.total >= 100));
  const format = (gap: number | null) => gap === null ? t("research.review.empty") : (gap > 0 ? "+" : "") + gap.toFixed(2);
  const params = { year: String(current.year), radius: String(current.radius), area: selected.name };
  const question = t(action === "card" ? "research.review.draft" : "research.review.follow", params);
  const save = () => {
    const value = { year: current.year, radius: current.radius, area: selected.name };
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      setSaved(value); setNotice(t("research.review.saved"));
    } catch { setNotice(t("research.review.failed")); }
  };
  const restore = () => {
    const slice = saved && match(saved.year, saved.radius);
    const row = slice && slice.areas.find(r => r.name === saved.area);
    if (!slice || !row) return;
    onSwitch(slice.id); onFocus(slice.id, row); setNotice("");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(question); setNotice(t("research.review.copied")); }
    catch { setNotice(t("research.review.copyFail")); }
  };
  const focus = (r: StudyArea) => { onFocus(current.id, r); setNotice(""); };
  return <section className="study-review" aria-label={t("research.review.review")}>
    <div className="study-heading">
      <h3>{t("research.review.title")}</h3>
      <button aria-expanded={!compact} onClick={() => setCompact(!compact)}>
        {compact ? <ChevronDown size={13}/> : <ChevronUp size={13}/>}
        {t(compact ? "research.review.open" : "research.review.close")}
      </button>
    </div>
    {compact && <button className="study-summary" onClick={() => focus(selected)}>
      <LocateFixed size={13}/> {selected.name} · {current.year} · {current.radius} m
      <b>{format(selected.gap)} {selected.gap !== null && t("research.review.pp")}</b>
    </button>}
    <div hidden={compact}>
    <small>{t("research.review.window")}</small>
    <div className="study-controls">
      <label>{t("research.review.area")}
        <select value={selected.name} onChange={e => focus(current.areas.find(r => r.name === e.target.value)!)}>
          {current.areas.map(r => <option key={r.name}>{r.name}</option>)}
        </select>
      </label>
      <div role="group" aria-label={t("research.review.radius")} className="study-segments">
        {[100,300,500].map(radius => {
          const slice = match(current.year, radius);
          return <button key={radius} disabled={!slice} title={!slice ? t("research.review.unavailable") : undefined}
            aria-pressed={current.radius === radius} onClick={() => { if (slice) onSwitch(slice.id); setNotice(""); }}>{radius} m</button>;
        })}
      </div>
    </div>
    <div className="study-years" role="group" aria-label={t("research.review.compare")}>
      {[2025,2026].map(year => {
        const slice = match(year, current.radius);
        const row = slice?.areas.find(r => r.name === selected.name);
        return <button key={year} aria-label={t("research.review.year")+" "+year+" · "+(row ? format(row.gap) : t("research.review.unavailable"))} disabled={!slice} aria-pressed={year === current.year}
          onClick={() => { if (slice) onSwitch(slice.id); setNotice(""); }}>
          <span>{year}{year === current.year && <Check size={12}/>}</span>
          <b>{row ? format(row.gap) : "—"}</b>
          {!row && <small>{t("research.review.unavailable")}</small>}
        </button>;
      })}
    </div>
    <small>{t("research.review.diff")} · {t("research.review.pp")}</small>
    {selected.gap !== null && selected.cells.every(c => c.total >= 100) && <p className="study-interpretation">
      {t(selected.gap > 0 ? "research.review.early" : selected.gap < 0 ? "research.review.late" : "research.review.equal")}
    </p>}
    <div aria-live="polite" className="study-bars">
      {selected.cells.map(({ n,total,pct }, i) => <button key={i} onClick={() => focus(selected)}
        title={t("research.review.locate", { area: selected.name })}>
        <span>0{7+i}:00</span><span>{n.toLocaleString("en-US")} / {total.toLocaleString("en-US")}</span><strong>{pct === null ? t("research.review.empty") : pct.toFixed(2)+"%"}</strong>
        <span className="study-track"><i style={{ width: (pct ?? 0)+"%" }}/></span>
      </button>)}
    </div>
    <small>{t("research.review.nearby")}</small>
    {selected.cells.some(c => c.total < 100) && <p className="study-warning">{t("research.review.low")}</p>}
    {other && flip(selected, other) && <p className="study-warning">{t("research.review.flip")}</p>}
    <details><summary>{t("research.review.reverse")} · {opposite.length}</summary>
      <small>{t(opposite.length ? "research.review.other" : "research.review.noOther")}</small>
      {opposite.map(row => <button className="study-example" key={row.name} onClick={() => focus(row)}>
        <LocateFixed size={13}/>{row.name}<b>{format(row.gap)}</b></button>)}
    </details>
    <details><summary>{t("research.review.limits")}</summary><small>{t("research.review.source")}</small><p>{t("research.review.limit")}</p><code>{current.snapshot}</code></details>
    <div className="study-actions">
      <button onClick={save}><Bookmark size={13}/>{t("research.review.save")}</button>
      <button onClick={restore} disabled={!saved || !match(saved.year,saved.radius)}><RotateCcw size={13}/>{t("research.review.restore")}</button>
      <button aria-expanded={action === "ask"} onClick={() => { setNotice(""); setAction(action === "ask" ? null : "ask"); }}><MessageSquarePlus size={13}/>{t("research.review.extend")}</button>
      <button aria-expanded={action === "card"} onClick={() => { setNotice(""); setAction(action === "card" ? null : "card"); }}><Share2 size={13}/>{t("research.review.card")}</button>
    </div>
    {action && <div className="study-preview">
      {action === "card" && <><b>{selected.name} · {current.year} · {current.radius} m</b>
        <p>{t("research.review.diff")}　{format(selected.gap)} {selected.gap !== null && t("research.review.pp")}</p>
        {selected.cells.map((c,i) => <div key={i}>0{7+i}:00　{c.n} / {c.total}</div>)}
        <small>{t("research.review.source")} {t("research.review.limit")} {t("research.review.local")}</small></>}
      <p>{question}</p><button onClick={() => void copy()}><Copy size={13}/> {t("research.review.copy")}</button>
    </div>}
    <small role="status">{notice}</small>
    </div>
  </section>;
}
