import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles/tokens.css";
import "./designSystem.css";
import { ensureCountryPacks } from "../countries/packs";
import { DEMO_PACKS } from "./demoLayers";
import { DesignSystemPage } from "./DesignSystemPage";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element not found");

// 示範列讀日本圖層的真條目，國家包要先載入（沒載入整頁會畫不出來）
await ensureCountryPacks(DEMO_PACKS);

createRoot(rootEl).render(
  <StrictMode>
    <DesignSystemPage />
  </StrictMode>,
);
