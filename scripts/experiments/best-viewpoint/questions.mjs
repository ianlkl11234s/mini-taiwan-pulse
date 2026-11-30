// A2 題組：每題回傳 { whId, label, style, items（全部結果代表點，給框法用）, focus（題目定義的重點，與框法無關）, labelTopN, focusDef }
const rows = r => r.rows ?? [];
async function sqlAll(call, sql, maxRows = 1000) {
  const r = await call("pulse_sql", { sql, maxRows: Math.min(maxRows, 1000) });
  const total = r.rowCount ?? r.summary?.rowCount ?? (r.rows ?? []).length;
  const out = [...(r.rows ?? [])];
  // 超過 1000 列：用 wh_get_result 翻頁補齊（每頁 50）
  for (let off = out.length; off < Math.min(total, 6000); off += 50) {
    const pg = await call("pulse_wh_get_result", { resultId: r.id, offset: off, limit: 50 });
    if (!(pg.rows ?? []).length) break; out.push(...pg.rows);
  }
  return { ...r, rows: out };
}

/** 有排名數值的點：重點＝前 N 名 */
function rankedPoints(r, valueKey, nameKey, topN) {
  const items = rows(r).filter(x => Number.isFinite(x.x) && Number.isFinite(x.y)).map(x => ({ lng: x.x, lat: x.y, w: Number(x[valueKey]), name: x[nameKey] }));
  const focus = [...items].sort((a, b) => b.w - a.w).slice(0, topN).map(({ lng, lat, name, w }) => ({ lng, lat, name, w }));
  return { items, focus };
}
/** 沒有排名的點：重點＝全部（抽樣 400） */
function plainPoints(r) {
  const items = rows(r).filter(x => Number.isFinite(x.x) && Number.isFinite(x.y)).map(x => ({ lng: x.x, lat: x.y }));
  const step = Math.max(1, Math.floor(items.length / 400));
  return { items, focus: items.filter((_, i) => i % step === 0) };
}
/** 行政區排名：用界線表取代表點（PointOnSurface）與 bbox，重點＝前 N 名 */
async function rankedAreas(call, rr, level, topN) {
  const table = level === "county" ? "boundaries_county" : "boundaries_town";
  // bbox 只取最大那塊（高雄市含東沙、太平島，整個 bbox 會拉到北緯 10 度）
  const geo = await sqlAll(call, `SELECT area_code, name AS nm, ST_X(ST_PointOnSurface(g)) x, ST_Y(ST_PointOnSurface(g)) y, ST_XMin(g) w, ST_YMin(g) s, ST_XMax(g) e, ST_YMax(g) n
    FROM (SELECT area_code, name, UNNEST(ST_Dump(geom)).geom AS g FROM ${table}) QUALIFY row_number() OVER (PARTITION BY area_code ORDER BY ST_Area(g) DESC) = 1`, 1000);
  const g = new Map(rows(geo).map(x => [String(x.area_code), x]));
  const code = x => String(x.native_code ?? x.area_code).replace(/^TW-/, "");
  const items = rows(rr).filter(x => g.has(code(x)) && Number.isFinite(Number(x.value))).map(x => { const b = g.get(code(x)); return { lng: b.x, lat: b.y, bbox: [b.w, b.s, b.e, b.n], w: Number(x.value), name: b.nm }; });
  const focus = [...items].sort((a, b) => b.w - a.w).slice(0, topN).map(({ lng, lat, bbox, name, w }) => ({ lng, lat, bbox, name, w }));
  return { items, focus };
}

const STATION_PRICE = (systems, radius) => `
  SELECT ANY_VALUE(s.name) AS name, ANY_VALUE(s.system_id) AS sys, ST_X(ANY_VALUE(s.geom)) AS x, ST_Y(ANY_VALUE(s.geom)) AS y, ANY_VALUE(s.geom) AS geom,
         ROUND(MEDIAN(r.price_per_sqm) * 3.3058 / 10000, 1) AS price_wan, COUNT(*) AS deals
  FROM ds_transportation_rail_stations s JOIN ds_real_estate_merged_points r ON ST_DWithin(s.geom_3826, r.geom_3826, ${radius})
  WHERE s.system_id IN (${systems.map(x => `'${x}'`).join(",")}) AND r.type = 'sale' AND r.price_per_sqm > 0
  GROUP BY s._row_id HAVING COUNT(*) >= 10`;

