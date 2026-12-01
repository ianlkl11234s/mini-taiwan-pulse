import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TW_GAPFILL_ENABLED_STATISTICS_KEYS, TW_GAPFILL_STATISTICS_DOCUMENT } from "../twGapfillStatisticsRecipes";
import { getAtlasRecipe } from "../atlasStatisticsRecipes";
import { statisticsTitle, statisticsUnit, statisticsVariantLabel } from "../../i18n/statisticsText";
import { statisticsLicense, statisticsPublisher } from "../../i18n/agencyText";
import { statisticsLocationBasis } from "../statisticsLabels";

/** 領土格缺口補資料（2026-12-01）：國土利用 168851、健保身障 26770／26771、NCC 基地臺 41256（鄉鎮）的契約與外文檢查。 */
const recipes = TW_GAPFILL_STATISTICS_DOCUMENT.recipes;
const byKey = new Map(recipes.map((r) => [r.layer_key, r]));
const LOCALES = join(__dirname, "../../i18n/locales");
const CJK = /[㐀-鿿]/u;
// 日文與中文同形的詞（面積、人、用地類別名）本來就相同
const JA_SAME_AS_ZH = new Set(["面積", "人", "農業", "森林", "交通", "水利", "建築", "公共", "遊憩"]);

describe("領土格缺口補資料統計：recipe 契約", () => {
  it("6 層、key 與目錄一致、不重複、全部鄉鎮層級", () => {
    expect(recipes).toHaveLength(6);
    expect(recipes.map((r) => r.layer_key)).toEqual([...TW_GAPFILL_ENABLED_STATISTICS_KEYS]);
    expect(new Set(recipes.map((r) => r.layer_key)).size).toBe(6);
    for (const r of recipes) {
      expect(r.enabled).toBe(true);
      expect(r.level).toBe("township");
      expect(r.boundary_version).toBe("TOWN_MOI_1140318");
      expect(r.license).toBe("政府資料開放授權條款-第1版");
      expect(getAtlasRecipe(r.layer_key)?.layer_key).toBe(r.layer_key);
      expect(new Set(r.release_options.map((o) => `${o.release_id}|${JSON.stringify(o.dimensions)}`)).size).toBe(r.release_options.length);
      expect(r.release_options.some((o) => o.release_id === r.default_release_id)).toBe(true);
    }
  });

  it("popup 的資料限制（disclosure）只留 1–2 句關鍵口徑，完整說明在圖例說明", () => {
    for (const r of recipes) {
      expect(r.disclosure.length, r.layer_key).toBeLessThanOrEqual(90);
      expect(r.legend.notes?.length ?? 0, r.layer_key).toBeGreaterThan(1);
    }
  });

  it("名稱照實際算的東西寫：公園綠地廣場不簡稱、健保只含第五、六類、基地臺是執照數", () => {
    const park = [byKey.get("statsParkGreenspaceAreaTownship")!, byKey.get("statsParkGreenspacePerResidentTownship")!];
    for (const r of park) {
      expect(r.label).toContain("公園綠地廣場");
      expect(r.group_label).toBe("公園綠地廣場");
    }
    const nhi = [byKey.get("statsNhiDisabledInsuredTownship")!, byKey.get("statsNhiDisabledInsuredPer1000Township")!];
    for (const r of nhi) {
      expect(r.label).toContain("健保第五、六類身分的身心障礙者");
      expect(r.disclosure).toContain("只含健保第五、六類身分");
      expect(r.disclosure).toContain("不是全部身障者");
      expect(r.legend.notes?.join("")).toContain("不是全部身心障礙者");
      expect(r.legend.notes?.join("")).toContain("不含受僱、公教等其他投保類別");
    }
    const ncc = byKey.get("statsMobileBaseStationLicencesTownship")!;
    expect(ncc.label).toBe("行動通信基地臺執照數");
    expect(ncc.disclosure).toContain("不是涵蓋率");
    expect(ncc.legend.notes?.join("")).toContain("不是涵蓋率");
  });

  it("每人公園綠地廣場面積寫明分母期別（兩期各自為 112、114 年 12 月底戶籍人口）", () => {
    const r = byKey.get("statsParkGreenspacePerResidentTownship")!;
    expect(r.disclosure).toContain("112、114 年底");
    for (const text of [r.legend.notes?.join("") ?? ""]) {
      expect(text).toContain("112 年");
      expect(text).toContain("114 年");
      expect(text).toContain("12 月底戶籍人口");
    }
    expect(r.release_options.map((o) => o.period_end).sort()).toEqual(["2023-12-31", "2025-12-31"]);
    expect(r.unit).toBe("㎡/人");
    expect(r.derived).toBe(true);
  });

  it("原始數／比例同一個 toggle 群組（同 group、不同 option_label）", () => {
    const park = ["statsParkGreenspaceAreaTownship", "statsParkGreenspacePerResidentTownship"].map((k) => byKey.get(k)!);
    expect(new Set(park.map((r) => r.group)).size).toBe(1);
    expect(new Set(park.map((r) => r.option_label)).size).toBe(2);
    const nhi = ["statsNhiDisabledInsuredTownship", "statsNhiDisabledInsuredPer1000Township"].map((k) => byKey.get(k)!);
    expect(new Set(nhi.map((r) => r.group)).size).toBe(1);
    expect(new Set(nhi.map((r) => r.option_label)).size).toBe(2);
  });

  it("基地臺：4G 口徑斷點寫在圖例說明與資料限制，且只有年底期與最新期", () => {
    const r = byKey.get("statsMobileBaseStationLicencesTownship")!;
    const notes = r.legend.notes?.join("") ?? "";
    for (const text of [notes, r.disclosure]) {
      expect(text).toContain("114-12-31");
      expect(text).toContain("4G 一般型基地臺");
    }
    expect(notes).toContain("71,388");
    expect(notes).toContain("58,905");
    expect(notes).toContain("107-12-31");
    const ends = [...new Set(r.release_options.map((o) => o.period_end))].sort();
    expect(ends).toEqual(["2019-12-31", "2020-12-31", "2021-12-31", "2022-12-31", "2023-12-31", "2024-12-31", "2025-12-31", "2026-10-31"]);
    expect(r.release_options.every((o) => o.period_start === o.period_end)).toBe(true);
    // 109-12 的 4G 來源同鄉鎮有兩列，只收 5G
    const dec2020 = r.release_options.filter((o) => o.period_end === "2020-12-31").map((o) => o.dimensions["generation"]);
    expect(dec2020).toEqual(["5G"]);
    expect(r.dimensions.map((d) => d.key)).toEqual(["generation"]);
    expect(r.status_labels.missing).toContain("不是 0");
  });

  it("健保身障：22 期、維度為保險類別×年齡組、每千人只有 12 月期、缺值標籤寫明不是 0", () => {
    const count = byKey.get("statsNhiDisabledInsuredTownship")!;
    const rate = byKey.get("statsNhiDisabledInsuredPer1000Township")!;
    expect(new Set(count.release_options.map((o) => o.period_end)).size).toBe(22);
    expect(count.release_options).toHaveLength(22 * 6);
    expect(count.dimensions.map((d) => d.key).sort()).toEqual(["age_group", "insurance_category"]);
    expect(count.dimensions.find((d) => d.key === "age_group")!.options.map((o) => o.value)).toEqual(["全部年齡", "65 歲以上"]);
    const ends = [...new Set(rate.release_options.map((o) => o.period_end))].sort();
    expect(ends).toEqual(["2018-12-31", "2019-12-31", "2020-12-31", "2021-12-31", "2022-12-31", "2023-12-31", "2024-12-31", "2025-12-31"]);
    for (const r of [count, rate]) {
      expect(r.status_labels.missing).toContain("不是 0");
      expect(r.legend.notes?.join("")).toContain("新竹市東區、北區、香山區與嘉義市東區、西區");
    }
    expect(rate.disclosure).toContain("全部戶籍人口");
  });

  it("國土利用一級用地：9 類維度、預設農業", () => {
    const r = byKey.get("statsLandUseClassAreaTownship")!;
    const dim = r.dimensions[0]!;
    expect(dim.key).toBe("land_use_class");
    expect(dim.options.map((o) => o.value)).toEqual(["農業", "森林", "交通", "水利", "建築", "公共", "遊憩", "礦鹽", "其他"]);
    expect(dim.default).toBe("農業");
    expect(r.disclosure).toContain("水利含海面");
  });
});

