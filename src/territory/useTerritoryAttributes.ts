import { useEffect, useMemo, useState } from "react";
import {
  attrName, industryViewAttr, loadTerritoryAttributes, territoryLang, resolveActiveAttr, withCompositionAttrs, INDUSTRY_SPEC_KEY, INDUSTRY_TOP_KEY, RESOURCE_COMPOSITION_KEY,
  type TerritoryAttribute, type TerritoryAttributesFile, type TerritoryLang,
} from "./territoryAttributes";
import { useTerritory } from "./territoryStore";
import { useTerritoryText, type TerritoryText } from "./territoryText";
import { useLocale } from "../state/localeStore";

export type TerritoryAttributesState =
  | { status: "idle" | "loading" }
  | { status: "ready"; data: TerritoryAttributesFile }
  | { status: "error"; message: string };

/** enabled 轉真才下載 attributes.json（模組層快取只抓一次；失敗時下次開啟重試） */
export function useTerritoryAttributes(enabled: boolean): TerritoryAttributesState {
  const [state, setState] = useState<TerritoryAttributesState>({ status: "idle" });
  const ready = state.status === "ready";
  useEffect(() => {
    if (!enabled || ready) return;
    let cancelled = false;
    setState({ status: "loading" });
    loadTerritoryAttributes().then(
      (data) => { if (!cancelled) setState({ status: "ready", data }); },
      (err: unknown) => { if (!cancelled) setState({ status: "error", message: err instanceof Error ? err.message : String(err) }); },
    );
    return () => { cancelled = true; };
  }, [enabled, ready]);
  return state;
}

/**
 * 面板、地圖、圖例、卡片共用：屬性清單（補上虛擬的資源組成）＋目前上色的屬性
 * （分數依排名方式換成 _cty／_typ 欄、標題換成介面語系名＋後綴）。
 */
export function useTerritoryModel(enabled: boolean) {
  const attrs = useTerritoryAttributes(enabled);
  const { activeKey, rankScope, industryView } = useTerritory();
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const list = useMemo(
    () => (attrs.status === "ready"
      ? withCompositionAttrs(attrs.data.attributes, { resource: T.compResource, forest: T.compForest, farm: T.compFarm, lake: T.compLake })
      : []),
    [attrs, T],
  );
  // 產業組成列：依切換換成特產（spec_div）或最多的一類（biz_top_div）上色；面板的選中狀態仍看 activeKey
  const paintKey = industryViewAttr(list, activeKey, industryView);
  const active = useMemo(() => {
    const label = !paintKey ? undefined
      : paintKey === INDUSTRY_SPEC_KEY || paintKey === INDUSTRY_TOP_KEY ? `${T.compIndustry}・${T.industryView(paintKey === INDUSTRY_SPEC_KEY ? "spec" : "top")}`
      : compositionLabel(T, paintKey) ?? T.scoreLabelOf(paintKey) ?? nameOf(list, paintKey, lang);
    return resolveActiveAttr(list, paintKey, rankScope, T.scopeSuffix, label);
  }, [list, paintKey, rankScope, T, lang]);
  const groups = attrs.status === "ready" ? attrs.data.groups : undefined;
  return { attrs, list, active, groups };
}

/** 一般屬性的介面語系名（英日文讀 name_en／name_ja；中文維持 label，回 undefined 不覆寫） */
function nameOf(list: readonly TerritoryAttribute[], key: string, lang: TerritoryLang): string | undefined {
  if (lang === "zh-TW") return undefined;
  const a = list.find((x) => x.key === key);
  return a ? attrName(a, lang) : undefined;
}

/** 組成型代表項的介面名（產業組成、土地組成、單位類型） */
export function compositionLabel(T: TerritoryText, key: string): string | null {
  return key === INDUSTRY_TOP_KEY ? T.compIndustry : key === RESOURCE_COMPOSITION_KEY ? T.compResource : key === "unit_type" ? T.compUnitType : null;
}
