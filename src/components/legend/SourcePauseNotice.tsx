import { useEffect, useState } from "react";
import { fetchSourcePauses, type SourcePause } from "../../data/layerSourcePauses";
import { enumLabel } from "../../i18n/dataText";
import { useLocale } from "../../state/localeStore";
import { COLORS, FONT_SIZE, LIGHT } from "../../styles/designTokens";
import { useLegendTheme } from "./legendKit";

const REFRESH_MS = 5 * 60_000;

/** 圖例提示：這個圖層現在沒有新資料、最後更新時間；依縣市停掉時列出縣市。正常時不顯示。 */
export function SourcePauseNotice({ layerKey }: { layerKey: string }) {
  const [pauses, setPauses] = useState<SourcePause[]>([]);
  useEffect(() => {
    let cancelled = false;
    const load = () => { void fetchSourcePauses().then((list) => { if (!cancelled) setPauses(list); }); };
    load();
    const id = window.setInterval(load, REFRESH_MS);
    return () => { cancelled = true; window.clearInterval(id); };
  }, []);
  return <SourcePauseText pauses={pauses.filter((p) => p.layerKey === layerKey)} />;
}

export function SourcePauseText({ pauses }: { pauses: SourcePause[] }) {
  const t = useLegendTheme();
  const i18n = useLocale();
  if (pauses.length === 0) return null;
  const time = i18n.formatDateTime(new Date(Math.max(...pauses.map((p) => p.lastObservedMs))), {
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const areas = pauses.flatMap((p) => (p.area ? [enumLabel("place", p.area, p.area, i18n)] : []))
    .join(i18n.active === "en" ? ", " : "、");
  return (
    <div role="status" style={{ fontSize: FONT_SIZE.xs, fontWeight: 600, color: t.isDark ? COLORS.statusWarn : LIGHT.statusWarn, lineHeight: 1.4, marginBottom: 3 }}>
      {areas ? i18n.t("legend.common.sourcePausedAreas", { areas, time }) : i18n.t("legend.common.sourcePaused", { time })}
    </div>
  );
}
