/**
 * 領土格「固定格子大小」的自訂 WebGL 圖層：一級 H3 格（res9 約 39 萬格）一次畫完，不靠 PMTiles 磚。
 *
 * - 幾何（扇形六角形）由 territoryGeomWorker 算好後只上傳一次；換屬性只換每頂點顏色 buffer。
 * - 透明度是 uniform：顏色 A＝255 代表有值或「沒有」（跟滑桿），A＝0 代表未涵蓋（淡灰底＋斜線），
 *   A＝128 代表沒有上色屬性或這一級不提供（只有淡灰底，同自動模式不畫斜線冒充未涵蓋）；拉滑桿不重傳。
 * - 未涵蓋另疊螢幕座標斜線（同 MISSING_HATCH 8 px、45°、35%），和自動模式的缺值斜線同一種畫法。
 * - 格縫：比照自動模式的 line 圖層（有值＝底圖色細縫 0.55、未涵蓋＝灰線），在片段著色器用「到格邊距離」畫；
 *   格子小於數個像素時淡出（自動模式在這種縮放根本不會出現這麼細的格子，不畫縫才不會整片被縫蓋暗）。
 * - 頂點是相對台灣中心的偏移：矩陣在 JS 用雙精度乘上平移後再上傳，放大到街區也不抖。
 * - 地球投影（本站 zoom < 6）：照 transitReachCustomLayer 的做法，ECEF 經 globeToMerc 與 mercator 依過渡係數混合。
 * - 換底圖時 Mapbox 會 onRemove／onAdd：幾何與顏色留在閉包裡，重掛時再上傳；onRemove 釋放所有 GL 物件。
 */
import type { CustomLayerInterface, Map as MapboxMap } from "mapbox-gl";
import { invertMat4 } from "./transitReachCustomLayer";
import type { CellGeometry } from "../territory/territoryGeom";

export const TERRITORY_CELLS_LAYER_ID = "territory-h3-fixed";

const VS = `
precision highp float;
attribute vec2 a_pos;   // 相對 u_ref 的 mercator 偏移
attribute float a_edge; // 中心 1、邊界 0
attribute vec4 a_color; // RGB＋A（1 有值／沒有、0 未涵蓋〔加斜線〕、0.5 未上色灰底〔不加斜線〕）
uniform mat4 u_matrixRel; // matrix × translate(u_ref)（JS 雙精度乘好）
uniform mat4 u_matrix;
uniform vec2 u_ref;
uniform float u_globe;
uniform mat4 u_globeToMerc;
uniform float u_transition;
uniform vec3 u_camEcef;
varying float v_edge;
varying vec4 v_color;
const float PI = 3.141592653589793;
const float R = ${(8192 / Math.PI / 2).toFixed(6)};
void main() {
  v_edge = a_edge;
  v_color = a_color;
  if (u_globe > 0.5) {
    vec2 m = a_pos + u_ref;
    float lng = m.x * 2.0 * PI - PI;
    float lat = 2.0 * atan(exp(PI - m.y * 2.0 * PI)) - 0.5 * PI;
    float c = cos(lat);
    vec3 ecef = vec3(c * sin(lng) * R, -sin(lat) * R, c * cos(lng) * R);
    if (dot(ecef, u_camEcef - ecef) < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 g = u_globeToMerc * vec4(ecef, 1.0);
    vec3 p = mix(g.xyz / g.w, vec3(m, 0.0), u_transition);
    gl_Position = u_matrix * vec4(p, 1.0);
    return;
  }
  gl_Position = u_matrixRel * vec4(a_pos, 0.0, 1.0);
}`;

