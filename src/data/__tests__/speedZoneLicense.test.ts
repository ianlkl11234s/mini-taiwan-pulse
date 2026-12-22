import { describe, expect, it } from "vitest";
import { twSectionSpeedSegmentsDescriptor } from "../../research/twSectionSpeedSegmentsDataset";
import { SPEED_ZONE_SEGMENT_SOURCE } from "../techEnforcementTypes";

/** 面板的來源卡不可比資料集描述檔少講授權疑慮（SourceFooter 只顯示 license 字串）。 */
describe("區間測速來源授權註記與資料集描述檔一致", () => {
  it("描述檔的授權保留語（分號後）也出現在面板來源常數", () => {
    const caveat = twSectionSpeedSegmentsDescriptor.license.split("；")[1];
    expect(caveat).toContain("未逐檔確認");
    expect(SPEED_ZONE_SEGMENT_SOURCE.license).toContain(caveat);
  });
});
