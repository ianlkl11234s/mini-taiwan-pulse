// 東南亞網格批圖例（2026-12-24）：單選下拉層只列目前選到的類別；地形 raster 畫明暗漸層或色帶。
import { LegendNote, LegendTitle, SwatchGradient, SwatchSteps } from "./legendKit";
import { PhSpecLegend, useLayerTitle } from "./intlSpecLegend";
import { useLocale } from "../../state/localeStore";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { pickL3 } from "../../data/intlLayerShared";
import { SEA_GRID_BY_KEY, SEA_RASTER_BY_KEY, seaGridIdxName, seaGridOption } from "../../data/seaGridSpecs";

export function SeaGridSelectLegend({ layerKey }: { layerKey: string }) {
  const spec = SEA_GRID_BY_KEY[layerKey]!;
  const p = useKeyOverlayParams(layerKey);
  const option = seaGridOption(spec, p[seaGridIdxName(layerKey)]);
  const cats = option.cats ? spec.cats.filter((c) => option.cats!.includes(c.id)) : spec.cats;
  return <PhSpecLegend spec={{ ...spec, cats }} />;
}

export function SeaRasterLegend({ layerKey }: { layerKey: string }) {
  const { locale } = useLocale();
  const spec = SEA_RASTER_BY_KEY[layerKey]!;
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    {spec.steps
      ? <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => x.label)} />
      : <SwatchGradient gradient="linear-gradient(90deg, #000000, #ffffff)" labels={[pickL3({ zh: "背光坡", en: "Shaded", ja: "陰" }, locale), pickL3({ zh: "向光坡", en: "Lit", ja: "陽" }, locale)]} />}
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
