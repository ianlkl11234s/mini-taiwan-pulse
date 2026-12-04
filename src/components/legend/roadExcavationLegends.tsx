// 道路挖掘施工圖例：類別色（管線）＋施工狀態樣式＋涵蓋說明＋各來源更新時間（meta.sources）。色票 SSOT = src/data/roadExcavationTypes.ts
import { useSyncExternalStore } from "react";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchLine, useLegendTheme } from "./legendKit";
import {
  PIPE_GROUP_IDS,
  PIPE_GROUP_KEY,
  STATUS_DEFAULT_IDS,
  STATUS_IDS,
  STATUS_KEY,
  pipeGroupColor,
} from "../../data/roadExcavationTypes";
import {
  lastOkBySrc,
  roadExcavationMetaStore,
  staleUnits,
  thbUpdatedMonthDay,
} from "../../data/roadExcavationLoader";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { FONT_SIZE } from "../../styles/designTokens";
import { useLocale } from "../../state/localeStore";
import { localizeLayerName } from "../../i18n/layerText";
import { placeName } from "../../i18n/placeText";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import type { MessageKey } from "../../i18n/keys";

/** 非公路局來源的單位名（圖例「資料停在 HH:mm」與更新時間列用） */
const UNIT_KEY: Record<string, MessageKey> = {
  tpe: "legend.roadExcavation.unit.tpe",
  ntpc: "legend.roadExcavation.unit.ntpc",
  txg: "legend.roadExcavation.unit.txg",
  pthg: "legend.roadExcavation.unit.pthg",
  khh: "legend.roadExcavation.unit.khh",
};
const SRC_ORDER = ["tpe", "ntpc", "txg", "pthg", "khh"] as const;
const MAX_STALE_LINES = 3;

function on(mask: number | undefined, i: number, fallbackOn = true): boolean {
  return mask === undefined || !Number.isFinite(mask) ? fallbackOn : (Math.trunc(mask) & (1 << i)) !== 0;
}

/** 摘要列（精簡模式也顯示，截斷／超範圍／失敗提示不能被收掉） */
function Status({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  const t = useLegendTheme();
  return <div role="status" style={{ marginTop: 4, fontSize: FONT_SIZE.xs, color: strong ? t.textDefault : t.textMuted, lineHeight: 1.4 }}>{children}</div>;
}

export function RoadExcavationLegend({ isDark = true }: { isDark?: boolean }) {
  const i18n = useLocale();
  const { t } = i18n;
  const p = useKeyOverlayParams("roadExcavation");
  const s = useSyncExternalStore(roadExcavationMetaStore.subscribe, roadExcavationMetaStore.get, roadExcavationMetaStore.get);
  const th = useLegendTheme();
  const meta = s?.meta ?? null;
  const stale = staleUnits(meta);
  const thbDate = thbUpdatedMonthDay(meta);
  const lastOk = lastOkBySrc(meta);
  const statusDefaultOn = (i: number) => STATUS_DEFAULT_IDS.includes(STATUS_IDS[i]!);
  const unitName = (u: { unit: string; src: string }) =>
    u.src === "thb" ? t("legend.roadExcavation.unit.thb", { county: placeName(u.unit, i18n) }) : t(UNIT_KEY[u.src] ?? "legend.roadExcavation.unit.thb", { county: u.unit });

  return (
    <div>
      <LegendTitle zh={localizeLayerName("roadExcavation", LAYER_MANIFEST.roadExcavation.name, i18n).primary} />
      {PIPE_GROUP_IDS.map((g, i) => (
        <div key={g} style={{ opacity: on(p.roadExcavationPipeMask, i) ? 1 : 0.35 }}>
          <LegendRow swatch={<SwatchDot color={pipeGroupColor(g, isDark)} />}>{t(PIPE_GROUP_KEY[g] as MessageKey)}</LegendRow>
        </div>
      ))}
      <div style={{ height: 6 }} />
      {STATUS_IDS.map((id, i) => {
        const color = th.textMuted;
        const swatch = id === "working"
          ? <SwatchDot color={color} opacity={0.95} stroke="#ffffff" strokeWidth={1.5} />
          : id === "permitted"
            ? <SwatchDot color={color} opacity={0.55} />
            : <SwatchDot color="transparent" opacity={1} stroke={color} strokeWidth={1.5} />;
        return (
          <div key={id} style={{ opacity: on(p.roadExcavationStatusMask, i, statusDefaultOn(i)) ? 1 : 0.35 }}>
            <LegendRow swatch={swatch}>{t(STATUS_KEY[id] as MessageKey)}</LegendRow>
          </div>
        );
      })}
      <LegendRow swatch={<SwatchLine color={th.textMuted} dash={[2, 2]} />}>{t("legend.roadExcavation.upcomingOutline")}</LegendRow>

      {s?.outOfRange && <Status strong>{t("legend.roadExcavation.outOfRange")}</Status>}
      {s?.error && <Status strong>{t("legend.roadExcavation.error")}</Status>}
      {meta?.truncated && !s?.outOfRange && <Status strong>{t("legend.roadExcavation.truncated")}</Status>}
      {stale.slice(0, MAX_STALE_LINES).map((u) => (
        <Status key={`${u.src}:${u.unit}`} strong>
          {t("legend.roadExcavation.stale", { unit: unitName(u), time: u.hhmm ?? "—" })}
        </Status>
      ))}
      {stale.length > MAX_STALE_LINES && <Status>{t("legend.roadExcavation.staleMore", { count: stale.length - MAX_STALE_LINES })}</Status>}
      {meta && !s?.outOfRange && (
        <>
          {thbDate && <Status>{t("legend.roadExcavation.thbUpdated", { date: thbDate })}</Status>}
          {SRC_ORDER.filter((src) => lastOk[src]).map((src) => (
            <Status key={src}>{t("legend.roadExcavation.srcUpdated", { unit: t(UNIT_KEY[src]!, { county: "" }), time: lastOk[src]! })}</Status>
          ))}
        </>
      )}
      <LegendNote>{t("legend.roadExcavation.coverage")}</LegendNote>
      <LegendNote>{t("legend.roadExcavation.accumulate")}</LegendNote>
    </div>
  );
}
