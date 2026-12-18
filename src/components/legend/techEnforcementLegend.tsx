// 科技執法設備圖例（spec §5.32）：標題、單位、色票、涵蓋短句常駐；口徑與限制收在「說明 ›」。
import { useLocale } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { enumLabel } from "../../i18n/dataText";
import { localizeLayerName } from "../../i18n/layerText";
import { LegendNote, LegendNotesDisclosure, LegendRow, LegendTitle, SwatchDot } from "./legendKit";
import { TECH_ENFORCEMENT_EQUIP_OPTIONS } from "../../data/techEnforcementTypes";

export function TechEnforcementLegend() {
  const i18n = useLocale();
  return <div>
    <LegendTitle zh={localizeLayerName("techEnforcement", LAYER_MANIFEST.techEnforcement.name, i18n).primary} en="Tech Enforcement" />
    <LegendNote>{i18n.t("legend.civic.techEnfUnit")}</LegendNote>
    {TECH_ENFORCEMENT_EQUIP_OPTIONS.map((option) => (
      <LegendRow key={option.value} swatch={<SwatchDot color={option.color} />}>
        {enumLabel("techEnforcementEquip", option.value, option.label, i18n)}
      </LegendRow>
    ))}
    <LegendNote>{i18n.t("legend.civic.techEnfCoverage")}</LegendNote>
    <LegendNotesDisclosure resetKey="techEnforcement">
      <LegendNote>{i18n.t("legend.civic.techEnfNoteUnspecified")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.techEnfNoteLocation")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.techEnfNoteTaoyuan")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.techEnfNoteMissing")}</LegendNote>
    </LegendNotesDisclosure>
  </div>;
}
