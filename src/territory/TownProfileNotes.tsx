/**
 * 鄉鎮檔案的「說明」收合：各數字底下的灰色說明（期間全文、口徑、輔助數字、註記）預設不顯示，
 * 點列旁的小按鈕才展開（站主 2026-12-15：側欄資訊太多）。缺值原因不收合（它就是那列的值）。
 * 所有列、表、圖表區塊、段落註記共用這一個元件與一套開合規則：按鈕有 aria-expanded／aria-controls，鍵盤 Enter／Space 可開合。
 */
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRight, Info } from "lucide-react";
import { useTerritoryText } from "./territoryText";

/** 開合狀態與配對的 id（按鈕在名稱旁、內容在列下方，所以拆成 hook） */
export function useNoteToggle(defaultOpen = false) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return { open, id, toggle: () => setOpen((v) => !v) };
}

/**
 * 收合按鈕：icon＝名稱旁的小 ⓘ（列用）；label＝帶「說明」字樣的文字鈕（表、圖表、段落用）。
 * 不搶眼：平常是暗字色，hover 變亮並有底、展開時用強調色，focus-visible 由 .territory-btn 給外框。
 */
export function NoteButton({ open, id, onToggle, name, color, label }: { open: boolean; id: string; onToggle: () => void; name: string; color?: string; label?: boolean }) {
  const T = useTerritoryText();
  const aria = T.profileNoteAria(name);
  return (
    <button
      type="button" className={`territory-btn tp-info${label ? " tp-info-label" : ""}`} data-tp="note-toggle"
      aria-expanded={open} aria-controls={id} aria-label={aria} title={aria}
      onClick={onToggle} style={color ? ({ "--tp-info-color": color } as CSSProperties) : undefined}
    >
      {label ? <ChevronRight size={10} aria-hidden style={{ transform: open ? "rotate(90deg)" : undefined, transition: "transform 0.15s", flexShrink: 0 }} /> : <Info size={12} aria-hidden />}
      {label && <span>{T.profileNoteLabel}</span>}
    </button>
  );
}

/** 展開後的內容容器：沒展開就不渲染（預設看不到說明文字） */
export function NoteBody({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return <div id={id} hidden={!open}>{open && children}</div>;
}