const FS = `
precision highp float;
uniform float u_opacity;      // 滑桿
uniform float u_baseOpacity;  // 未涵蓋淡灰底
uniform vec3 u_seamColor;     // 有值格的格縫（底圖色）
uniform float u_seamOpacity;
uniform vec3 u_lineColor;     // 未涵蓋格的灰線
uniform float u_lineOpacity;
uniform float u_apothemPx;    // 格心到格邊的像素距離
uniform float u_halfLine;     // 線寬一半（px）
uniform float u_seamOn;       // 0–1：格子太小時淡出
uniform vec3 u_hatchColor;    // 未涵蓋斜線（同 MISSING_HATCH：8 px、45°、35%）
uniform float u_hatchAlpha;
uniform float u_dpr;
varying float v_edge;
varying vec4 v_color;
void main() {
  bool filled = v_color.a > 0.75;
  bool hatched = v_color.a < 0.25;
  float fa = filled ? u_opacity : u_baseOpacity;
  vec3 fc = v_color.rgb;
  float d = v_edge * u_apothemPx;                       // 到格邊距離（px）
  float cover = clamp(u_halfLine + 0.5 - d, 0.0, 1.0) * u_seamOn;
  float la = (filled ? u_seamOpacity : u_lineOpacity) * cover;
  vec3 lc = filled ? u_seamColor : u_lineColor;
  // 線疊在填色上（premultiplied）
  float a = la + fa * (1.0 - la);
  vec3 c = lc * la + fc * fa * (1.0 - la);
  // 未涵蓋：疊螢幕座標斜線（同自動模式的缺值斜線圖樣；gl_FragCoord y 朝上，x−y 對應圖樣的 x+y）
  if (hatched && mod(floor(gl_FragCoord.x / u_dpr) - floor(gl_FragCoord.y / u_dpr), 8.0) < 0.5) {
    c = u_hatchColor * u_hatchAlpha + c * (1.0 - u_hatchAlpha);
    a = u_hatchAlpha + a * (1.0 - u_hatchAlpha);
  }
  gl_FragColor = vec4(c, a);
}`;

/** column-major M × translate(x, y, 0)，雙精度 */
function translateMat(m: ArrayLike<number>, x: number, y: number): number[] {
  const out = Array.from(m);
  for (let r = 0; r < 4; r++) out[12 + r] = m[r]! * x + m[4 + r]! * y + m[12 + r]!;
  return out;
}

function mulMat4(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!;
    out[c * 4 + r] = s;
  }
  return out;
}

/** 自動模式格線寬度（GRID_LINE_WIDTH interpolate）的 JS 版 */
const LINE_STOPS: [number, number][] = [[4, 0.2], [7, 0.3], [8, 0.4], [9, 0.25], [11, 0.3], [14, 0.8]];
export function gridLineWidth(zoom: number): number {
  if (zoom <= LINE_STOPS[0]![0]) return LINE_STOPS[0]![1];
  for (let i = 1; i < LINE_STOPS.length; i++) {
    const [z1, w1] = LINE_STOPS[i]!, [z0, w0] = LINE_STOPS[i - 1]!;
    if (zoom <= z1) return w0 + ((w1 - w0) * (zoom - z0)) / (z1 - z0);
  }
  return LINE_STOPS[LINE_STOPS.length - 1]![1];
}

export interface TerritoryCellsStyle {
  opacity: number; baseOpacity: number;
  seamColor: string; seamOpacity: number; lineColor: string; lineOpacity: number;
  /** 未涵蓋斜線色（0–1 RGB）與透明度 */
  hatchRgb: [number, number, number]; hatchAlpha: number;
}

export interface TerritoryCellsCustomLayer extends CustomLayerInterface {
  /** 幾何＋格心到格邊距離（mercator 單位） */
  setGeometry(geo: CellGeometry | null, ref: [number, number], apothemMerc: number): void;
  /** 每頂點 RGBA（expandCellColors 展開後）；null＝不畫 */
  setColors(rgba: Uint8Array | null): void;
  /** 最近一次各段花費毫秒（量測用） */
  timings: Record<string, number>;
}

const hex2rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.substr(k, 2), 16) / 255) as [number, number, number];

