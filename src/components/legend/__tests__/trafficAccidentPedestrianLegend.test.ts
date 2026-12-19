import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { layerParamsStore } from "../../../state/layerParamsStore";
import { TrafficAccidents2025Legend, TrafficAccidents2026Legend } from "../g36SafetyLegends";

const CASES = [
  { key: "trafficAccidents2025", Legend: TrafficAccidents2025Legend, all: ["1,600", "401,446"], pedestrian: ["· 216", "18,947"] },
  { key: "trafficAccidents2026", Legend: TrafficAccidents2026Legend, all: ["1,293", "318,798"], pedestrian: ["· 150", "14,514"] },
] as const;

describe("交通事故圖例件數跟著「只看行人與車輛的事故」", () => {
  afterEach(() => CASES.forEach(({ key }) => layerParamsStore.setParam(key, `${key}PedestrianOnly`, false)));

  it.each(CASES)("$key", ({ key, Legend, all, pedestrian }) => {
    const rows = () => renderToStaticMarkup(createElement(Legend)).replace(/<[^>]+>/g, " ");
    for (const n of all) expect(rows()).toContain(n);
    layerParamsStore.setParam(key, `${key}PedestrianOnly`, true);
    for (const n of pedestrian) expect(rows()).toContain(n);
    expect(rows()).not.toContain(all[1]);
  });
});
