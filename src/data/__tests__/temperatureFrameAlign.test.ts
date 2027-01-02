import { describe, expect, it } from "vitest";
import { alignFrameValues } from "../temperatureLoader";

describe("alignFrameValues（溫度值對齊格子）", () => {
  it("筆數相同時原樣回傳", () => {
    expect(alignFrameValues([20, 21, 22], 3)).toEqual([20, 21, 22]);
  });

  it("同一觀測時間寫入兩份或三份時，每格只取一個", () => {
    expect(alignFrameValues([20, 20, -3, -3, 15, 15], 3)).toEqual([20, -3, 15]);
    expect(alignFrameValues([1, 1, 1, 2, 2, 2], 2)).toEqual([1, 2]);
  });

  it("格數對不上就不畫，不猜位置", () => {
    expect(alignFrameValues([20, 21], 3)).toBeNull();
    expect(alignFrameValues([20, 20, 21, 22], 3)).toBeNull();
    expect(alignFrameValues([], 3)).toBeNull();
    expect(alignFrameValues([20], 0)).toBeNull();
  });
});
