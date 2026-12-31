import { X } from "lucide-react";
import { useLocale } from "../state/localeStore";
import { START_QUESTIONS, type StartLayer } from "../lib/startCard";
import "./startCard.css";

/** 首頁起點卡（design-system §5.48）：第一次來、還沒開任何圖層時，給三個可以直接點的問題。 */
export function StartCard({ onPick, onClose, isDarkTheme = true, isMobile = false }: {
  onPick: (layer: StartLayer) => void;
  onClose: () => void;
  isDarkTheme?: boolean;
  isMobile?: boolean;
}) {
  const { t } = useLocale();
  return (
    <section className={`start-card${isDarkTheme ? "" : " start-card--light"}${isMobile ? " start-card--mobile" : ""}`} aria-label={t("startCard.title")}>
      <button type="button" className="start-card__close" onClick={onClose} aria-label={t("startCard.close")} title={t("startCard.close")}>
        <X size={14} aria-hidden="true" />
      </button>
      <h2 className="start-card__title">{t("startCard.title")}</h2>
      <p className="start-card__lead">{t(isMobile ? "startCard.leadMobile" : "startCard.lead")}</p>
      <div className="start-card__questions">
        {START_QUESTIONS.map(({ layer, labelKey }) => (
          <button key={layer} type="button" className="start-card__question" onClick={() => onPick(layer)}>{t(labelKey)}</button>
        ))}
      </div>
    </section>
  );
}
