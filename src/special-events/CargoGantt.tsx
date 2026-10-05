import type { CSSProperties } from "react";
import type { CargoRow, CargoSegment, CargoView } from "./cargoData";
import { datePosition, segmentLayout } from "./cargoTimeline";
import "./cargoGantt.css";

export const KIND_LABELS = { sea: "海運", road: "陸運", storage: "停放", service: "整備", race: "賽事", unknown: "轉運未詳" };
export const TIMING_LABELS = { calendar: "賽程錨點", window: "推定窗口，非工期", approximate: "約略時間", report: "報導日期，非移動日期", undated: "日期未公開" };

interface Props {
  view: CargoView;
  cursor: string;
  selectedId: string | null;
  onSelect: (row: CargoRow, segment: CargoSegment) => void;
  onDate: (date: string) => void;
}

export function CargoGantt({ view, cursor, selectedId, onSelect, onDate }: Props) {
  const monthStart = Number(view.start.slice(5, 7));
  const monthEnd = Number(view.end.slice(5, 7));
  const months = Array.from({ length: monthEnd - monthStart + 1 }, (_, i) => `${view.start.slice(0, 4)}-${String(monthStart + i).padStart(2, "0")}-01`);
  const cursorPosition = datePosition(cursor, view.start, view.end);
  return <div className="cargo-scroll" role="region" aria-label="六套設備甘特圖" tabIndex={0}>
    <div className="cargo-chart">
      <div className="cargo-axis"><span>設備組 / 轉運先後</span><div className="cargo-track">
        {months.map(month => <button key={month} className="cargo-month" style={{ left: `${datePosition(month, view.start, view.end)}%` }} onClick={() => onDate(month < view.start ? view.start : month)}>{Number(month.slice(5, 7))} 月</button>)}
      </div></div>
      {view.rows.map((row, index) => <div className="cargo-row" key={row.id}>
        <div className="cargo-row-label"><span className="cargo-index">{String(index + 1).padStart(2, "0")}</span><div><strong>{row.label}</strong><small>{row.identity === "official-number" ? "官方套件編號 · 支援規劃" : row.identity === "context-alias" ? "按來源地命名 · 非官方編號" : "資料尚未公開"}</small></div></div>
        <div className="cargo-row-body">
          <div className="cargo-track cargo-lane">
            {months.map(month => <span key={month} className="cargo-grid" style={{ left: `${datePosition(month, view.start, view.end)}%` }} />)}
            {row.segments.map(segment => {
              const box = segmentLayout(segment, view.start, view.end);
              if (!box) return null;
              const point = segment.timing === "report";
              return <button key={segment.id} className={`cargo-bar cargo-${segment.kind} cargo-${segment.timing}${selectedId === segment.id ? " cargo-selected" : ""}`} style={{ left: `${box.left}%`, width: point ? 18 : `${box.width}%` } as CSSProperties} onClick={() => onSelect(row, segment)} title={`${segment.label} · ${TIMING_LABELS[segment.timing]}`} aria-label={`${row.label}：${segment.label}，${TIMING_LABELS[segment.timing]}`}>
                {point ? "◆" : <span>{segment.label}</span>}
              </button>;
            })}
            <span className="cargo-cursor" style={{ left: `${cursorPosition}%` }}><span /></span>
          </div>
          <div className="cargo-sequence" aria-label={`${row.label}轉運順序`}>
            {row.segments.map((segment, i) => <span key={segment.id}>
              {i > 0 && <span className="cargo-arrow" aria-hidden="true">→</span>}
              <button className={`cargo-step${selectedId === segment.id ? " cargo-selected" : ""}`} onClick={() => onSelect(row, segment)}>{segment.label}{segment.timing === "undated" ? " · 日期?" : ""}</button>
            </span>)}
          </div>
          {row.segments.length === 0 && <span className="cargo-empty">沒有可定位的來源紀錄</span>}
        </div>
      </div>)}
    </div>
  </div>;
}
