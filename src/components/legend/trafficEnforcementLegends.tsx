// 桃園民眾檢舉格網、事故路口群聚圖例（spec §5.32：標題、期別、單位、色階、缺值短標籤、涵蓋短句常駐；口徑收在「說明 ›」）。
import { useLocale } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { localizeLayerName } from "../../i18n/layerText";
import { LegendNote, LegendNotesDisclosure, LegendRow, LegendSizeRow, LegendTitle, SwatchSquare } from "./legendKit";
import { paramNum, useLayerParams } from "../../layers/layerParamsAccess";
import {
  HOTSPOT_COLOR, HOTSPOT_SIZE_CLASSES, hotspotLegendRadius, TAOYUAN_REPORT_CLASSES, TAOYUAN_REPORT_NODATA_COLOR,
} from "../../data/trafficEnforcementTypes";

export function TwTaoyuanReportGridLegend() {
  const i18n = useLocale();
  return <div>
    <LegendTitle zh={localizeLayerName("twTaoyuanReportGrid", LAYER_MANIFEST.twTaoyuanReportGrid.name, i18n).primary} en="Taoyuan Citizen Reports" />
    <LegendNote>{i18n.t("legend.civic.twReportUnit")}</LegendNote>
    {TAOYUAN_REPORT_CLASSES.map((c) => (
      <LegendRow key={c.min} swatch={<SwatchSquare color={c.color} />}>{c.label}</LegendRow>
    ))}
    <LegendRow swatch={<SwatchSquare color={TAOYUAN_REPORT_NODATA_COLOR} opacity={0.35} />}>{i18n.t("legend.civic.twReportMasked")}</LegendRow>
    <LegendNote>{i18n.t("legend.civic.twReportCoverage")}</LegendNote>
    <LegendNotesDisclosure resetKey="twTaoyuanReportGrid">
      <LegendNote>{i18n.t("legend.civic.twReportNoteBehavior")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.twReportNoteMask")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.twReportNoteParking")}</LegendNote>
    </LegendNotesDisclosure>
  </div>;
}

export function TwAccidentHotspotsLegend() {
  const i18n = useLocale();
  const scale = paramNum(useLayerParams("twAccidentHotspots"), "twAccidentHotspots", "twAccidentHotspotsScale");
  return <div>
    <LegendTitle zh={localizeLayerName("twAccidentHotspots", LAYER_MANIFEST.twAccidentHotspots.name, i18n).primary} en="Crash Hotspots" />
    <LegendSizeRow
      title={i18n.t("legend.civic.twHotspotUnit")}
      items={HOTSPOT_SIZE_CLASSES.map((n) => ({ r: hotspotLegendRadius(n, scale), label: i18n.t("legend.civic.twHotspotSize", { n }) }))}
      fill={HOTSPOT_COLOR}
      numeric={false}
    />
    <LegendNote>{i18n.t("legend.civic.twHotspotCoverage")}</LegendNote>
    <LegendNotesDisclosure resetKey="twAccidentHotspots">
      <LegendNote>{i18n.t("legend.civic.twHotspotNoteMany")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.twHotspotNote2026")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.twHotspotNoteCompare")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.twHotspotNoteCoord")}</LegendNote>
    </LegendNotesDisclosure>
  </div>;
}
