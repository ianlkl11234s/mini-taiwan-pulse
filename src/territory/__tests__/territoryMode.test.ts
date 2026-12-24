import { beforeEach, describe, expect, it } from "vitest";
import zhTW from "../../i18n/locales/zh-TW/territory.json";
import { territoryStore } from "../territoryStore";
import { beatCaption, eyebrowText, territoryText } from "../territoryText";

const zh = territoryText(((key: string, params?: Record<string, string | number>) =>
  String((zhTW as Record<string, string>)[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(params?.[k] ?? ""))) as never);

describe("領土格模式切換 store", () => {
  it("第一次打開預設是鄉鎮", () => {
    expect(territoryStore.getSnapshot().mode).toBe("town");
  });
});

describe("領土格模式切換 store：切換後", () => {
  beforeEach(() => { territoryStore.setMode("grid"); territoryStore.setOpen(false); });

  it("換模式清掉選取", () => {
    expect(territoryStore.getSnapshot().mode).toBe("grid");
    territoryStore.select({ h3: "x" }, [121, 25]);
    territoryStore.setMode("town");
    const s = territoryStore.getSnapshot();
    expect(s.mode).toBe("town");
    expect(s.selected).toBeNull();
    expect(s.selectedLngLat).toBeNull();
  });

  it("排名方式在各模式都保留", () => {
    territoryStore.setRankScope("county");
    territoryStore.setMode("village");
    expect(territoryStore.getSnapshot().rankScope).toBe("county");
    territoryStore.setRankScope("nation");
  });

  it("同類型只有鄉鎮、村里：格子模式選不到，切回格子時改回全台", () => {
    territoryStore.setRankScope("type");
    expect(territoryStore.getSnapshot().rankScope).toBe("nation");
    territoryStore.setMode("town");
    territoryStore.setRankScope("type");
    expect(territoryStore.getSnapshot().rankScope).toBe("type");
    territoryStore.setMode("village");
    expect(territoryStore.getSnapshot().rankScope).toBe("type");
    territoryStore.setMode("grid");
    expect(territoryStore.getSnapshot().rankScope).toBe("nation");
  });

  it("產業組成預設看特產，可切到最多的一類", () => {
    expect(territoryStore.getSnapshot().industryView).toBe("spec");
    territoryStore.setIndustryView("top");
    expect(territoryStore.getSnapshot().industryView).toBe("top");
    territoryStore.setIndustryView("spec");
  });

  it("換大類可同時換上色的屬性", () => {
    territoryStore.setGroup("產業", "score_prosperity");
    expect(territoryStore.getSnapshot()).toMatchObject({ group: "產業", activeKey: "score_prosperity" });
    territoryStore.setGroup("應變");
    expect(territoryStore.getSnapshot()).toMatchObject({ group: "應變", activeKey: "score_prosperity" });
    territoryStore.setActiveKey(null);
  });
});

describe("卡片眉標與排名文字", () => {
  it("眉標：格子卡帶大小、鄉鎮卡、村里卡", () => {
    expect(eyebrowText(zh, "grid", 5)).toBe("輪廓卡 · 約 10 公里格");
    expect(eyebrowText(zh, "grid", 6)).toBe("輪廓卡 · 約 3.5 公里格");
    expect(eyebrowText(zh, "town", NaN)).toBe("鄉鎮卡");
    expect(eyebrowText(zh, "village", NaN)).toBe("村里卡");
  });
  it("贏過全台／縣市 X% 的格子／鄉鎮／村里", () => {
    expect(beatCaption(zh, "grid", 80, null)).toBe("贏過全台 80% 的格子");
    expect(beatCaption(zh, "town", 80, null)).toBe("贏過全台 80% 的鄉鎮");
    expect(beatCaption(zh, "town", 80, "新北市")).toBe("贏過新北市 80% 的鄉鎮");
    expect(beatCaption(zh, "village", 12, null)).toBe("贏過全台 12% 的村里");
    expect(beatCaption(zh, "village", 12, "臺北市")).toBe("贏過臺北市 12% 的村里");
  });
});