export const QUESTIONS = [
  { id: "Q01", title: "北捷各站 500 m 內房價（每坪中位數），標前 15 名", kind: "排名點・都會", topN: 15,
    prep: async call => { const r = await sqlAll(call, STATION_PRICE(["trtc"], 500)); const p = rankedPoints(r, "price_wan", "name", 15);
      return { whId: r.id, label: "北捷站周邊每坪房價", style: { kind: "proportional", sizeField: "price_wan", labelField: "name", labelTopN: 15, sizeTitle: "每坪中位數", sizeUnit: "萬元" }, labelTopN: 15, focusDef: "每坪中位數前 15 站", ...p }; } },
  { id: "Q02", title: "全台各縣市人口密度分級圖（含金馬澎）", kind: "分級圖・縣市", topN: 5,
    prep: async call => { const r = await call("pulse_region_rank", { indicator: "population_density", areaLevel: "county" }); const p = await rankedAreas(call, r, "county", 5);
      return { whId: r.id, label: "縣市人口密度", focusDef: "人口密度前 5 縣市", ...p }; } },
  { id: "Q03", title: "忠孝東路（台北車站～市政府）各站 200 m 內便利商店", kind: "沿線・小範圍", topN: 15,
    prep: async call => { const r = await sqlAll(call, `SELECT p.name, p.brand, ST_X(p.geom) x, ST_Y(p.geom) y, p.geom FROM ds_poi_taipei_poi_integrated p
        WHERE p.category = 'convenience_store' AND EXISTS (SELECT 1 FROM ds_transportation_rail_stations s WHERE s.system_id = 'trtc'
          AND regexp_matches(s.name, '^(台北車站|臺北車站|善導寺|忠孝新生|忠孝復興|忠孝敦化|國父紀念館|市政府)$') AND ST_DWithin(s.geom_3826, p.geom_3826, 200))`);
      return { whId: r.id, label: "忠孝東路沿線便利商店", focusDef: "全部（無排名）", ...plainPoints(r) }; } },
  { id: "Q04", title: "2025 年全台死亡車禍地點（原始座標，含異常點）", kind: "全台點・含離群", topN: 15,
    prep: async call => { const r = await sqlAll(call, `SELECT death_count, ST_X(geom) x, ST_Y(geom) y, geom FROM ds_environment_traffic_accident WHERE death_count > 0`);
      return { whId: r.id, label: "死亡車禍地點", style: { kind: "heatmap" }, focusDef: "全部（無排名）", ...plainPoints(r) }; } },
  { id: "Q05", title: "各縣市每萬人學校數（離島可能居前）", kind: "分級圖・離島", topN: 5,
    prep: async call => { const s = await sqlAll(call, `SELECT school_name, geom FROM ds_education_schools`);
      const r = await call("pulse_region_rank", { resultId: s.id, areaLevel: "county", perPopulation: { multiplier: 10000 } }); const p = await rankedAreas(call, r, "county", 5);
      return { whId: r.id, label: "每萬人學校數", focusDef: "每萬人學校數前 5 縣市", ...p }; } },
  { id: "Q06", title: "新北市便利商店分布", kind: "單一縣市密集點", topN: 15,
    prep: async call => { const r = await sqlAll(call, `SELECT name, ST_X(geom) x, ST_Y(geom) y, geom FROM ds_poi_taipei_poi_integrated WHERE category = 'convenience_store' AND city = '新北市'`);
      return { whId: r.id, label: "新北市便利商店", focusDef: "全部（無排名）", ...plainPoints(r) }; } },
  { id: "Q07", title: "東部（宜花東）台鐵車站 1 km 內買賣筆數，標前 10 名", kind: "長條分布", topN: 10,
    prep: async call => { const r = await sqlAll(call, `SELECT ANY_VALUE(s.name) AS "name", ST_X(ANY_VALUE(s.geom)) AS x, ST_Y(ANY_VALUE(s.geom)) AS y, ANY_VALUE(s.geom) AS geom, COUNT(r._row_id) AS deals
        FROM ds_transportation_rail_stations s LEFT JOIN ds_real_estate_merged_points r ON r.type = 'sale' AND ST_DWithin(s.geom_3826, r.geom_3826, 1000)
        WHERE s.system_id = 'tra' AND regexp_matches(s.county_name, '(宜蘭|花蓮|臺東|台東)') GROUP BY s._row_id`);
      const p = rankedPoints(r, "deals", "name", 10);
      return { whId: r.id, label: "東部車站周邊買賣筆數", style: { kind: "proportional", sizeField: "deals", labelField: "name", labelTopN: 10, sizeTitle: "1 km 內買賣", sizeUnit: "筆" }, labelTopN: 10, focusDef: "買賣筆數前 10 站", ...p }; } },
  { id: "Q08", title: "北捷＋高捷各站 500 m 內房價，標前 15 名（兩群相距 300 km）", kind: "兩群遠距", topN: 15,
    prep: async call => { const r = await sqlAll(call, STATION_PRICE(["trtc", "krtc"], 500)); const p = rankedPoints(r, "price_wan", "name", 15);
      return { whId: r.id, label: "北捷＋高捷站周邊每坪房價", style: { kind: "proportional", sizeField: "price_wan", labelField: "name", labelTopN: 15, sizeTitle: "每坪中位數", sizeUnit: "萬元" }, labelTopN: 15, focusDef: "每坪中位數前 15 站", ...p }; } },
  { id: "Q09", title: "全台鄉鎮人口密度，前 10 名", kind: "分級圖・鄉鎮", topN: 10,
    prep: async call => { const r = await call("pulse_region_rank", { indicator: "population_density", areaLevel: "township" }); const p = await rankedAreas(call, r, "township", 10);
      return { whId: r.id, label: "鄉鎮人口密度", focusDef: "人口密度前 10 鄉鎮", ...p }; } },
  { id: "Q10", title: "台北車站 300 m 內便利商店（極小範圍）", kind: "極小範圍（對照）", topN: 15,
    prep: async call => { const r = await sqlAll(call, `SELECT p.name, ST_X(p.geom) x, ST_Y(p.geom) y, p.geom FROM ds_poi_taipei_poi_integrated p
        WHERE p.category = 'convenience_store' AND EXISTS (SELECT 1 FROM ds_transportation_rail_stations s WHERE s.system_id = 'trtc' AND regexp_matches(s.name, '^(台北車站|臺北車站)$') AND ST_DWithin(s.geom_3826, p.geom_3826, 300))`);
      return { whId: r.id, label: "台北車站周邊便利商店", focusDef: "全部（無排名）", ...plainPoints(r) }; } },
];
