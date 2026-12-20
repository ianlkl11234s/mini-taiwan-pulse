import { useEffect, useState } from "react";
import type { Locale } from "../i18n/locales";
import { choiceKey, choiceLabels, readChoice, saveChoice, type AnalyticsChoice } from "../privacy/analyticsChoice";
import { privacyHref } from "../privacy/privacyLocale";
import { initGoogleAnalytics, isAnalyticsPage, stopGoogleAnalytics } from "../lib/googleAnalytics";
import "./analyticsChoice.css";

export function AnalyticsPrompt({ locale }: { locale: Locale }) {
  const [choice, setChoice] = useState(readChoice);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!isAnalyticsPage()) return;
    function sync() {
      const current = readChoice();
      setChoice(current);
      if (current === "granted") initGoogleAnalytics();
      else stopGoogleAnalytics();
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === choiceKey || e.key === null) sync();
    };
    sync();
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  if (!isAnalyticsPage() || choice) return null;
  const labels = choiceLabels[locale];
  function choose(value: AnalyticsChoice) {
    if (!saveChoice(value) && value === "granted") {
      setFailed(true);
      return;
    }
    setChoice(value);
    if (value === "granted") initGoogleAnalytics();
  }
  return (
    <aside className="analytics-choice" aria-label="Google Analytics">
      <p>{labels.message} <a href={privacyHref(locale) + "#usage"} target="_blank" rel="noopener noreferrer">{labels.privacy}</a></p>
      {failed && <p role="status">{labels.error}</p>}
      <div>
        <button type="button" onClick={() => choose("denied")}>{labels.deny}</button>
        <button type="button" onClick={() => choose("granted")}>{labels.allow}</button>
      </div>
    </aside>
  );
}
