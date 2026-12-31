// 波多黎各（PR）、關島（GU）兩個國家包的共用組裝：兩地同一份規格，各包只取自己前綴的條目。
// 有序登記簿（hosts／legends／clicks）在中央是兩地交錯的插槽 countrySlot("PR"|"GU", n)；
// hosts 與 legends 的序號：1＝行政邊界與人口，2～＝規格驅動層的連續段落（依宣告順序），最後一號＝分級面。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入。
import type { LegendEntry } from "../../components/LegendPanel";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { CountryPack } from "../types";
import { UST_CLICKS } from "./clicks";
import { UST_DATA_KEYS, UST_METRIC_KEYS } from "./keys";
import { UST_MANIFEST } from "./manifest";
import { UST_PARAMS } from "./params";
import { UST_SOURCE_INFO, type UstCc } from "./ustDataLayers";
import { GuAdminHost, GuPopulationHost, PrAdminHost, PrPopulationHost, UST_DATA_HOSTS, UST_METRIC_HOSTS } from "./ustHosts";
import { UstAdminBoundariesLegend, UstDataLegend, UstMetricLegend, UstPopulationLegend } from "./ustLegends";
import { UST_METRIC_SOURCE_INFO, UST_METRIC_SPECS } from "./ustMetricLayers";
import { UST_AREA_PANELS, UST_DATA_PANELS, UST_METRIC_PANELS } from "./ustPanels";
import { UST_DATA_SPECS } from "./ustDataLayers";

const pick = <T,>(rec: Readonly<Record<string, T>>, cc: UstCc): Record<string, T> =>
  Object.fromEntries(Object.entries(rec).filter(([key]) => key.startsWith(cc)));

/** 兩地交錯宣告的 key 清單 → 這一地的連續段落（每段一個插槽，插回中央陣列的原位）。 */
function runsOf<T>(items: readonly T[], keyOf: (item: T) => string, cc: UstCc): T[][] {
  const runs: T[][] = [];
  let inRun = false;
  for (const item of items) {
    const mine = keyOf(item).startsWith(cc);
    if (mine && !inRun) runs.push([]);
    if (mine) runs[runs.length - 1]!.push(item);
    inRun = mine;
  }
  return runs;
}

const slotsOf = <T,>(groups: readonly (readonly T[])[]): Record<number, readonly T[]> =>
  Object.fromEntries(groups.map((entries, i) => [i + 1, entries]));

const hostEntry = (key: string, Host: LayerHookEntry["Host"]): LayerHookEntry =>
  ({ id: `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`, keys: [key as LayerHookEntry["keys"][number]], Host });

const HEADER_LABELS: Record<string, string> = {
  prAdminBoundaries: "行政邊界 Administrative Boundaries",
  guAdminBoundaries: "行政邊界 Administrative Boundaries",
  prPopulation: "人口密度 Population Density",
  guPopulation: "人口密度 Population Density",
  ...Object.fromEntries(UST_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`.replace(/（(未命名|名稱未提供)）| \((unnamed|name not provided)\)/g, "")])),
  ...Object.fromEntries(UST_METRIC_SPECS.map((s) => [s.key, `${s.titleFallback.zh} ${s.titleFallback.en}`])),
};

export function makeUstPack(cc: UstCc): CountryPack {
  const admin = cc === "pr"
    ? [{ id: "usePrAdminLayers", keys: ["prAdminBoundaries"], Host: PrAdminHost }, { id: "usePrPopulationLayers", keys: ["prPopulation"], Host: PrPopulationHost }] satisfies LayerHookEntry[]
    : [{ id: "useGuAdminLayers", keys: ["guAdminBoundaries"], Host: GuAdminHost }, { id: "useGuPopulationLayers", keys: ["guPopulation"], Host: GuPopulationHost }] satisfies LayerHookEntry[];
  const hosts: LayerHookEntry[][] = [
    admin,
    ...runsOf(Object.entries(UST_DATA_HOSTS), ([key]) => key, cc).map((run) => run.map(([key, Host]) => hostEntry(key, Host))),
    ...runsOf(Object.entries(UST_METRIC_HOSTS), ([key]) => key, cc).map((run) => run.map(([key, Host]) => hostEntry(key, Host))),
  ];
  const legends: LegendEntry[][] = [
    [
      { id: `${cc}AdminBoundaries`, render: () => <UstAdminBoundariesLegend cc={cc} /> },
      { id: `${cc}Population`, render: () => <UstPopulationLegend cc={cc} /> },
    ],
    ...runsOf(UST_DATA_KEYS, (key) => key, cc).map((run) => run.map((key) => ({ id: key, render: () => <UstDataLegend layerKey={key} /> }))),
    ...runsOf(UST_METRIC_KEYS, (key) => key, cc).map((run) => run.map((key) => ({ id: key, render: () => <UstMetricLegend layerKey={key} /> }))),
  ];
  return {
    country: cc === "pr" ? "PR" : "GU",
    records: {
      layerManifest: pick(UST_MANIFEST, cc),
      layerParamsSpec: pick(UST_PARAMS, cc),
      layerSourceInfo: pick({ ...UST_SOURCE_INFO, ...UST_METRIC_SOURCE_INFO }, cc),
      featurePanels: pick({ ...UST_AREA_PANELS, ...UST_DATA_PANELS, ...UST_METRIC_PANELS }, cc),
      featureHeaderLabels: pick(HEADER_LABELS, cc),
    },
    slots: {
      legends: slotsOf(legends),
      gisClickLayers: { 1: UST_CLICKS[cc] },
      layerHosts: slotsOf(hosts),
    },
  };
}
