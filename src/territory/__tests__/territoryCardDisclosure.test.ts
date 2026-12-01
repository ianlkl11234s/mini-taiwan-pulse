import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CardDisclosure, StateSources } from "../TerritoryCard";

/** 領土卡狀態組：說明文字與來源行預設收合，卡片先給數字（站主 2026-12-01 回饋） */
describe("CardDisclosure", () => {
  it("預設收合：只有按鈕，aria-expanded=false，內容不渲染", () => {
    const html = renderToStaticMarkup(createElement(CardDisclosure, { label: "說明", ariaLabel: "人口增減：計算方式與限制", children: "公式內文" }));
    expect(html).toContain("<button");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="人口增減：計算方式與限制"');
    expect(html).toContain("hidden");
    expect(html).not.toContain("公式內文");
  });

  it("展開後出現說明內容，aria-controls 對到內容容器", () => {
    const html = renderToStaticMarkup(createElement(CardDisclosure, { label: "說明", defaultOpen: true, children: "公式內文" }));
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("公式內文");
    const ctl = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(ctl).toBeTruthy();
    expect(html).toContain(`id="${ctl}"`);
  });
});

describe("StateSources", () => {
  const sources = ["內政部戶政司 戶籍人口統計（2018、2025 年底）", "台電 鄉鎮用電（2025）"];

  it("收合時只顯示一行摘要，不列年度細節", () => {
    const html = renderToStaticMarkup(createElement(StateSources, { sources }));
    expect(html).toContain("資料來源：戶政司、實價登錄、財政部、主計總處、消防署、台電、能源署");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("2018、2025 年底");
  });

  it("展開後列出完整來源行", () => {
    const html = renderToStaticMarkup(createElement(StateSources, { sources, defaultOpen: true }));
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("內政部戶政司 戶籍人口統計（2018、2025 年底）；台電 鄉鎮用電（2025）");
  });
});
