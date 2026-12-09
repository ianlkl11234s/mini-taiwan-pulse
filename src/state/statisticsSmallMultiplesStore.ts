/**
 * 「多年份並排」視窗開在哪一層（同時最多一個）與勾選了哪幾年。按鈕掛在統計連動選單最後一列下方
 * （`layerParamsControls.ts` 的 `LinkedSelectConfig.action`），視窗由 App 層的 `StatisticsSmallMultiplesHost` 掛載
 * （不依附圖層面板：AI 開窗時面板可能是收起的）。
 *
 * 勾選的年份放在這裡（不是視窗元件內部狀態），AI 助手才能指定年份（`research/layerControls.ts` 的虛擬控制項
 * `smallMultiples`）並從 `map_context.smallMultiples` 讀回。`years: null`＝視窗還沒定（打開時套預設勾選）。
 */
import { useSyncExternalStore } from 'react';
import { regionalStatisticsStore } from './regionalStatisticsStore';
import { isStatisticsRenderLayer } from '../data/regionalStatisticsRecipes';
import { smallMultiplesPlan } from '../data/statisticsSmallMultiples';

let openKey: string | null = null;
let years: readonly string[] | null = null;
/** 開窗當下那層的統計選擇（指標、維度、期別…）；視窗只在開窗時快照一次，選擇變了就要重開。 */
let openSelection = '';
/** 每次實際（重新）開窗加一；視窗元件用它當 key，選擇變了的明確重開才會重新掛載、重拍快照。 */
let openEpoch = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const selectionOf = (key: string): string => JSON.stringify(regionalStatisticsStore.getSnapshot(key).selection ?? null);

export const statisticsSmallMultiplesStore = {
  get: () => openKey,
  /** 視窗實例編號（key 用）；開窗或換選擇重開才會變，勾選年份變動不會 */
  getEpoch: () => openEpoch,
  /** 勾選的年份（由舊到新；視窗沒開或還沒定＝null） */
  getYears: () => years,
  /** 打開某層；`selected` 指定勾選年份（不給＝視窗用預設勾選）。換層或重開都重設勾選。 */
  open(key: string, selected?: readonly string[]) {
    const nextYears = selected ? [...selected].sort() : null;
    const selection = selectionOf(key);
    if (openKey === key && selection === openSelection && (nextYears === null ? years === null : years !== null && nextYears.join() === years.join())) return;
    openKey = key;
    years = nextYears;
    openSelection = selection;
    openEpoch += 1;
    emit();
  },
  /** 視窗內勾選變動（或開窗時寫入預設勾選）；不是開著的那層就忽略 */
  setYears(key: string, selected: readonly string[]) {
    if (openKey !== key) return;
    const next = [...selected].sort();
    if (years && next.join() === years.join()) return;
    years = next;
    emit();
  },
  close() { if (openKey !== null) { openKey = null; years = null; emit(); } },
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
};

export function useSmallMultiplesOpenKey(): string | null {
  return useSyncExternalStore(statisticsSmallMultiplesStore.subscribe, statisticsSmallMultiplesStore.get, statisticsSmallMultiplesStore.get);
}

export function useSmallMultiplesEpoch(): number {
  return useSyncExternalStore(statisticsSmallMultiplesStore.subscribe, statisticsSmallMultiplesStore.getEpoch, statisticsSmallMultiplesStore.getEpoch);
}

export function useSmallMultiplesYears(): readonly string[] | null {
  return useSyncExternalStore(statisticsSmallMultiplesStore.subscribe, statisticsSmallMultiplesStore.getYears, statisticsSmallMultiplesStore.getYears);
}

/** 這一層目前可並排幾年（< 2、層級不支援、尚未載入 → 0，不顯示按鈕）。 */
export function statisticsSmallMultiplesYearCount(key: string): number {
  if (!isStatisticsRenderLayer(key)) return 0;
  try {
    return smallMultiplesPlan(key, regionalStatisticsStore.getSnapshot(key))?.periods.length ?? 0;
  } catch {
    return 0;
  }
}
