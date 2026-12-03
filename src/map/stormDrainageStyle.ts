/**
 * 雨水下水道（stormDrainage）的配色與「真實尺寸」線寬／半徑表達式（overlayRegistry 與圖例共用）。
 *
 * 1:1 原理：Web Mercator 在緯度 φ、縮放 z 的每公尺像素 = 512·2^z ÷ (40,075,016.686·cos φ)。
 * 上游把管寬 w_m 預先除以 cos φ 存成 wd（人孔孔蓋直徑同理存 dd），前端只要乘赤道值
 * 512·2^z／40,075,016.686，任何緯度都是真實寬度。地圖未傾斜時精確；傾斜時隨透視縮放。
 */

export const STORM_DRAIN_COLORS = {
  pipe: { dark: "#22d3ee", light: "#0e7490" },
  manhole: { dark: "#e2e8f0", light: "#475569" },
  unknown: { dark: "#94a3b8", light: "#64748b" },
} as const;

/** 赤道每公尺像素（512 px 圖磚、z0）。 */
export const STORM_DRAIN_PX_PER_M_Z0 = 512 / 40_075_016.686;

/** 拉遠時的最小線寬分階：[管寬下限 m, 像素]，第一階為 <0.6 m。圖例逐列對齊。 */
export const STORM_DRAIN_MIN_PX: readonly (readonly [number, number])[] = [[0, 0.5], [0.6, 0.7], [1, 1], [2, 1.5], [3, 2.2]];

/** 依真實管寬 w_m 取最小像素（step 表達式）；scale＝「拉遠最小大小」滑桿，只放大最小寬度，不動 1:1 部分。 */
export function stormDrainMinPx(scale = 1): unknown[] {
  const [, ...rest] = STORM_DRAIN_MIN_PX;
  return ["step", ["coalesce", ["get", "w_m"], 0], (STORM_DRAIN_MIN_PX[0]?.[1] ?? 0.5) * scale, ...rest.flatMap(([m, px]) => [m, px * scale])];
}

/**
 * 真實尺寸像素＝max(最小像素, 屬性(m)×每公尺像素×factor)，z6–22 每級一個 stop。
 * zoom 只能放在頂層 interpolate，所以 max 放在每個 stop 的輸出裡；exponential 2 讓 stop 之間仍是精確 1:1。
 * factor 0.5 給圓半徑（屬性是直徑）。
 */
export function stormDrainTrueSize(prop: "wd" | "dd", minPx: number | unknown[], factor = 1): unknown[] {
  const stops: unknown[] = [];
  for (let z = 6; z <= 22; z++) {
    stops.push(z, ["max", minPx, ["*", ["coalesce", ["get", prop], 0], STORM_DRAIN_PX_PER_M_Z0 * 2 ** z * factor]]);
  }
  return ["interpolate", ["exponential", 2], ["zoom"], ...stops];
}

/** 圖磚屬性的原文值（pipeline 輸出中文代碼；popup 依此對應翻譯 key）。 */
export const STORM_SHAPE = { round: "圓管", box: "箱涵", ditch: "明溝" } as const;
export const STORM_DATE_KIND = { built: "建檔", set: "設置", buried: "埋設" } as const;
/** shape_src：形狀與尺寸來自 2021 版桃園資料（以管線編號補回） */
export const STORM_SHAPE_SRC_2021 = "2021版";
