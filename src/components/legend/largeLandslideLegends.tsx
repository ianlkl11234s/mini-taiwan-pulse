// 大型崩塌地點（2004–2025，公開）圖例。色票與地圖同源（data/largeLandslideSitesTypes.ts）。
// 中文寫在這裡，英日文查 enum.largeLandslideLegend.*／largeLandslideRecovery.*／largeLandslideSize.*（查不到顯示中文）。
import { LegendNote, LegendRow, LegendSizeRow, LegendTitle, SwatchHatch, SwatchSquare } from "./legendKit";
import { LARGE_LANDSLIDE_RECOVERY_CLASSES, LARGE_LANDSLIDE_SITES_COUNT, LARGE_LANDSLIDE_SIZE_STEPS } from "../../data/largeLandslideSitesTypes";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";

export function LargeLandslideSitesLegend() {
  const p = useKeyOverlayParams("largeLandslideSites");
  const i18n = useLocale();
  const tx = (code: string, zh: string) => enumLabel("largeLandslideLegend", code, zh, i18n);
  const scale = p.largeLandslideSitesScale ?? 1;
  return <div>
    <LegendTitle zh={tx("title", "大型崩塌地點（2004–2025）")} en="Large landslide sites" />
    <LegendNote>{tx("count", "{n} 處，現在的綠度占周邊森林的比例").replace("{n}", String(LARGE_LANDSLIDE_SITES_COUNT))}</LegendNote>
    {LARGE_LANDSLIDE_RECOVERY_CLASSES.map((c) => {
      const label = enumLabel("largeLandslideRecovery", c.value, c.range ? `${c.label}（${c.range}）` : c.label, i18n);
      return <LegendRow key={c.value} swatch={c.value === "unknown" ? <SwatchHatch kind="missing" /> : <SwatchSquare color={c.color} />}>{label}</LegendRow>;
    })}
    <LegendSizeRow
      title={tx("size", "點的大小＝記錄到的最大面積")}
      items={LARGE_LANDSLIDE_SIZE_STEPS.map((s) => ({ r: s.radius * scale, label: enumLabel("largeLandslideSize", String(s.from), s.label, i18n) }))}
      ring="#64748b"
      numeric={false}
    />
    <LegendNote>{tx("zoom", "縮小時是點，放大後看範圍多邊形（該處全部紀錄的聯集）。")}</LegendNote>
    <LegendNote>{tx("caveat", "恢復程度是 2025 年 10 月至 2026 年 3 月的單一時點，不是時間序列；影像日期不是事件發生日；「之後又被記錄」不等於再次崩塌。")}</LegendNote>
    <LegendNote>{tx("source", "來源：農業部農村發展及水土保持署事件型崩塌目錄（政府資料開放授權條款第 1 版）；Contains modified Copernicus Sentinel data 2025–2026。")}</LegendNote>
  </div>;
}
