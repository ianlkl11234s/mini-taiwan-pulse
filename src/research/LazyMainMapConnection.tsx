import { lazy, Suspense, useEffect, useState, type ComponentProps } from "react";
import { loadingRegistry } from "../lib/loadingRegistry";
import { agentAllowedAtStart } from "./agentAllowed";
import type { MainMapConnection as MainMapConnectionType } from "./MainMapConnection";

/**
 * B1 P4：整套 research（MainMapConnection 與它的連線、分析、查詢處理）不在開站時載入。
 * 只在需要配對時才 import：使用者打開 Agent 面板，或這個分頁先前已開放連線（重整沿用／?agent=1／本機測試身分）。
 * 載入期間登記 loadingRegistry，與其他非同步載入一致。
 */
const MainMapConnection = lazy(() => import("./MainMapConnection").then((module) => ({ default: module.MainMapConnection })));

const LOADING_ID = "research:main-map-connection";

/**
 * Agent 面板的 Google 登入（PKCE）回到主站時，網址帶一次性的 `?code=`，要由 authClient 換成登入狀態。
 * 這裡沒打開面板就不會載入它，地圖一就緒又會改寫網址，登入碼就遺失 → 開站看到 `code` 就先載入 authClient。
 * 主站自己的登入（頭像）走網址 `#access_token`，不會有 `code`。
 */
if (typeof window !== "undefined" && new URLSearchParams(window.location?.search ?? "").has("code")) {
  void import("./authClient").catch((error) => console.error("[research] 登入回跳處理失敗", error));
}

function ChunkLoading() {
  useEffect(() => {
    loadingRegistry.start(LOADING_ID, "載入 Agent 連線");
    return () => loadingRegistry.end(LOADING_ID);
  }, []);
  return null;
}

export function LazyMainMapConnection(props: ComponentProps<typeof MainMapConnectionType>) {
  const [wanted, setWanted] = useState(agentAllowedAtStart);
  const open = Boolean(props.open);
  useEffect(() => { if (open) setWanted(true); }, [open]);
  if (!wanted) return null;
  return (
    <Suspense fallback={<ChunkLoading />}>
      <MainMapConnection {...props} />
    </Suspense>
  );
}
