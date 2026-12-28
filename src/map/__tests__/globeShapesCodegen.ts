/**
 * 地球總覽（spec §5.47）國土形狀產生檔的內容：腳本 scripts/countries/gen-globe-shapes.ts 與測試共用，確保兩邊口徑一致。
 *
 * 來源：npm `world-atlas` 2.x 的 countries-50m.json（Natural Earth 1:50m admin-0，公有領域）。
 * 只取 `COUNTRIES` 清單裡的國家；座標四捨五入到 `PRECISION` 位小數、去掉重複點與退化的環，
 * 地球總覽只在縮放 < 3 出現（1px 約 40km 以上），這個精度看不出差別。
 * 國界照 Natural Earth 現行畫法（台灣、中國大陸、波多黎各、關島各自一個面）。海外領地（`globeTerritories.ts` 的表：
 * 阿拉斯加、夏威夷、法國海外省、荷屬加勒比、斯瓦巴、揚馬延）從母國的面切出來，另成一個帶 `territory` 的 feature，
 * 上色時依領地自己的資料涵蓋判斷（GLOBE-6）。
 */
import type { CountryCode } from "../../constants/countries.generated";
import { territoryForPolygon } from "../../constants/globeTerritories";

export const GLOBE_SHAPES_PATH = "src/map/globeCountryShapes.generated.json";
export const WORLD_ATLAS_FILE = "world-atlas/countries-50m.json";
/** 小數位數：2 位≈1km。1 位（≈11km）只有 66KB gzip，但四捨五入會讓環自我相交，半透明上色在美國等大國內部出現疊色斜線（2026-12-01 實測），所以用 2 位（約 137KB gzip）。 */
export const PRECISION = 2;

/**
 * 兩字國碼 → Natural Earth 數字 id（＝ISO 3166-1 numeric，world-atlas 的 geometry.id）。
 * 新增國家沒填這裡 → tsc 紅（satisfies 要求每個國碼都有值）；填錯 id → globeShapes 測試紅。
 */
export const NATURAL_EARTH_IDS = {
  TW: "158",
  JP: "392",
  FR: "250",
  GB: "826",
  KR: "410",
  CA: "124",
  IE: "372",
  PH: "608",
  VN: "704",
  TH: "764",
  ID: "360",
  CN: "156",
  PR: "630",
  GU: "316",
  US: "840",
  NO: "578",
  EE: "233",
  NL: "528",
  CH: "756",
  LU: "442",
  AT: "040",
  FI: "246",
  DK: "208",
  MT: "470",
  SG: "702",
  KH: "116",
  TL: "626",
  BN: "096",
  MY: "458",
  IN: "356",
  LA: "418",
  MO: "446",
  HK: "344",
} as const satisfies Record<CountryCode, string>;

type Arc = [number, number][];
interface TopoGeometry { type: string; id?: string; arcs?: number[][] | number[][][] }
export interface Topology {
  arcs: Arc[];
  transform?: { scale: [number, number]; translate: [number, number] };
  objects: Record<string, { type: string; geometries: TopoGeometry[] }>;
}

export interface GlobeShapeFeature {
  type: "Feature";
  /** `territory`：海外領地 id（`globeTerritories.ts`）；本土沒有這個屬性 */
  properties: { code: CountryCode; territory?: string };
  geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
}
export interface GlobeShapesFile {
  _generated: string;
  type: "FeatureCollection";
  features: GlobeShapeFeature[];
}

/** 量化 arc 解碼成經緯度（TopoJSON delta 編碼）。 */
function decodeArcs(topology: Topology): [number, number][][] {
  const t = topology.transform;
  return topology.arcs.map((arc) => {
    if (!t) return arc.map(([x, y]) => [x, y] as [number, number]);
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]] as [number, number];
    });
  });
}

function ringFrom(indexes: number[], arcs: [number, number][][]): [number, number][] {
  const ring: [number, number][] = [];
  for (const index of indexes) {
    const arc = index >= 0 ? arcs[index]! : [...arcs[~index]!].reverse();
    // 相鄰 arc 共用端點：接上時去掉第一點
    arc.forEach((point, i) => { if (i > 0 || ring.length === 0) ring.push(point); });
  }
  return ring;
}

