// 大型崩塌地點（2004–2025，公開）圖例。色票與地圖同源（data/largeLandslideSitesTypes.ts）。文字先寫中文（i18n 圖例區塊是 report gate）。
import { LegendNote, LegendRow, LegendSizeRow, LegendTitle, SwatchHatch, SwatchSquare } from "./legendKit";
import { LARGE_LANDSLIDE_RECOVERY_CLASSES, LARGE_LANDSLIDE_SITES_COUNT, LARGE_LANDSLIDE_SIZE_STEPS } from "../../data/largeLandslideSitesTypes";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

export function LargeLandslideSitesLegend() {
  const p = useKeyOverlayParams("largeLandslideSites");
  const scale = p.largeLandslideSitesScale ?? 1;
  return <div>
    <LegendTitle zh="大型崩塌地點（2004–2025）" en="Large landslide sites" />
    <LegendNote>{`${LARGE_LANDSLIDE_SITES_COUNT} 處，現在的綠度占周邊森林的比例`}</LegendNote>
    {LARGE_LANDSLIDE_RECOVERY_CLASSES.map((c) => (
      <LegendRow key={c.value} swatch={c.value === "unknown" ? <SwatchHatch kind="missing" /> : <SwatchSquare color={c.color} />}>{c.range ? `${c.label}（${c.range}）` : c.label}</LegendRow>
    ))}
    <LegendSizeRow
      title="點的大小＝記錄到的最大面積"
      items={LARGE_LANDSLIDE_SIZE_STEPS.map((s) => ({ r: s.radius * scale, label: s.label }))}
      ring="#64748b"
      numeric={false}
    />
    <LegendNote>縮小時是點，放大到 10 級起看範圍多邊形（該處全部紀錄的聯集）。</LegendNote>
    <LegendNote>恢復程度是 2025 年 10 月至 2026 年 3 月的單一時點，不是時間序列；影像日期不是事件發生日；「之後又被記錄」不等於再次崩塌。</LegendNote>
    <LegendNote>來源：農業部農村發展及水土保持署事件型崩塌目錄（政府資料開放授權條款第 1 版）；Contains modified Copernicus Sentinel data 2025–2026。</LegendNote>
  </div>;
}
