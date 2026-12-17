/**
 * 地球總覽（spec §5.47，2026-12-01 第一階段）的純邏輯：出現門檻、四級分級、小國判定、看得到的國家清單、圖層順序。
 * 不碰 React、不碰 Mapbox 實例；接線在 `hooks/useGlobeOverview.ts`，地圖圖層在 `map/globeOverviewLayers.ts`。
 */
import type { CountryBbox, CountryCode, CountryDef } from "../constants/countries";

/**
 * 縮放 < 這個值才出現，≥ 就消失。必須小於所有國家預設鏡頭的縮放（最小是美國／中國 3.4、加拿大 3.5），
 * 從國家選單選國家才不會掉進總覽（`globeOverviewModel.test` 釘住）。
 */
export const GLOBE_OVERVIEW_MAX_ZOOM = 3.0;
/** 地圖停穩多久才出現（同 §5.42 視野提示卡；從選單飛到遠方國家途中會拉遠，不可閃一下）。 */
export const GLOBE_OVERVIEW_SETTLE_MS = 600;

/** 四級的下限（圖層數）：1–19／20–59／60–199／200+。 */
export const GLOBE_TIER_MIN = [1, 20, 60, 200] as const;
/** 四級國土上色的不透明度（單一強調色，越多越實）。第二階段拉開級距（原 0.22／0.38／0.55／0.72 深淺底圖都難一眼分出四級）。 */
export const GLOBE_TIER_FILL_OPACITY = [0.18, 0.38, 0.62, 0.9] as const;
export type GlobeTier = 0 | 1 | 2 | 3;

/** 國土範圍（bboxes 面積和，平方度）小於這個值＝小國，投影後看不到，在 `camera.center` 另加圓點（例：關島 0.17、波多黎各 1.6；台灣 8.5 不算）。 */
export const GLOBE_SMALL_COUNTRY_MAX_AREA = 4;

/** 圖層數 → 分級；0 或負數（不上色、不標）回 null。 */
export function globeTier(count: number): GlobeTier | null {
  if (!(count >= GLOBE_TIER_MIN[0])) return null;
  for (let tier = GLOBE_TIER_MIN.length - 1; tier >= 0; tier--) if (count >= GLOBE_TIER_MIN[tier]!) return tier as GlobeTier;
  return null;
}

export function bboxesArea(bboxes: readonly CountryBbox[]): number {
  return bboxes.reduce((sum, [west, south, east, north]) => sum + Math.max(0, east - west) * Math.max(0, north - south), 0);
}

export function isSmallCountry(country: Pick<CountryDef, "bboxes">): boolean {
  return bboxesArea(country.bboxes) < GLOBE_SMALL_COUNTRY_MAX_AREA;
}

/**
 * 國土範圍小於這個值（平方度）的國家，標籤放在錨點右側而不是正中，才不會把整個國家或小國圓點蓋掉（台灣 8.5、波多黎各 1.6、關島 0.17）。
 * 南韓、荷蘭、愛沙尼亞、愛爾蘭（17–21）仍置中：右移會壓到鄰國標籤（日本、英國，2026-12-01 實測）。
 */
export const GLOBE_SIDE_LABEL_MAX_AREA = 10;

export interface GlobeCountry {
  code: CountryCode;
  count: number;
  tier: GlobeTier;
  small: boolean;
  /** 標籤放錨點右側（中小國）或正中（大國） */
  labelSide: boolean;
  /** 標籤與小國圓點的錨點（國家預設鏡頭中心） */
  center: [number, number];
}

/**
 * 地球上要畫的國家：這位使用者看得到（非站主不含 `ownerOnly`）、圖層數 > 0。順序同國家清單。
 * `counts` 用 `sidebar/countryLayerCounts`（和國家選單同一支）。
 */
export function globeCountries(countries: readonly CountryDef[], isOwner: boolean, counts: Partial<Record<CountryCode, number>>): GlobeCountry[] {
  const out: GlobeCountry[] = [];
  for (const country of countries) {
    if (country.ownerOnly && !isOwner) continue;
    const count = counts[country.code] ?? 0;
    const tier = globeTier(count);
    if (tier === null) continue;
    out.push({ code: country.code, count, tier, small: isSmallCountry(country), labelSide: bboxesArea(country.bboxes) < GLOBE_SIDE_LABEL_MAX_AREA, center: country.camera.center });
  }
  return out;
}

