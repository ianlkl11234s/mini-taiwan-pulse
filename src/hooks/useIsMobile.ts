import { useEffect, useState } from "react";

const MOBILE_BREAKPOINT = 768;

/** 與 useIsMobile 同一條斷點的非 hook 版（給事件／非同步流程讀當下視窗寬度）；沒有 window 視為非手機。 */
export function isMobileViewport(width: number | undefined = typeof window === "undefined" ? undefined : window.innerWidth): boolean {
  return width !== undefined && width < MOBILE_BREAKPOINT;
}

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT,
  );
  const [isLandscape, setIsLandscape] = useState(
    () => typeof window !== "undefined" && window.innerWidth > window.innerHeight,
  );

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const orientMql = window.matchMedia("(orientation: landscape)");

    const handleMobile = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    const handleOrient = (e: MediaQueryListEvent) => setIsLandscape(e.matches);

    mql.addEventListener("change", handleMobile);
    orientMql.addEventListener("change", handleOrient);
    return () => {
      mql.removeEventListener("change", handleMobile);
      orientMql.removeEventListener("change", handleOrient);
    };
  }, []);

  return { isMobile, isLandscape };
}
