// 逐層瀏覽器抽驗的判定：只看畫面證據，不因「圖層建立了」就算通過。
// s 是 browser-check.mjs 在頁面裡量到的狀態：n＝可查詢到的圖形數、raster＝已載入且在可見縮放範圍的影像圖層、
// manual＝熱度圖／自訂圖層（程式查不到畫了什麼，只能人看截圖）、failed＝畫面上的「載入失敗」字樣、bad＝錯誤字樣。
export function judgeLayer(s) {
  if (!s) return { result: "未測", why: "地圖沒有就緒" };
  if (s.bad.length) return { result: "不通過", why: `畫面出現 ${s.bad.join("、")}` };
  // 有載入失敗就不能通過，即使別的部分畫得出來
  if (s.failed.length) return { result: "未測", why: s.failed.join("、") };
  if (!s.ids.length) return { result: "未測", why: "地圖上沒有新增可查的圖層（可能是 Three.js 圖層，或沒開成功），看截圖" };
  if (s.n > 0) return { result: "通過", why: `畫面上 ${s.n} 個圖形，縮放 ${s.zoom}` };
  if (s.raster) return { result: "通過", why: `影像來源已載入且在可見縮放範圍內（無法逐像素確認），縮放 ${s.zoom}` };
  if (s.manual) return { result: "未測", why: `熱度圖或自訂圖層，程式無法確認畫面有內容，需人看截圖（縮放 ${s.zoom}）` };
  return { result: "未測", why: `圖層已建立但預設視角與放大／全國視角都沒有圖形（縮放 ${s.zoom}）` };
}