/** 這一刻該不該顯示：縮放在門檻下、沒被抑制（拍攝模式、私人畫面、並排比較、Agent 移鏡頭）。 */
export function globeOverviewVisible(zoom: number, suppressed: boolean): boolean {
  return !suppressed && zoom < GLOBE_OVERVIEW_MAX_ZOOM;
}

/** 底圖（Mapbox 樣式本身）的 source；其他 source 都是網站加上去的資料圖層。 */
export const BASEMAP_SOURCES: ReadonlySet<string> = new Set(["composite", "mapbox", "mapbox-dem"]);

export interface StyleLayerLike {
  id: string;
  type: string;
  source?: unknown;
}

/**
 * 國土上色要插在誰前面：「第一個資料圖層」與「第一個底圖 symbol（地名）」中較前者——
 * 只蓋底圖的面與線，不蓋資料圖層也不蓋地名。都沒有時回 undefined（放最上面）。`ownIds` 是總覽自己的圖層，略過。
 */
export function globeBeforeId(layers: readonly StyleLayerLike[], ownIds: ReadonlySet<string>): string | undefined {
  for (const layer of layers) {
    if (ownIds.has(layer.id)) continue;
    if (layer.type === "background" || layer.type === "sky") continue;
    const source = typeof layer.source === "string" ? layer.source : undefined;
    const isBasemap = source !== undefined && BASEMAP_SOURCES.has(source);
    if (!isBasemap || layer.type === "symbol") return layer.id;
  }
  return undefined;
}

/** 總覽自己的圖層是不是都已經在 `beforeId` 前面（不用搬）。 */
export function globeLayersInOrder(layers: readonly StyleLayerLike[], ownIds: readonly string[], beforeId: string | undefined): boolean {
  if (beforeId === undefined) return true;
  const index = new Map(layers.map((layer, i) => [layer.id, i]));
  const before = index.get(beforeId);
  if (before === undefined) return true;
  return ownIds.every((id) => (index.get(id) ?? -1) < before);
}

/**
 * 邊緣規則（第二階段）：國家錨點和畫面中心的球面角距超過這個值（度）就不標國碼（國土照樣上色），
 * 改列在畫面下方「這一面看不清楚的國家」列。地球邊緣的國家被壓扁、標籤會疊在一起；背面（> 90°）也一併歸到這裡。
 * Mapbox Marker 自己藏背面要等移動後的計時器，剛掛上那一刻會透出來，所以由這條規則統一擋。
 */
export const GLOBE_EDGE_MAX_ANGLE = 60;

/** 兩點球面角距（度）。 */
export function angularDistance(a: readonly [number, number], b: readonly [number, number]): number {
  const rad = Math.PI / 180;
  const cos = Math.sin(a[1] * rad) * Math.sin(b[1] * rad) + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((a[0] - b[0]) * rad);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / rad;
}

/** 這個國家在目前這一面看得清楚（角距 ≤ 60°），可以標國碼。 */
export function isLabelFacing(center: readonly [number, number], point: readonly [number, number]): boolean {
  return angularDistance(center, point) <= GLOBE_EDGE_MAX_ANGLE;
}

/**
 * 「這一面看不清楚的國家」：角距超過 60° 或在背面的有資料國家（依傳入順序）。
 * 只在地球投影成立；平面投影（衛星底圖）沒有邊緣與背面，回空清單、標籤全標。
 */
export function globeEdgeCountries(countries: readonly GlobeCountry[], center: readonly [number, number], isGlobe: boolean): CountryCode[] {
  if (!isGlobe) return [];
  return countries.filter((c) => !isLabelFacing(center, c.center)).map((c) => c.code);
}

/** 國家選單底部「在地球上看全部國家」（§5.41）送出的事件；`GlobeOverview` 收到後拉遠到地球總覽。 */
export const GLOBE_OVERVIEW_REQUEST_EVENT = "pulse:globe-overview";
/** 拉遠後的縮放與緯度：經度沿用目前畫面（不換國家，只把地球轉正）。 */
export const GLOBE_OVERVIEW_ZOOM = 1.6;
export const GLOBE_OVERVIEW_LAT = 20;

export function requestGlobeOverview(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(GLOBE_OVERVIEW_REQUEST_EVENT));
}

