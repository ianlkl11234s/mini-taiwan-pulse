import { useEffect, useState } from "react";
import { isActivityBusy, type Activity } from "./researchActivity";
import "./researchActivity.css";
import { useLocale } from "../state/localeStore";

/** 光暈熄滅前的等待：步驟之間短暫不忙碌時不熄，避免閃一下（design-system §5.31）。 */
export const GLOW_LINGER_MS = 1500;

/** busy 立刻變 true；變 false 後延遲 lingerMs 才跟著變 false。 */
export function useLingeringFlag(flag: boolean, lingerMs: number): boolean {
  const [shown, setShown] = useState(flag);
  useEffect(() => {
    if (flag) {
      setShown(true);
      return;
    }
    const timer = setTimeout(() => setShown(false), lingerMs);
    return () => clearTimeout(timer);
  }, [flag, lingerMs]);
  return flag || shown;
}

/** 有結果上圖時，卡片縮成小標籤（點開展開）；結果出現／消失時展開狀態歸零。錯誤一律完整顯示。 */
export function ResearchActivity({ activity, history = [], compactWhenIdle = false }: { activity: Activity | null; history?: readonly Activity[]; compactWhenIdle?: boolean }) {
  const busy = isActivityBusy(activity);
  const glowOn = useLingeringFlag(busy, GLOW_LINGER_MS);
  const { t } = useLocale();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setExpanded(false); }, [compactWhenIdle]);
  if (!activity) return null;
  const compact = compactWhenIdle && !expanded && activity.phase !== "error";
  return <>
    <div className={`research-activity__viewport-glow${glowOn ? " research-activity__viewport-glow--on" : ""}`} aria-hidden="true" />
    {compact ? <>
      {/* 縮成標籤後仍要把進度／完成更新念給螢幕閱讀器：live region 與可點的按鈕分開（按鈕本身不當 live region） */}
      <span className="research-activity__sr-only" role="status" aria-live="polite" aria-atomic="true" aria-busy={busy || undefined}>
        {activity.title}{activity.detail ? `。${activity.detail}` : ""}
      </span>
      <button type="button" className={`research-activity research-activity--chip research-activity--${activity.phase}`} aria-label={`${t("research.activity.expand")}: ${activity.title}`} aria-expanded={false} onClick={() => setExpanded(true)}>
        <span className="research-activity__dot" aria-hidden="true" />
        <span className="research-activity__chip-title" aria-hidden="true">{activity.title}</span>
      </button>
    </> : <aside className={`research-activity research-activity--${activity.phase}`} aria-label={t("research.activity.log")}>
      <div className="research-activity__header" role="status" aria-live="polite" aria-atomic="true" aria-busy={busy || undefined}>
        <span className="research-activity__dot" aria-hidden="true" />
        <div>
          <span className="research-activity__eyebrow">{t("research.activity.latest")}</span>
          <p className="research-activity__title">{activity.title}</p>
          {activity.detail && <p className="research-activity__detail">{activity.detail}</p>}
        </div>
      </div>
      {history.length > 0 && <ol className="research-activity__history" aria-label={t("research.activity.previous")}>
        {history.map((entry, index) => <li key={`${index}:${entry.title}`}>
          <p>{entry.title}</p>
          {entry.detail && <small>{entry.detail}</small>}
        </li>)}
      </ol>}
      {compactWhenIdle && activity.phase !== "error" && <button type="button" className="research-activity__collapse" aria-label={t("research.activity.collapse")} onClick={() => setExpanded(false)}>−</button>}
    </aside>}
  </>;
}
