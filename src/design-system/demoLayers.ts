import type { CountryCode } from "../constants/countries";

/** 元件頁示範用到的國家包；main.tsx 與測試都照這份先載入 */
export const DEMO_PACKS: readonly CountryCode[] = ["JP"];

/** 元件頁讀真條目的圖層；新增示範圖層要加在這裡，測試會核對每一個都查得到 */
export const DEMO_LAYERS = ["cctv", "jpNaturalParksNational"] as const;
