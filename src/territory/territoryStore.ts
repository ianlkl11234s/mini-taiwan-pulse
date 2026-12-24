/**
 * 領土格原型的共用狀態：左側面板（IconRailSidebar 內）寫、地圖 hook 與右側領土卡讀。
 * 寫法同 countryStore（useSyncExternalStore，無外部依賴）。
 */
import type { ProfileLayer } from "./townProfileThemes";
export type { ProfileLayer } from "./townProfileThemes";
import { useSyncExternalStore } from "react";
import { scopeAvailable, type IndustryView, type RankScope, type TerritoryMode, type TerritoryRes } from "./territoryAttributes";

export interface TerritoryState {
  /** 面板開著＝地圖鋪格子；關面板即移除 */
  open: boolean;
  /** 目前上色的屬性 key（標籤分數或一般屬性），null＝只看灰格 */
  activeKey: string | null;
  /** 有值格子的填色透明度 */
  opacity: number;
  /** 被點的格子：點擊當下的磚內屬性快照（凍結，避免切屬性時卡片值跟著變） */
  selected: Record<string, unknown> | null;
  /** 點擊的經緯度：換解析度後用來選回包含該點的那一格 */
  selectedLngLat: [number, number] | null;
  /** 四個標籤分數的排名方式：全台（score_*）、縣市內（score_*_cty）、同類型（score_*_typ，只有鄉鎮、村里） */
  rankScope: RankScope;
  /** 產業組成的地圖看法：特產（預設，站主 2026-11-28）或最多的一類 */
  industryView: IndustryView;
  /** 面板選中的大類（地形、資源…）：決定下段細項清單與卡片的細項區 */
  group: string;
  /** 目前畫面縮放對應的解析度（圖例斷點跟著換） */
  res: TerritoryRes;
  /** 面板模式：格子／鄉鎮／村里（預設鄉鎮，站主 2026-12-24） */
  mode: TerritoryMode;
  /** 村里模式但縮放太遠（村里界 z6 起才有）：面板提示「放大看村里」 */
  villageTooFar: boolean;
  /** 格子大小：auto＝跟縮放（PMTiles 磚）；固定 res＝不管縮放都畫那一級（欄位包＋WebGL，站主 2026-11-29） */
  gridSize: GridSize;
  /** 開著的鄉鎮檔案（鄉鎮代碼）；null＝沒開。開著時輪廓卡讓位，地圖上色與選取原封不動，關閉即回到原樣 */
  profileCode: string | null;
  /** 鄉鎮檔案開著時，地圖上顯示哪一種六角格 */
  profileLayer: ProfileLayer;
  profilePins: readonly ProfileLayer[];
  /** 關閉檔案後，輪廓卡的入口按鈕要把鍵盤焦點拿回去（一次性） */
  profileReturnFocus: boolean;
}
export type GridSize = "auto" | TerritoryRes;

const DEFAULT_OPACITY = 0.7;

let state: TerritoryState = { open: false, activeKey: null, opacity: DEFAULT_OPACITY, selected: null, selectedLngLat: null, rankScope: "nation", industryView: "spec", group: "應變", res: 5, mode: "town", villageTooFar: false, gridSize: "auto", profileCode: null, profileLayer: "pop", profilePins: [], profileReturnFocus: false };
const listeners = new Set<() => void>();

function set(patch: Partial<TerritoryState>): void {
  const next = { ...state, ...patch };
  if ((Object.keys(patch) as (keyof TerritoryState)[]).every((k) => next[k] === state[k])) return;
  state = next;
  for (const l of listeners) l();
}

export const territoryStore = {
  getSnapshot: (): TerritoryState => state,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setOpen(open: boolean): void {
    // 關面板：連同選取一起清掉（格子與卡片都移除）
    set(open ? { open } : { open, selected: null, selectedLngLat: null, profileCode: null, profileReturnFocus: false });
  },
  setActiveKey(activeKey: string | null): void { set({ activeKey }); },
  setRankScope(rankScope: RankScope): void { set({ rankScope: scopeAvailable(rankScope, state.mode) ? rankScope : "nation" }); },
  /** 換大類：細項清單跟著換；activeKey 給該類的代表項（強度型分數優先），null＝只換清單不改上色 */
  setGroup(group: string, activeKey?: string | null): void { set(activeKey === undefined ? { group } : { group, activeKey }); },
  setOpacity(opacity: number): void { set({ opacity }); },
  setIndustryView(industryView: IndustryView): void { set({ industryView }); },
  /** lngLat 省略＝沿用原本點擊位置（換解析度選回時用）；selected 為 null 時一併清掉 */
  select(selected: Record<string, unknown> | null, lngLat?: [number, number]): void {
    set({ selected, selectedLngLat: selected ? (lngLat ?? state.selectedLngLat) : null });
  },
  setRes(res: TerritoryRes): void { set({ res }); },
  /** 換模式：清掉選取（格子、鄉鎮、村里是不同的卡）；「同類型」只有鄉鎮、村里，切回格子時改回全台 */
  setMode(mode: TerritoryMode): void {
    set({ mode, selected: null, selectedLngLat: null, villageTooFar: false, rankScope: scopeAvailable(state.rankScope, mode) ? state.rankScope : "nation" });
  },
  setVillageTooFar(villageTooFar: boolean): void { set({ villageTooFar }); },
  /** 換格子大小：清掉選取（不同大小是不同格）；固定時 res 直接是那一級（圖例分界、面板反灰跟著換），auto 由地圖 hook 依畫面補回 */
  /** 開（或換）鄉鎮檔案；面板沒開時不動 */
  openProfile(profileCode: string): void { if (state.open && profileCode !== state.profileCode) set({ profileCode, profileLayer: "pop", profilePins: [], profileReturnFocus: false }); },
  closeProfile(): void { set({ profileCode: null, profileReturnFocus: true }); },
  ackReturnFocus(): void { if (state.profileReturnFocus) set({ profileReturnFocus: false }); },
  setProfilePins(code: string, pins: readonly ProfileLayer[]): void {
    if (code !== state.profileCode || (pins.length === state.profilePins.length && pins.every((v, i) => state.profilePins[i] === v))) return;
    set({ profilePins: pins, profileLayer: pins[0] ?? "pop" });
  },
  setProfileLayer(profileLayer: ProfileLayer): void { set({ profileLayer }); },
  setGridSize(gridSize: GridSize): void {
    set(gridSize === "auto" ? { gridSize, selected: null, selectedLngLat: null } : { gridSize, res: gridSize, selected: null, selectedLngLat: null });
  },
};

export function useTerritory(): TerritoryState {
  return useSyncExternalStore(territoryStore.subscribe, territoryStore.getSnapshot, territoryStore.getSnapshot);
}