export function createTerritoryCellsLayer(getStyle: () => TerritoryCellsStyle): TerritoryCellsCustomLayer {
  let map: MapboxMap | null = null;
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  const loc: Record<string, WebGLUniformLocation | number | null> = {};
  let posBuf: WebGLBuffer | null = null, edgeBuf: WebGLBuffer | null = null, colorBuf: WebGLBuffer | null = null, idxBuf: WebGLBuffer | null = null;
  let nIdx = 0;
  let geoData: CellGeometry | null = null;
  let colorData: Uint8Array | null = null;
  let ref: [number, number] = [0, 0];
  let apothem = 0;
  let colorsUploaded = false;
  const timings: Record<string, number> = {};

  const uploadGeometry = () => {
    if (!gl || !geoData) { nIdx = 0; return; }
    const t0 = performance.now();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferData(gl.ARRAY_BUFFER, geoData.pos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf); gl.bufferData(gl.ARRAY_BUFFER, geoData.edge, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geoData.idx, gl.STATIC_DRAW);
    nIdx = geoData.idx.length;
    timings.uploadGeomMs = performance.now() - t0;
  };
  const uploadColors = () => {
    colorsUploaded = false;
    if (!gl || !colorData || !geoData) return;
    if (colorData.length !== (geoData.vertStart[geoData.vertStart.length - 1]! * 4)) return; // 顏色與幾何不同級（切換中）
    const t0 = performance.now();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuf); gl.bufferData(gl.ARRAY_BUFFER, colorData, gl.DYNAMIC_DRAW);
    timings.uploadColorMs = performance.now() - t0;
    colorsUploaded = true;
  };

  return {
    id: TERRITORY_CELLS_LAYER_ID,
    type: "custom" as const,
    renderingMode: "2d" as const,
    timings,

    onAdd(m: MapboxMap, context: WebGLRenderingContext) {
      map = m; gl = context;
      const mk = (type: number, src: string) => {
        const sh = context.createShader(type)!;
        context.shaderSource(sh, src); context.compileShader(sh);
        if (!context.getShaderParameter(sh, context.COMPILE_STATUS)) throw new Error(context.getShaderInfoLog(sh) ?? "shader compile failed");
        return sh;
      };
      const vs = mk(context.VERTEX_SHADER, VS), fs = mk(context.FRAGMENT_SHADER, FS);
      prog = context.createProgram()!;
      context.attachShader(prog, vs); context.attachShader(prog, fs);
      context.linkProgram(prog);
      context.deleteShader(vs); context.deleteShader(fs);
      if (!context.getProgramParameter(prog, context.LINK_STATUS)) throw new Error(context.getProgramInfoLog(prog) ?? "program link failed");
      for (const n of ["a_pos", "a_edge", "a_color"]) loc[n] = context.getAttribLocation(prog, n);
      for (const n of ["u_matrixRel", "u_matrix", "u_ref", "u_globe", "u_globeToMerc", "u_transition", "u_camEcef", "u_opacity", "u_baseOpacity",
        "u_seamColor", "u_seamOpacity", "u_lineColor", "u_lineOpacity", "u_apothemPx", "u_halfLine", "u_seamOn", "u_hatchColor", "u_hatchAlpha", "u_dpr"]) loc[n] = context.getUniformLocation(prog, n);
      posBuf = context.createBuffer(); edgeBuf = context.createBuffer(); colorBuf = context.createBuffer(); idxBuf = context.createBuffer();
      if (!(typeof WebGL2RenderingContext !== "undefined" && context instanceof WebGL2RenderingContext)) context.getExtension("OES_element_index_uint");
      uploadGeometry();
      uploadColors();
    },

    render(context: WebGLRenderingContext, matrix: number[], projection?: { name?: string }, globeToMerc?: number[], transition?: number) {
      if (!prog || !nIdx || !colorsUploaded || !map) return;
      const t0 = performance.now();
      const g = context;
      const s = getStyle();
      g.useProgram(prog);
      const u = (n: string) => loc[n] as WebGLUniformLocation;
      g.uniformMatrix4fv(u("u_matrixRel"), false, translateMat(matrix, ref[0], ref[1]));
      g.uniformMatrix4fv(u("u_matrix"), false, matrix);
      g.uniform2f(u("u_ref"), ref[0], ref[1]);
      const globe = projection?.name === "globe" && globeToMerc && (transition ?? 0) < 1;
      g.uniform1f(u("u_globe"), globe ? 1 : 0);
      if (globe) {
        g.uniformMatrix4fv(u("u_globeToMerc"), false, globeToMerc!);
        g.uniform1f(u("u_transition"), transition ?? 0);
        const inv = invertMat4(mulMat4(matrix, globeToMerc!));
        if (inv && Math.abs(inv[11]!) > 1e-12) g.uniform3f(u("u_camEcef"), inv[8]! / inv[11]!, inv[9]! / inv[11]!, inv[10]! / inv[11]!);
      } else {
        g.uniform1f(u("u_transition"), 1);
      }
      const zoom = map.getZoom();
      const apothemPx = apothem * 512 * 2 ** zoom * (window.devicePixelRatio || 1);
      const dpr = window.devicePixelRatio || 1;
      g.uniform1f(u("u_opacity"), Math.max(0, Math.min(1, s.opacity)));
      g.uniform1f(u("u_baseOpacity"), s.baseOpacity);
      g.uniform3fv(u("u_seamColor"), hex2rgb(s.seamColor));
      g.uniform1f(u("u_seamOpacity"), s.seamOpacity);
      g.uniform3fv(u("u_lineColor"), hex2rgb(s.lineColor));
      g.uniform1f(u("u_lineOpacity"), s.lineOpacity);
      g.uniform1f(u("u_apothemPx"), apothemPx);
      g.uniform1f(u("u_halfLine"), (gridLineWidth(zoom) * dpr) / 2);
      g.uniform1f(u("u_seamOn"), Math.max(0, Math.min(1, (apothemPx / dpr - 2) / 2)));
      g.uniform3fv(u("u_hatchColor"), s.hatchRgb);
      g.uniform1f(u("u_hatchAlpha"), s.hatchAlpha);
      g.uniform1f(u("u_dpr"), dpr);
      const aPos = loc.a_pos as number, aEdge = loc.a_edge as number, aColor = loc.a_color as number;
      g.bindBuffer(g.ARRAY_BUFFER, posBuf);
      g.enableVertexAttribArray(aPos); g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 8, 0);
      g.bindBuffer(g.ARRAY_BUFFER, edgeBuf);
      g.enableVertexAttribArray(aEdge); g.vertexAttribPointer(aEdge, 1, g.UNSIGNED_BYTE, true, 1, 0);
      g.bindBuffer(g.ARRAY_BUFFER, colorBuf);
      g.enableVertexAttribArray(aColor); g.vertexAttribPointer(aColor, 4, g.UNSIGNED_BYTE, true, 4, 0);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, idxBuf);
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST);
      g.drawElements(g.TRIANGLES, nIdx, g.UNSIGNED_INT, 0);
      g.disableVertexAttribArray(aPos); g.disableVertexAttribArray(aEdge); g.disableVertexAttribArray(aColor);
      timings.renderMs = performance.now() - t0;
    },

    onRemove(_m: MapboxMap, context: WebGLRenderingContext) {
      for (const b of [posBuf, edgeBuf, colorBuf, idxBuf]) if (b) context.deleteBuffer(b);
      if (prog) context.deleteProgram(prog);
      posBuf = edgeBuf = colorBuf = idxBuf = null; prog = null; gl = null; map = null; nIdx = 0; colorsUploaded = false;
    },

    setGeometry(geo, r, apothemMerc) {
      geoData = geo; ref = r; apothem = apothemMerc;
      uploadGeometry();
      uploadColors();
      map?.triggerRepaint();
    },
    setColors(rgba) {
      colorData = rgba;
      uploadColors();
      map?.triggerRepaint();
    },
  };
}