/** 邊緣列點國家：轉到該國中心，縮放維持目前（不超過總覽門檻，免得一轉就收起總覽）。 */
export function edgeFlyZoom(currentZoom: number): number {
  return Math.min(currentZoom, GLOBE_OVERVIEW_MAX_ZOOM - 0.2);
}

/**
 * 手機點卡片底部國家 chip 轉過去時的 `flyTo` offset（px）：國家中心往上偏卡片高度的一半，落在卡片上方而不是被卡片蓋住（GLOBE-5）。
 * 卡片量不到高度（0 或非數字）時不偏移。
 */
export function mobileCardFlyOffset(cardHeight: number): [number, number] | undefined {
  if (!(cardHeight > 0)) return undefined;
  return [0, -Math.round(cardHeight / 2)];
}

/** 標籤避讓（第三輪）：一個標籤在螢幕上的矩形（左上角＋寬高，px）與圖層數。 */
export interface GlobeLabelBox {
  code: CountryCode;
  x: number;
  y: number;
  width: number;
  height: number;
  count: number;
}

/** 兩個標籤矩形之間至少留的間距（px），貼著也算重疊 */
export const GLOBE_LABEL_GAP = 2;

/**
 * 標籤互相重疊時的取捨（貪婪法）：開著國家卡的國家先放，其餘依圖層數由多到少（同數依國碼）；
 * 和已放的矩形重疊（含 `GLOBE_LABEL_GAP`）就不放。被擠掉的國家國土照樣上色，桌機列進邊緣列。
 */
export function resolveLabelCollisions(boxes: readonly GlobeLabelBox[], selected: CountryCode | null = null): { shown: CountryCode[]; crowded: CountryCode[] } {
  const order = [...boxes].sort((a, b) => Number(b.code === selected) - Number(a.code === selected) || b.count - a.count || a.code.localeCompare(b.code));
  const placed: GlobeLabelBox[] = [];
  const crowded: CountryCode[] = [];
  const hit = (a: GlobeLabelBox, b: GlobeLabelBox) =>
    a.x < b.x + b.width + GLOBE_LABEL_GAP && b.x < a.x + a.width + GLOBE_LABEL_GAP && a.y < b.y + b.height + GLOBE_LABEL_GAP && b.y < a.y + a.height + GLOBE_LABEL_GAP;
  for (const box of order) {
    if (placed.some((p) => hit(p, box))) crowded.push(box.code);
    else placed.push(box);
  }
  return { shown: placed.map((b) => b.code), crowded };
}

/**
 * 點擊優先順序（§5.47）：「整個畫面到處都能讀值」的圖層——沒有具體圖徵、點哪裡都回一個格點／像素值（風場、海流、
 * 熱島與樹冠高度 raster、海洋熱浪月幀、可及性 h3 播放層）。地球總覽顯示中點在有資料的國家上，國家卡優先於這些圖層；
 * 有具體圖徵的資料圖層（地震點等，`GIS_LAYERS` 與立體物件、國道模擬車）仍優先於國家卡。新增同類讀值圖層要加進來。
 */
export const FIELD_SAMPLE_LAYERS = [
  "windField",
  "oceanCurrents",
  "urbanHeat",
  "canopyHeight",
  "jpCanopyHeight",
  "twMarineHeatwaves",
  "twCoralBleachingHeatStress",
  "transitReachPlayback",
  "transitAccessPlayback",
] as const;

export type FieldSampleLayer = (typeof FIELD_SAMPLE_LAYERS)[number];

/** 有沒有任何「全畫面讀值」圖層開著。 */
export function fieldSampleLayerOn(vis: Partial<Record<FieldSampleLayer, boolean>> | null | undefined): boolean {
  return !!vis && FIELD_SAMPLE_LAYERS.some((key) => vis[key]);
}

/**
 * 具體圖徵沒命中之後、讀值圖層接手之前：地球總覽要不要先把這次點擊當成「點國家」。
 * 只有讀值圖層開著才需要搶（沒開時總覽本來就從 unclaimed 路徑拿到點擊）；總覽沒顯示或沒點到有資料的國家就讓給讀值。
 */
export function globeClaimsFieldClick(fieldOn: boolean, overviewShown: boolean, hitDataCountry: boolean): boolean {
  return fieldOn && overviewShown && hitDataCountry;
}
