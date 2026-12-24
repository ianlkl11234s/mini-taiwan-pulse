import { afterEach, describe, expect, it } from "vitest";
import { buildDefaultVisibility } from "../layerVisibilityStore";
import { layerParamsStore } from "../layerParamsStore";
import {
  HEATMAP_PALETTE_KEYS, gridRampFor, heatmapRampFor, heatmapStackFactor, layerPaletteId,
} from "../layerPalette";
import { HEATMAP } from "../../map/mapStyleScale";
import { PALETTE_IDS, paletteRamp, resampleRamp } from "../../map/palettes";
import {
  FALLBACK_HEATMAP_PALETTE, HEATMAP_PALETTE_OVERRIDES, HEATMAP_SAME_PALETTE_ALLOWED, THEME_HEATMAP_PALETTE,
  defaultHeatmapPalette, layerHeatmapTheme,
} from "../../map/heatmapPaletteDefaults";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { OVERLAY_REGISTRY, RE_PALETTES } from "../../map/overlayRegistry";
import { getParamsSpec } from "../../data/layerParamsSpec";
import type { LayerVisibility } from "../../types";
import { applyLayerControl, describeLayerControls } from "../../research/layerControls";
import { captureSceneParams, resolveSceneRestore } from "../../lib/memberSceneAdapter";
import type { MemberSceneSnapshot } from "../../lib/memberSchema";
import { loadAllPacks } from "../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5a）一起驗
await loadAllPacks();

afterEach(() => layerParamsStore.reset());

