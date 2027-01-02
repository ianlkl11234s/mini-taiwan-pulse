import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LayerVisibility } from "../../../types";
import type { SatelliteRecordsState } from "../../../hooks/useSatelliteRecords";
import { LAYER_MANIFEST } from "../../../data/layerManifest";
import { SATELLITE_LABELS } from "../../../data/satelliteTypes";
import { INTL_GROUPS_META } from "../../satelliteConsole/satelliteConsoleTokens";
import { SatelliteLegend } from "../transportLegends";

const tle = vi.hoisted(() => ({ state: null as unknown }));
vi.mock("../../../hooks/useSatelliteRecords", () => ({ useSatelliteRecords: () => tle.state }));

const LOCALES = import.meta.glob<Record<string, string>>("../../../i18n/locales/*/{satelliteConsole,enums.satellite,enums.satelliteConsole,themes,layers}.json", { eager: true, import: "default" });
const INTL = INTL_GROUPS_META.map((g) => g.key);
const RECON = /偵察|情報收集|情報採集|情報収集|recon/i;
/** 2027-01-02 正式站實際清單裡沒有的型號；名稱、說明不可再提 */
const ABSENT = /\bKH\b|\bIGS\b|\bCSO\b|PERSONA|RESURS|COSMOS|\bOfeq\b|\bEROS\b|SARah|IRIS-C/;

describe("衛星命名：九國含氣象、科學、通訊衛星，不可整批稱為偵察", () => {
  it("圖例名稱、圖層名與說明", () => {
    for (const { key, layerKey } of INTL_GROUPS_META) {
      const entry = JSON.stringify([LAYER_MANIFEST[layerKey], INTL_GROUPS_META.find((g) => g.key === key)]);
      for (const text of [SATELLITE_LABELS[key], entry]) {
        expect(text, key).not.toMatch(RECON);
        expect(text, key).not.toMatch(ABSENT);
      }
    }
    expect(JSON.stringify(LAYER_MANIFEST.satellitesTaiwan)).not.toMatch(ABSENT);
  });

  it("三語文字：主控台、類別、主題、圖層名", () => {
    const texts = Object.entries(LOCALES).flatMap(([file, dict]) => Object.entries(dict)
      .filter(([k]) => k.startsWith("satelliteConsole.cov.") || k === "satelliteConsole.group.intlRecon" || k.startsWith("theme.")
        || INTL.some((c) => k === `enum.satelliteCategory.${c}` || k === `enum.satelliteGroupAlt.${c}` || k === `enum.satelliteGroup.${c}`) || INTL_GROUPS_META.some((g) => k === `layer.${g.layerKey}`))
      .map(([k, v]) => [`${file} ${k}`, v] as const));
    expect(texts.length).toBeGreaterThan(50);
    for (const [where, text] of texts) expect(text, where).not.toMatch(RECON);
    for (const [where, text] of texts.filter(([w]) => / (enum|layer)\./.test(w))) expect(text, where).not.toMatch(ABSENT);
  });
});

describe("圖例：某國 0 顆", () => {
  const NOTE = "目前沒有可顯示的衛星軌道資料";
  const draw = (...keys: string[]) => renderToStaticMarkup(createElement(SatelliteLegend, { visibility: Object.fromEntries(keys.map((k) => [k, true])) as unknown as LayerVisibility }));
  const ok = (...cats: string[]): SatelliteRecordsState => ({ status: "ok", fetchedAt: 1, records: cats.map((category, i) => ({ noradId: i, name: "X", category, tleLine1: "", tleLine2: "" })) as SatelliteRecordsState["records"] });
  beforeEach(() => { tle.state = ok("usa"); });

  it("讀完是 0 顆才註明，有衛星的國家不註明", () => {
    expect(draw("satellitesIsrael")).toContain(NOTE);
    expect(draw("satellitesUSA")).not.toContain(NOTE);
    expect(draw("satellitesUSA", "satellitesIsrael").split(NOTE)).toHaveLength(2);
  });

  it("讀取中或讀取失敗不寫成沒有資料", () => {
    for (const status of ["loading", "error"] as const) {
      tle.state = { status, records: [], fetchedAt: null };
      expect(draw("satellitesIsrael")).not.toContain(NOTE);
    }
  });
});
