import { useState, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { FONT_CJK, FONT_SIZE } from "../../styles/designTokens";
import {
  getLayerAssetEntry, getLayerAssetStatus, getLayerAssetStoreVersion, subscribeLayerAssetStore, ASSET_MESSAGE,
} from "../../data/layerAssetIndex";
import { describeLayerRelease } from "../../data/layerReleaseText";
import { useRailTheme } from "./railTheme";

/**
 * 圖層資訊卡的「資料版本」區塊（SPEC §4.3；放在 LayerInfoLine 展開區，不另做卡片）。
 * 數字放前面，來源行預設收合。
 * - 索引有這個圖層：版本、更新日期、筆數與新增／刪除／實質修改
 * - 圖層正在用部署時版本：只顯示「部署時版本（資料索引未載入）」，不顯示版本與變動
 * - 只靠索引的圖層讀取失敗：只顯示原因，不顯示筆數
 * - 都沒有 → 不顯示這一區
 */
export function LayerReleaseBlock({ layerKey }: { layerKey: string }) {
  const { DIM, INACTIVE_TEXT, TEXT_STRONG } = useRailTheme();
  const [sourceOpen, setSourceOpen] = useState(false);
  // 索引狀態或圖層狀態變動時重算（版本號當快照）
  useSyncExternalStore(subscribeLayerAssetStore, getLayerAssetStoreVersion, getLayerAssetStoreVersion);
  const status = getLayerAssetStatus(layerKey);
  const text = status ? null : describeLayerRelease(getLayerAssetEntry(layerKey));
  if (!status && !text) return null;

  const lineStyle = { margin: "2px 0", fontSize: FONT_SIZE.sm, lineHeight: 1.5, fontFamily: FONT_CJK } as const;
  if (status) {
    return (
      <div data-testid="layer-release" style={{ margin: "2px 0 4px" }}>
        <p style={{ ...lineStyle, color: status.kind === "error" ? TEXT_STRONG : DIM }}>
          {status.kind === "fallback" ? ASSET_MESSAGE.deployFallback : status.message}
        </p>
      </div>
    );
  }
  return (
    <div data-testid="layer-release" style={{ margin: "2px 0 4px" }}>
      <p style={{ ...lineStyle, color: INACTIVE_TEXT }}>{text!.headline}</p>
      {text!.counts && <p style={{ ...lineStyle, color: TEXT_STRONG }}>{text!.counts}</p>}
      {text!.source && (
        <div>
          <button
            type="button"
            aria-expanded={sourceOpen}
            onClick={() => setSourceOpen((value) => !value)}
            style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: 0, border: 0, background: "transparent", color: INACTIVE_TEXT, cursor: "pointer", fontSize: FONT_SIZE.sm, fontFamily: FONT_CJK }}
          >
            <ChevronRight size={10} aria-hidden="true" style={{ transform: sourceOpen ? "rotate(90deg)" : "none", transition: "transform 0.15s" }} />
            來源
          </button>
          {sourceOpen && (
            <p style={{ ...lineStyle, color: DIM }}>
              {text!.source.label}
              {text!.source.url && <>（<a href={text!.source.url} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>連結</a>）</>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