describe("領土格缺口補資料統計：外文介面不混中文", () => {
  const readOne = (locale: string, file: string): Record<string, string> => JSON.parse(readFileSync(join(LOCALES, locale, file), "utf8"));
  const readLayers = (locale: string) => Object.assign({}, ...readdirSync(join(LOCALES, locale)).filter((f) => /^layers(\.[a-z]{2})?\.json$/.test(f)).map((f) => readOne(locale, f)));
  for (const locale of ["en", "ja"] as const) {
    const messages: Record<string, string> = { ...readLayers(locale) };
    for (const file of ["enums.statLocationBasis.json", "enums.statLicense.json", "enums.statPublisher.json", "enums.agency.json", "enums.agencySuffix.json", "enums.license.json", "enums.statGroup.json", "enums.statistics.json", "enums.statLegendNote.json", "enums.statVariant.json", "enums.statUnit.json", "enums.statDisclosure.json", "themes.json"]) {
      Object.assign(messages, readOne(locale, file));
    }
    const ctx = { active: locale, lookup: (key: string) => messages[key] ?? null } as never;
    it(`${locale}：圖層名、群組、口徑選項、單位、位置口徑、機關、授權、圖例說明、資料限制與維度都有譯文`, () => {
      const pairs = recipes.flatMap((r) => [
        [r.label, statisticsTitle(r.layer_key, r.label, ctx)],
        [r.group_label, messages[`enum.statGroup.${r.group_label}`] ?? r.group_label],
        [r.option_label, statisticsVariantLabel(r.option_label, ctx) ?? r.option_label],
        [r.subgroup, messages[`theme.${r.subgroup}`] ?? r.subgroup],
        [r.unit, statisticsUnit(r.unit, ctx)],
        [r.location_semantics, statisticsLocationBasis(r.location_semantics, ctx)],
        [r.publisher, statisticsPublisher(r.publisher, ctx)],
        [r.license, statisticsLicense(r.license, ctx)],
        [r.disclosure, messages[`enum.statDisclosure.${r.disclosure}`] ?? r.disclosure],
        ...[...(r.legend.notes ?? []), r.legend.zero_note, ...Object.values(r.status_labels)].filter(Boolean).map((label) => [label, messages[`enum.statLegendNote.${label}`] ?? label]),
        ...r.dimensions.flatMap((d) => [[d.key, messages[`enum.statDim.${d.key}`] ?? d.key], ...d.options.map((o) => [o.value, messages[`enum.statDimValue.${d.key}.${o.value}`] ?? o.value])]),
      ].filter(([zh]) => CJK.test(zh!)).map(([zh, text]) => [r.layer_key, zh!, text!] as const));
      const leaks = pairs.filter(([, zh, text]) => (text === zh && !(locale === "ja" && JA_SAME_AS_ZH.has(zh))) || (locale === "en" && CJK.test(text))).map(([key, zh]) => `${key}: ${zh.slice(0, 40)}`);
      expect([...new Set(leaks)]).toEqual([]);
    });
  }
});
