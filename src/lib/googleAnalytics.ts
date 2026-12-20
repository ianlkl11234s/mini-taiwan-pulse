import { readChoice } from "../privacy/analyticsChoice";

const measurementId = "G-4T1DWQ5X1R";
const site = "https://mini-taiwan-pulse.itsmigu.com";

const disableKey = "ga-disable-" + measurementId;

export function isAnalyticsPage() {
  return import.meta.env.PROD && typeof window !== "undefined" && location.origin === site
    && location.pathname === "/" && window.top === window;
}

export function stopGoogleAnalytics() {
  if (!isAnalyticsPage() || !document.getElementById(measurementId)) return;
  Object.assign(window, { [disableKey]: true });
  gtag("consent", "update", { analytics_storage: "denied" });
}

// 只在正式主地圖初始化一次。加強型評估保持關閉，避免地圖 replaceState 產生額外瀏覽。
export function initGoogleAnalytics() {
  if (!isAnalyticsPage() || readChoice() !== "granted") return;
  if (document.getElementById(measurementId)) {
    if (Reflect.get(window, disableKey)) {
      Object.assign(window, { [disableKey]: false });
      gtag("consent", "update", { analytics_storage: "granted" });
    }
    return;
  }

  const host = window as Window & { dataLayer?: IArguments[] };
  host.dataLayer ??= [];

  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("js", new Date());
  const referrer = document.referrer.match(/^https?:\/\/[^/?#@]+(?=\/|$)/)?.[0] ?? "";
  gtag("config", measurementId, {
    cookie_domain: location.hostname,
    cookie_prefix: "pulse",
    page_location: site + "/",
    page_title: "Mini Taiwan Pulse",
    page_referrer: referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const script = document.createElement("script");
  script.id = measurementId;
  script.async = true;
  script.referrerPolicy = "origin";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
  document.head.appendChild(script);
}

function gtag(..._args: unknown[]) {
  (window as Window & { dataLayer?: IArguments[] }).dataLayer?.push(arguments);
}

type MapEvent =
  | [name: "timeline_play" | "search_use" | "share_map"]
  | [name: "layer_open" | "feature_click" | "language_change" | "country_change", code: string];

// 僅接受程式內的代碼。不要傳入 sessionTracker 的快照、搜尋字串或分享內容。
export function trackMapEvent(...[name, code]: MapEvent) {
  if (!isAnalyticsPage() || !document.getElementById(measurementId) || readChoice() !== "granted") return;
  const params: Record<string, string> = { send_to: measurementId };
  switch (name) {
    case "layer_open":
    case "feature_click":
      if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,99}$/.test(code)) return;
      params[name === "layer_open" ? "map_layer" : "feature_type"] = code;
      break;
    case "country_change":
      if (!/^[A-Z]{2}$/.test(code)) return;
      params.map_country = code;
      break;
    case "language_change":
      if (!["zh-TW", "en", "ja"].includes(code)) return;
      params.ui_language = code;
      break;
    case "timeline_play":
    case "search_use":
    case "share_map":
      break;
    default:
      return;
  }
  gtag("event", name, params);
}