const round = (value: number) => Math.round(value * 10 ** PRECISION) / 10 ** PRECISION;

/** 四捨五入、去重複點；剩不到 4 點（含閉合點）的環丟掉。 */
function simplifyRing(ring: [number, number][]): [number, number][] | null {
  const out: [number, number][] = [];
  for (const [x, y] of ring) {
    const p: [number, number] = [round(x), round(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) out.push([first[0], first[1]]);
  return out.length >= 4 ? out : null;
}

function signedArea(ring: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i]![0] * ring[i + 1]![1] - ring[i + 1]![0] * ring[i]![1];
  return sum / 2;
}

function orient(ring: [number, number][], counterClockwise: boolean): [number, number][] {
  return (signedArea(ring) > 0) === counterClockwise ? ring : [...ring].reverse();
}

/** 某國的多邊形（外環＋洞），已簡化；整國都簡化掉時回空陣列。 */
export function countryPolygons(topology: Topology, neId: string | undefined): number[][][][] | null {
  if (!neId) return null; // 沒有 id 的 geometry（例：北賽普勒斯）不可被 undefined 比中
  const geometry = topology.objects.countries?.geometries.find((g) => g.id === neId);
  if (!geometry?.arcs) return null;
  const arcs = decodeArcs(topology);
  const polygons = (geometry.type === "Polygon" ? [geometry.arcs as number[][]] : (geometry.arcs as number[][][]));
  const out: number[][][][] = [];
  for (const polygon of polygons) {
    const [outer, ...holes] = polygon.map((ring) => simplifyRing(ringFrom(ring, arcs)));
    if (!outer) continue; // 外環太小：整塊（小島）丟掉，小國另有圓點
    // world-atlas 是 d3 慣例（外環順時針）；改成 GeoJSON RFC 7946（外環逆時針、洞順時針）
    out.push([orient(outer, true), ...holes.filter((h): h is [number, number][] => h !== null).map((h) => orient(h, false))]);
  }
  return out;
}

export function buildGlobeShapes(topology: Topology, codes: readonly CountryCode[]): GlobeShapesFile {
  const features: GlobeShapeFeature[] = [];
  for (const code of codes) {
    const polygons = countryPolygons(topology, NATURAL_EARTH_IDS[code]);
    if (!polygons) throw new Error(`world-atlas 找不到 ${code}（Natural Earth id ${NATURAL_EARTH_IDS[code]}）`);
    if (polygons.length === 0) throw new Error(`${code} 簡化後沒有任何面，請提高 PRECISION`);
    // 海外領地切成各自的 feature（本土在前，領地依多邊形出現順序）
    const parts = new Map<string, number[][][][]>([["", []]]);
    for (const polygon of polygons) {
      const id = territoryForPolygon(code, polygon[0]!)?.id ?? "";
      if (!parts.has(id)) parts.set(id, []);
      parts.get(id)!.push(polygon);
    }
    for (const [id, coordinates] of [...parts].sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : 0))) {
      if (coordinates.length === 0) continue;
      features.push({ type: "Feature", properties: id ? { code, territory: id } : { code }, geometry: { type: "MultiPolygon", coordinates } });
    }
  }
  return {
    _generated: `自動產生，請勿手改：npx vite-node scripts/countries/gen-globe-shapes.ts（來源 ${WORLD_ATLAS_FILE}，Natural Earth 公有領域；精度 ${PRECISION} 位小數）`,
    type: "FeatureCollection",
    features,
  };
}

/** 每國一行（diff 好讀），合法 JSON。 */
export function renderGlobeShapes(file: GlobeShapesFile): string {
  const features = file.features.map((feature) => `    ${JSON.stringify(feature)}`);
  return `{\n  "_generated": ${JSON.stringify(file._generated)},\n  "type": "FeatureCollection",\n  "features": [\n${features.join(",\n")}\n  ]\n}\n`;
}