describe("R7 顏色解析器", () => {
  it("熱區預設依主題（診所＝醫療 PuBu）；換色盤後 paint 跟著換，暗淡各用自己那版", () => {
    expect(heatmapRampFor("medClinic", true)).toEqual(paletteRamp("PuBu", true));
    layerParamsStore.setParam("medClinic", "medClinicPalette", "viridis");
    expect(heatmapRampFor("medClinic", true)).toEqual(paletteRamp("viridis", true));
    expect(heatmapRampFor("medClinic", false)).toEqual(paletteRamp("viridis", false));
    const heat = OVERLAY_REGISTRY.find((c) => c.id === "medClinic")!.layers.find((l) => l.type === "heatmap")!;
    expect(JSON.stringify(heat.paint(false, {})["heatmap-color"])).toContain("rgba(70,192,111,"); // viridis 淡版第 1 階 #46c06f
  });

  it("色盤只換熱區，不改點的顏色", () => {
    const config = OVERLAY_REGISTRY.find((c) => c.id === "medClinic")!;
    const before = config.layers.filter((l) => l.type === "circle").map((l) => JSON.stringify(l.paint(true, {})["circle-color"]));
    layerParamsStore.setParam("medClinic", "medClinicPalette", "batlow");
    const after = config.layers.filter((l) => l.type === "circle").map((l) => JSON.stringify(l.paint(true, {})["circle-color"]));
    expect(after).toEqual(before);
  });

  it("網格預設沿用現行色系（viridis／magma／cividis；YlOrRd、inferno → YlOrBr）", () => {
    expect(layerPaletteId("factoryDensityGrid")).toBe("viridis");
    expect(layerPaletteId("companyCapitalGrid")).toBe("magma");
    expect(layerPaletteId("companyAgeStructure")).toBe("cividis");
    expect(layerPaletteId("realEstatePresaleGrid")).toBe("YlOrBr");
    expect(layerPaletteId("jpPopulationMesh1km")).toBe("YlOrBr");
    expect(layerPaletteId("propertyValueGrid", "propertyValueGridPalette")).toBe("YlOrBr");
    expect(gridRampFor("propertyValueGrid", true, 9, "propertyValueGridPalette")).toHaveLength(9);
  });

  it("租賃網格預設 batlow、日本旅宿密度預設 YlOrBr；換色只動網格，租賃 3D 點色表不變", () => {
    expect(layerPaletteId("realEstateRentalGrid")).toBe("batlow");
    expect(layerPaletteId("jpAccommodationDensity")).toBe("YlOrBr");
    const pointColors = [...RE_PALETTES.rental.colors];
    const fill = () => OVERLAY_REGISTRY.find((c) => c.id === "realEstateRentalGrid")!.layers.find((l) => l.suffix === "rental-fill")!;
    const before = JSON.stringify(fill().paint(true, {})["fill-color"]);
    expect(before).toContain(paletteRamp("batlow", true)![0]!);
    layerParamsStore.setParam("realEstateRentalGrid", "realEstateRentalGridPalette", "viridis");
    expect(JSON.stringify(fill().paint(true, {})["fill-color"])).not.toBe(before);
    expect(RE_PALETTES.rental.colors).toEqual(pointColors);
    expect(RE_PALETTES.rental.colors).toHaveLength(6);
    const dens = OVERLAY_REGISTRY.find((c) => c.id === "jpAccommodationDensity")!.layers.find((l) => l.type === "fill")!;
    expect(JSON.stringify(dens.paint(true, {})["fill-color"])).toContain(paletteRamp("YlOrBr", true)![0]!);
    layerParamsStore.setParam("jpAccommodationDensity", "jpAccommodationDensityPalette", "viridis");
    expect(JSON.stringify(dens.paint(true, {})["fill-color"])).toContain(paletteRamp("viridis", true)![0]!);
  });

  it("whenDefault：選單停在預設時用指定色盤，換色後用所選", () => {
    expect(gridRampFor("jpPopulationMesh1km", true, 6, undefined, "BuPu")).toEqual(resampleRamp(paletteRamp("BuPu", true)!, 6));
    layerParamsStore.setParam("jpPopulationMesh1km", "jpPopulationMeshPalette", "tokyo");
    expect(gridRampFor("jpPopulationMesh1km", true, 6, undefined, "BuPu")).toEqual(resampleRamp(paletteRamp("tokyo", true)!, 6));
  });

  it("日本醫療 5 層共用一個網格色盤（改一層，其他層一起變）", () => {
    layerParamsStore.setParam("jpMedicalClinics", "jpMedicalGridPalette", "acton");
    expect(layerPaletteId("jpMedicalHospitals")).toBe("acton");
    expect(layerPaletteId("jpCarePlanning")).toBe("viridis");
  });

  it("Q6 B：同時開 ≥2 層可換色熱區才降透明度", () => {
    const vis = (on: string[]) => ({ ...buildDefaultVisibility(), ...Object.fromEntries(on.map((k) => [k, true])) }) as LayerVisibility;
    expect(heatmapStackFactor(vis(["medClinic"]))).toBe(1);
    expect(heatmapStackFactor(vis(["medClinic", "medAED"]))).toBe(HEATMAP.stackedOpacity);
    expect(heatmapStackFactor(vis(["medClinic", "rainGauge"]))).toBe(1);
  });

  it("熱區色盤清單：每層預設＝主題表結果（覆寫 > 主題 > magma）", () => {
    // 2026-10-31 +14 台灣＋日本面層代表點熱區（§3.8 V-5，repPointLayers）
    // 2026-10-31 +6 英國 §3.8：林地、開放進入地、樹木保護、規劃限制區（代表點熱區）、森林遊憩、AADF 交通計數點
    // 2026-10-31 +6 H1 軌：英國海岸侵蝕（代表點熱區）＋台灣 v2 重切檔 5 層（防空避難、補習班、省道里程牌、國道標誌、地名）
    // 2026-10-31 +3 I 軌：年度崩塌地、逐口魚塭、河川面（代表點熱區）
    // 2026-11-04 +2 加拿大第 0＋1 波：公共運輸站點、油氣設施
    // 2026-11-04 +1 加拿大第 2 波：郵遞分區 FSA 代表點熱區
    // 2026-11-06 +2 南韓第 6 波：都市公園熱區、墓地代表點熱區
    // 2026-11-06 +2 加拿大第 3 波：NPRI 設施、地震熱區
    // 2026-11-06 +2 日本第二輪：自然公園地域、国立公園（代表點熱區）
    // 2026-11-07 +2 南韓第 7 波：學校、醫院與藥局（格網熱區）
    // 2026-11-07 +2 愛爾蘭第 2 波：商業房產估值熱區、國有登記土地代表點熱區
    // 2026-11-08 +1 愛爾蘭第 3a 波：水質監測站與污水廠熱區
    // 2026-11-08 +1 愛爾蘭第 4 波：大眾運輸站牌熱區
    // 2026-11-08 +1 愛爾蘭第 5 波：都柏林樹木熱區
    // 2026-11-08 +1 愛爾蘭第 8 波：文化資產（SMR＋NIAH）熱區
    // 2026-11-08 +2 愛爾蘭第 9 波：土地使用分區代表點熱區、規劃申請案熱區
    // 2026-11-08 +1 愛爾蘭第 5c 波：Coillte 森林入口熱區（站主限定）
    // 2026-11-09 +1 G53 批 1：國道百公尺樁熱區
    // 2026-11-10 +1 G53 批 2／3：TEDS 點源工廠熱區
    // 2026-11-10 +1 G53 批 2／3：事件型崩塌目錄代表點熱區
    // 2026-11-10 +1 G53 批 2／3：iOcean 垂釣回報格網彙總熱區
    // 2026-11-10 +3 南韓第 8 波：國家遺產、住宿、敬老堂
    // 2026-11-13 +1 菲律賓第 1 波：加油站
    // 2026-11-14 +3 南韓第 10 波：保護樹、自行車停放處、安全緊急鈴
    // 2026-11-14 +2 英國第 13 波 OSM：公共設施、宗教場所
    // 2026-11-16 +7 菲律賓第 3–9 波：取水許可、學校、醫療院所、公共設施、金融據點、宗教場所、運動場館
    // 2026-11-13 +1 中國第 1 波：公交站（站主限定）
    // 2026-11-16 +2 中國第 5 波：學校、醫療（站主限定）
    // 2026-11-20 +1 台灣圖層延伸 B3：國家公園物種調查點位（自然保育主題第一個熱區層）
    // 2026-11-22 +1 泰國第 1 波：加油站
    // 2026-11-22 +1 泰國第 3 波：道路事故
    // 2026-11-22 +6 泰國第 5–7 波：學校、幼兒班、醫療、宗教場所、住宿、銀行
    // 2026-11-23 +2 泰國第 9 波：運動場地、工廠
    // 2026-11-23 -1 泰國住宿改 per-feature minzoom 分級、不用熱區
    // 2026-11-24 +2 印尼第 3、2 波：橋梁、地名（≥1 萬點）
    // 2026-11-24 +5 印尼第 5–6 波：學校、醫療、銀行、宗教場所、住宿（≥1 萬點）
    // 2026-11-24 +2 國道靜態批：路殺紀錄（10.7 萬點）、植物生態調查（3 萬點）
    // 2026-11-24 +1 國道動物生態調查（8.5 萬點）
    // 2026-11-25 +1 美國第 1 波：風機與大型太陽能（≥1 萬點）
    // 2026-12-01 +3 挪威：公共運輸站點、山崩事件、土壤污染地（≥1 萬點）
    // 2026-12-01 +5 荷蘭：大眾運輸站、交通事故、充電站、地下水監測井、國定古蹟（≥1 萬點）
    // 2026-12-01 +1 瑞士：大眾運輸站（≥1 萬點）
    // 2026-12-01 +1 台灣：iTaiwan 公共 Wi-Fi 熱點（≥1 萬點）
    // 2026-12-05 +7 法國第 0–6 波：交通事故、充電站、學校、AED、坡地災害、水質測站、墓園（點熱區）
    // 2026-12-09 +1 衛星植被擾動（實驗）全台事件代表點（48 萬點）
    // 2026-12-15 +1 泰國補洞：地方重要濕地點（3.6 萬點）
    // 2026-12-16 +4 法國補洞：圖書館、文化場所、受保護文化資產、FINESS 社福機構（點熱區）
    // 2026-12-18 +3 新加坡：公園設施、公共 AED、回收點（點熱區）
    // 2026-12-18 +5 柬埔寨落地（轟炸、未爆彈、學校 ROAP、地名等點熱區）
    // 2026-12-18 +1 汶萊：GBIF 物種出現紀錄（6.3 萬點）
    // 2026-12-23 +2 台灣補洞：涼適點、交通號誌（≥1 萬點）
    // 2026-12-24 +2 波多黎各：道路設施、地震紀錄（≥1 萬點）
    expect(HEATMAP_PALETTE_KEYS).toHaveLength(201);
    for (const key of HEATMAP_PALETTE_KEYS) {
      const spec = getParamsSpec(key)!.find((s) => s.kind === "palette" && s.role === "heatmap")!;
      const theme = layerHeatmapTheme(key);
      const expected = HEATMAP_PALETTE_OVERRIDES[key] ?? (theme ? THEME_HEATMAP_PALETTE[theme] : undefined) ?? FALLBACK_HEATMAP_PALETTE;
      expect(spec.default, key).toBe(expected);
      expect(defaultHeatmapPalette(key)).toBe(expected);
    }
  });

  it("熱區預設色盤只用色盤庫 17 組；每層都查得到主題（不靠兜底 magma）", () => {
    for (const id of [...Object.values(THEME_HEATMAP_PALETTE), ...Object.values(HEATMAP_PALETTE_OVERRIDES)]) {
      expect(PALETTE_IDS).toContain(id);
    }
    for (const key of Object.keys(HEATMAP_PALETTE_OVERRIDES)) expect(HEATMAP_PALETTE_KEYS, key).toContain(key);
    for (const key of HEATMAP_PALETTE_KEYS) {
      const theme = layerHeatmapTheme(key);
      expect(theme && (THEME_HEATMAP_PALETTE[theme] || HEATMAP_PALETTE_OVERRIDES[key]), `${key} 的主題 ${theme} 不在主題表`).toBeTruthy();
    }
  });

  it("使用者點名的英國圖層（2026-10-31）", () => {
    expect(layerPaletteId("gbGreenspace")).toBe("viridis");
    expect(layerPaletteId("gbSportsFacilities")).toBe("PuBuGn");
    expect(layerPaletteId("gbCemeteries")).toBe("batlow");
    expect(layerPaletteId("gbCareHomes")).toBe("PuBuGn");
    expect(layerPaletteId("gbCareServices")).toBe("PuBuGn");
    expect(layerPaletteId("gbBrownfield")).toBe("bilbao");
  });

  it("同國同主題的熱區預設不撞色（新圖層撞色 → 在覆寫表錯開）", () => {
    const allowed = new Set(HEATMAP_SAME_PALETTE_ALLOWED.map(([a, b]) => [a, b].sort().join("|")));
    const manifest = LAYER_MANIFEST as Record<string, { country?: string }>;
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const key of HEATMAP_PALETTE_KEYS) {
      const slot = `${manifest[key]?.country}|${layerHeatmapTheme(key)}|${defaultHeatmapPalette(key)}`;
      const other = seen.get(slot);
      if (other && !allowed.has([other, key].sort().join("|"))) clashes.push(`${other} × ${key}（${slot}）`);
      else seen.set(slot, key);
    }
    expect(clashes).toEqual([]);
  });

  it("場景存檔存回選色；不在色盤庫的值還原成預設", () => {
    layerParamsStore.setParam("medClinic", "medClinicPalette", "speed");
    const params = captureSceneParams(["medClinic"], layerParamsStore.getAll());
    expect(params.medClinic?.medClinicPalette).toBe("speed");
    const scene = (p: Record<string, Record<string, string | number | boolean>>) => ({ layers: ["medClinic"], params: p, basemap: "dark" }) as unknown as MemberSceneSnapshot;
    const ok = resolveSceneRestore(scene(params), new Set(["medClinic"]), new Set(), ["dark"]);
    expect(ok.params.medClinic?.medClinicPalette).toBe("speed");
    const bad = resolveSceneRestore(scene({ medClinic: { medClinicPalette: "jet" } }), new Set(["medClinic"]), new Set(), ["dark"]);
    expect(bad.params.medClinic?.medClinicPalette).toBe(defaultHeatmapPalette("medClinic"));
    expect(bad.skipped.some((s) => s.includes("medClinicPalette"))).toBe(true);
  });

  it("Agent 白名單隨 spec：palette 控件可描述、可設、拒收庫外值", () => {
    const c = describeLayerControls("medClinic", new Set()).controls.find((x) => x.kind === "palette")!;
    expect(c.controlId).toBe("medClinicPalette");
    expect(c.options).toHaveLength(17);
    expect(applyLayerControl({ layerKey: "medClinic", controlId: c.controlId, expectedValue: "PuBu", value: "batlow" }, new Set())).toBe("batlow");
    expect(() => applyLayerControl({ layerKey: "medClinic", controlId: c.controlId, expectedValue: "batlow", value: "jet" }, new Set())).toThrow("LAYER_CONTROL_VALUE_INVALID");
  });
});
