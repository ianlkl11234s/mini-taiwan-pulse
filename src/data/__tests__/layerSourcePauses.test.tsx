import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SourcePauseText } from "../../components/legend/SourcePauseNotice";
import { parseSourcePauses } from "../layerSourcePauses";

const rows = [
  { layer_key: "aqiMicroSensors", area: "高雄市", last_observed_at: "2026-12-22T05:48:00+00:00", paused: 1326, total: 1326 },
  { layer_key: "aqiMicroSensors", area: "雲林縣", last_observed_at: "2026-12-22T05:49:00+00:00", paused: 547, total: 739 },
];
describe("圖層沒有新資料的提示", () => {
  it("時間或圖層缺漏的列不採用", () => {
    expect(parseSourcePauses([...rows, { layer_key: "x", area: null, last_observed_at: null }, null, {}])).toHaveLength(2);
    expect(parseSourcePauses(null)).toEqual([]);
  });
  it("依縣市列出並取最後時間；整個來源停掉時不寫縣市；正常時不顯示", () => {
    const html = renderToStaticMarkup(<SourcePauseText pauses={parseSourcePauses(rows)} />);
    expect(html).toContain("高雄市、雲林縣多數測站暫時沒有新資料，最後更新");
    expect(html).toContain("13:49");
    const whole = renderToStaticMarkup(<SourcePauseText pauses={parseSourcePauses([{ layer_key: "aisstreamVessels", area: null, last_observed_at: "2026-12-22T06:34:22Z" }])} />);
    expect(whole).toContain(">暫時沒有新資料，最後更新");
    expect(whole).toContain("14:34");
    expect(renderToStaticMarkup(<SourcePauseText pauses={[]} />)).toBe("");
  });
});
