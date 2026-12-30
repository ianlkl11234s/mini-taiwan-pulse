/** 第 8 批丙：育兒條件、公司設立解散、液化與斷層距離。 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { buildBlock, buildRow, childRankText, buildSections, rowsOf, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";
import { townHighlights } from "../townProfileHighlights";
import { CHILD_IDS, SECTION_DEFS } from "../townProfileSections";

const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const root = join(__dirname, "../../..");
const DATA = join(root, "public/geo/h3_territory/town_profiles_20261230.json");
const HAS = existsSync(DATA);
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const NEW = ["daycare_n", "daycare_cap", "daycare_cap_100u2", "daycare_public_pct", "kg_n", "kg_cap", "kg_cap_100", "kg_pubnp_pct", "kg_quasi_pct", "co_setup_2025", "co_exit_2025", "co_net_2025", "co_net_13y", "liq_high_pct", "fault_dist_km"];

it("15 題都有位置，主畫面仍 ≤ 6", () => {
  const placed = new Set(SECTION_DEFS.flatMap((s) => [...s.main, ...s.more]));
  for (const id of NEW) expect(placed.has(id), id).toBe(true);
  for (const s of SECTION_DEFS) expect(s.main.length, s.id).toBeLessThanOrEqual(6);
});

describe.skipIf(!HAS)("鄉鎮檔案第 8 批丙：實際資料（本機有檔才跑）", () => {
  const file = (HAS ? JSON.parse(readFileSync(DATA, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile & { _schema: { child_conditions?: string[] } };
  const mk = (lang: "zh-TW" | "en" | "ja" = "zh-TW"): ProfileCtx => {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    return {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: file._schema, towns: file.towns, bizName: (c) => c, countyName: (z) => z,
    };
  };
  const town = (name: string) => Object.values(file.towns).find((t) => t.co + t.tw === name)!;
  const rowOf = (name: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildRow(id, town(name), mk(lang));

  it("育兒條件清單與資料端一致", () => expect(CHILD_IDS).toEqual(file._schema.child_conditions));

  it("抽查數字與寫法：0 與缺值分開", () => {
    expect(rowOf("新竹縣竹北市", "daycare_n").value).toBe("66");
    expect(rowOf("新竹縣竹北市", "daycare_cap").value).toBe("2,932");
    expect(rowOf("新北市板橋區", "kg_n").value).toBe("145");
    expect(rowOf("臺北市中山區", "co_setup_2025").value).toBe("2,130");
    expect(rowOf("彰化縣芳苑鄉", "liq_high_pct").value).toBe("100.0");
    expect(rowOf("彰化縣芳苑鄉", "liq_high_pct").sub).toContain("67.9%");
    expect(rowOf("新北市泰山區", "fault_dist_km").sub).toContain("山腳斷層（第二類）");
    expect(rowOf("金門縣金寧鄉", "daycare_n")).toMatchObject({ value: "0", sub: "平臺名冊沒有登記托嬰中心" });
    expect(rowOf("金門縣金寧鄉", "daycare_cap_100u2").sub).toContain("平臺名冊沒有");
    expect(rowOf("金門縣烏坵鄉", "kg_n").value).toBe("0");
    expect(rowOf("金門縣烏坵鄉", "kg_cap_100")).toMatchObject({ value: null, missing: "3–5 歲幼兒不到 50 人，不算比率" });
    expect(rowOf("金門縣金寧鄉", "liq_high_pct")).toMatchObject({ value: null, missing: "未涵蓋：沒有土壤液化潛勢調查" });
    expect(rowOf("新北市板橋區", "kg_cap_100").caption).toContain("超過 100");
  });

  it("三語：年份、缺值原因不殘留中文", () => {
    for (const lang of ["en", "ja"] as const) for (const id of NEW) {
      const r = rowOf("金門縣烏坵鄉", id, lang);
      expect(`${r.year} ${r.missing}`, `${lang} ${id}`).not.toMatch(/名額|圖資|未滿|沒有/);
    }
  });

  it("公司區塊：累計淨增與三句限制固定顯示", () => {
    const b = buildBlock("company", town("臺北市中山區"), mk())!;
    for (const s of ["+15,633", "不含小吃店", "登記地址不等於營業地點", "不含撤銷、廢止"]) expect(b.caption).toContain(s);
  });

  it("新題不進地方重點；每段的列沒有重複", () => {
    for (const t of Object.values(file.towns)) {
      const secs = buildSections(t, mk());
      for (const h of townHighlights(secs, t)) expect(NEW, h.row.id).not.toContain(h.row.id);
      for (const s of secs) { const ids = rowsOf(s).map((r) => r.id); expect(new Set(ids).size, s.id).toBe(ids.length); }
    }
  });

  it("氣候日數：測站值附站名距離、不排名；低溫只寫約數；缺值寫原因", () => {
    expect(rowOf("臺北市大安區", "hot35_station_days")).toMatchObject({ value: "55.4", rank: null, bar: false, sub: "臺北站，距離 2.9 公里" });
    expect(rowOf("花蓮縣卓溪鄉", "hot35_station_days")).toMatchObject({ value: null, missing: "附近沒有條件相近的實測站" });
    expect(rowOf("臺東縣蘭嶼鄉", "rain_days").value).toBe("208.2");
    expect(rowOf("臺東縣蘭嶼鄉", "rain_days").rank).not.toBeNull();
    expect(rowOf("新竹縣尖石鄉", "cold10_days")).toMatchObject({ value: "約 74", rank: null, bar: false });
    expect(rowOf("臺北市中山區", "fault_dist_km", "en").sub).toContain("Sanchiao Fault");
    expect(rowOf("臺北市中山區", "fault_dist_km", "ja").sub).toContain("山腳斷層");
  });

  it("網站讀的索引檔帶斷層英文名", () => {
    const index = JSON.parse(readFileSync(DATA.replace(".json", "_index.json"), "utf8")) as { _schema: { fault_names?: Record<string, unknown> } };
    expect(index._schema.fault_names?.["山腳斷層"]).toMatchObject({ en: "Sanchiao Fault" });
  });

  it("育兒條件的位置文字和其他中性題同一套：高／低／並列", () => {
    const details = JSON.parse(readFileSync(join(root, "public/geo/h3_territory/town_details_20261224.json"), "utf8")) as { towns: Parameters<typeof childRankText>[1] };
    const codeOf = (name: string) => Object.keys(file.towns).find((c) => file.towns[c]!.co + file.towns[c]!.tw === name)!;
    const text = (name: string, id: string, lang: "zh-TW" | "en" = "zh-TW") => childRankText(mk(lang), details.towns, codeOf(name), id);
    expect(text("新竹縣竹北市", "kg_pubnp_pct")).toBe("第 7 低");
    expect(text("金門縣金寧鄉", "kg_pubnp_pct")).toMatch(/^並列第 1 高$/);
    expect(text("金門縣金寧鄉", "kg_pubnp_pct", "en")).toBe("Tied 1st highest");
  });
});
