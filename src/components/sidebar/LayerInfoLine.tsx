import { useState, type ReactNode } from "react";
import { ChevronRight, Info } from "lucide-react";
import { FONT_CJK, FONT_SIZE } from "../../styles/designTokens";
import { LAYER_MANIFEST, type ManifestKey } from "../../data/layerManifest";
import { humanizeStatisticsText } from "../../data/statisticsLabels";
import type { LayerVisibility } from "../../types";
import { LazyLayerInfoSourceCard } from "./LazyDataSourcePanel";
import { LayerReleaseBlock } from "./LayerReleaseBlock";
import { useRailTheme } from "./railTheme";
import { useLocale } from "../../state/localeStore";

/**
 * 圖層展開區最後一行「說明・來源」（layer-panel-unify P1）。
 * 只放入口與既有內容：manifest 的說明文字＋資料來源面板同一張上游資料卡，不新增資料。
 * 收合為預設，點開才載入上游資料卡（與資料來源面板同一條 lazy 路徑）。
 * `children`（統計圖層，C 段）：以該層自己的來源與處理紀錄取代通用上游資料卡。
 */
export function LayerInfoLine({ layerKey, children }: { layerKey: keyof LayerVisibility; children?: ReactNode }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const { DIM, INACTIVE_TEXT, COLOR_SCHEME } = useRailTheme();
  // 說明文字夾帶的參考邊界代碼換成中文（spec §6.3；統計 recipe 的說明會帶 COUNTY_MOI_… 這類代碼）
  const description = humanizeStatisticsText((LAYER_MANIFEST as Record<string, { description?: string }>)[layerKey as ManifestKey]?.description);
  return (
    <div style={{ fontFamily: FONT_CJK }}>
      {/* 資料版本（SPEC §4.3）：不收合，數字放前面；沒有索引資料的圖層整區不出現 */}
      <LayerReleaseBlock layerKey={layerKey} />
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 0 2px", border: 0, background: "transparent", color: INACTIVE_TEXT, cursor: "pointer", fontSize: FONT_SIZE.sm, fontFamily: FONT_CJK }}
      >
        <Info size={11} aria-hidden="true" />
        {t("paramsPanel.infoSource")}
        <ChevronRight size={10} aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s" }} />
      </button>
      {open && (
        <div>
          {description && <p style={{ margin: "2px 0 4px", color: DIM, fontSize: FONT_SIZE.sm, lineHeight: 1.5 }}>{description}</p>}
          {children ?? <LazyLayerInfoSourceCard layerKey={layerKey} isDarkTheme={COLOR_SCHEME === "dark"} />}
        </div>
      )}
    </div>
  );
}
