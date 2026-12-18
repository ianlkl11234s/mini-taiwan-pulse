// 愛沙尼亞國家包：manifest.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { EeDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { EE_DATA_SPECS } from "./eeDataLayers";
import { LampWallDown, Gauge, Ship, BedDouble, Biohazard, Building2, Bus, Cable, CarFront, Church, Construction, Droplet, Droplets, Flame, Footprints, Fuel, HeartHandshake, Hospital, Landmark, Layers, type LucideIcon, Mail, Map, Mountain, Plane, Recycle, Route, School, Shield, Siren, Sprout, SquareParking, Tent, TrainTrack, TreePine, Trees, Trophy, Users, Waves, Wind } from "lucide-react";

/** 愛沙尼亞第 0、1、3–9 波 42 層（2026-12-01）：規格在 eeDataLayers.ts，本表只放側欄分類、名稱、上游說明。範圍：本土與島嶼，15 縣、78 地方政府。 */
const EE_DATA_ENTRY_META: Record<EeDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; description: string; topics: string[]; processing: string; note: string }> = {
  eeAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["愛沙尼亞", "行政區", "邊界", "縣", "地方政府", "村鎮", "EHAK"],
    description: "愛沙尼亞Maa- ja Ruumiamet EHAK 行政區界（2026-12）：縣 15、地方政府 78、村鎮 4,707；Toila 已於 2025-11-28 併入 Jõhvi", processing: "Maa- ja Ruumiamet — EHAK (haldus- ja asustusjaotus)；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles asustusyksus z9、omavalitsus z5、maakond z3、country z2 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeBuildings: { theme: "底圖", group: "建成環境", zh: "建物", alt: "Buildings", icon: Building2, topics: ["愛沙尼亞", "建物", "建築", "ETAK"],
    description: "愛沙尼亞ETAK 建物輪廓 845,000 棟（住宅公共、附屬生產、施工中；地基、廢墟不收）；放大到街區才顯示", processing: "Maa- ja Ruumiamet — ETAK (Eesti topograafia andmekogu): hooned；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles buildings z13 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeCadastre: { theme: "底圖", group: "建成環境", zh: "地籍", alt: "Cadastral Parcels", icon: Layers, topics: ["愛沙尼亞", "地籍", "土地", "土地用途", "所有權", "Maa- ja Ruumiamet"],
    description: "愛沙尼亞Maa- ja Ruumiamet 地籍 779,492 筆（現行地號），依主要用途分色；放大到街區才顯示", processing: "Maa- ja Ruumiamet — Kinnistusraamat / maakataster (kehtivad katastriüksused)；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles parcels z13 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eePopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["愛沙尼亞", "人口", "人口密度", "Statistikaamet"],
    description: "愛沙尼亞Statistikaamet 表 RV0291U（2026-01-01 人口），78 地方政府合計＝全國值；級距依愛沙尼亞分布，與其他國家不可直接比色", processing: "Statistikaamet, tabel RV0291U; boundaries © Maa- ja Ruumiamet EHAK；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles omavalitsus z3 起（analytics pipelines/base_map/ee/build_waves.py）", note: "授權未明示（照公開資料使用）" },
  eeMainRoads: { theme: "交通", group: "公路", zh: "國家公路", alt: "National Roads", icon: Route, topics: ["愛沙尼亞", "公路", "道路", "ETAK"],
    description: "愛沙尼亞ETAK 國家公路 82,924 段（主要幹道、基本公路、次要公路、匝道）；市區街道、私人道路、林道不含", processing: "Maa- ja Ruumiamet — ETAK e_501_tee；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles roads z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeRailways: { theme: "交通", group: "鐵路", zh: "鐵路與車站", alt: "Railways & Stations", icon: TrainTrack, topics: ["愛沙尼亞", "鐵路", "火車站", "電車"],
    description: "愛沙尼亞ETAK 鐵路 3,853 段（含塔林電車、纜車）＋Huvipunktid 火車站 240 點（上下行月台各一點，站名 120 個）", processing: "Maa- ja Ruumiamet — ETAK e_502_roobastee; Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles lines z4、stations z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeRailBaltica: { theme: "交通", group: "鐵路", zh: "Rail Baltica 規劃路廊", alt: "Rail Baltica Planned Corridor", icon: TrainTrack, topics: ["愛沙尼亞", "鐵路", "Rail Baltica", "規劃"],
    description: "愛沙尼亞Rail Baltica 縣級空間規劃路廊 30 面（Harju、Rapla、Pärnu）：只是規劃用地，不是已建路線", processing: "Maa- ja Ruumiamet — maakonnaplaneering Rail Baltic；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles corridor z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeBusStops: { theme: "交通", group: "公車", zh: "公車站", alt: "Bus Stops", icon: Bus, topics: ["愛沙尼亞", "公車", "公車站", "巴士總站"],
    description: "愛沙尼亞Huvipunktid 公車站 16,388、巴士總站 20；站牌要放大才顯示，拉遠時以熱區呈現", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles terminals z6、stops z9 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeBridges: { theme: "交通", group: "橋梁", zh: "橋梁", alt: "Bridges", icon: Construction, topics: ["愛沙尼亞", "橋梁"],
    description: "愛沙尼亞Huvipunktid 橋梁 2,620 座（以點表示）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles bridges z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeParking: { theme: "交通", group: "停車", zh: "停車場", alt: "Parking", icon: SquareParking, topics: ["愛沙尼亞", "停車場"],
    description: "愛沙尼亞Huvipunktid 停車場 1,533 處；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles parking z9 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eePortsAirports: { theme: "交通", group: "機場與港口", zh: "港口與機場", alt: "Ports & Airports", icon: Plane, topics: ["愛沙尼亞", "機場", "港口", "渡輪"],
    description: "愛沙尼亞Huvipunktid 機場 40（舊機場、停用預設不開）、渡輪碼頭 26、港口 266；小型港放大後才顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles airfields z5、ferry_terminals z5、ports z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeTrafficAccidents: { theme: "交通", group: "交通事故", zh: "交通事故", alt: "Traffic Accidents", icon: CarFront, topics: ["愛沙尼亞", "交通事故", "受傷", "Transpordiamet"],
    description: "愛沙尼亞Transpordiamet 受傷事故 22,794 件（2011 年起；原始 24,028 件中 1,222 件無座標未畫）；放大後畫點、拉遠時以熱區呈現", processing: "Transpordiamet — Liiklusõnnetuste andmed；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles accidents z9 起（analytics pipelines/base_map/ee/build_waves.py）", note: "授權未明示（照公開資料使用）" },
  eeSchools: { theme: "教育", group: "學校", zh: "學校與幼兒園", alt: "Schools & Kindergartens", icon: School, topics: ["愛沙尼亞", "學校", "幼兒園", "大學", "EHIS"],
    description: "愛沙尼亞Huvipunktid 教育機構 2,878 處；才藝學校預設不開；托育（lastehoid）與成人進修業者不收（多為私人住址）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles schools z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeHospitals: { theme: "醫療", group: "醫療院所", zh: "醫院與救護站", alt: "Hospitals & Ambulance Stations", icon: Hospital, topics: ["愛沙尼亞", "醫院", "救護"],
    description: "愛沙尼亞Huvipunktid 醫院 90 處（依 Terviseamet 醫院網分級）＋救護站 62 處；家醫診所不含", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles hospitals z5、ambulance z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeSocialCare: { theme: "社福長照", group: "長照與托育", zh: "社福服務據點", alt: "Social Care Services", icon: HeartHandshake, topics: ["愛沙尼亞", "社福", "長照", "照顧"],
    description: "愛沙尼亞Huvipunktid 社福服務據點 1,026 處（Sotsiaalkindlustusamet 營業登記；同一機構多項服務各一點）；寄養家庭不收、地址不輸出；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles services z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eePowerLines: { theme: "能源", group: "電網", zh: "電力線", alt: "Power Lines", icon: Cable, topics: ["愛沙尼亞", "電力線", "輸電", "配電"],
    description: "愛沙尼亞ETAK 架空電力線 15,992 段（330、110、35 kV 輸電與 6–20 kV 配電）；地下電纜不含；配電線與電壓未標者放大後才顯示", processing: "Maa- ja Ruumiamet — ETAK e_601_elektriliin_j；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles lines z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeFuelStations: { theme: "能源", group: "加油站", zh: "加油站與快充站", alt: "Fuel & Fast Charging Stations", icon: Fuel, topics: ["愛沙尼亞", "加油站", "充電站", "電動車"],
    description: "愛沙尼亞Huvipunktid 加油站 497、瓦斯加氣站 80、快充站 465（官方興趣點，非完整充電樁名冊）", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles fuel z7、gas z7、charging z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeWindTurbines: { theme: "能源", group: "再生能源", zh: "風機", alt: "Wind Turbines", icon: Wind, topics: ["愛沙尼亞", "風電", "風機"],
    description: "愛沙尼亞Huvipunktid 構造物「電力風機」246 座（地形圖測繪，不是發電許可名冊；容量未知）", processing: "Maa- ja Ruumiamet — Huvipunktid (rajatis: elektrituulik)；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles turbines z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeOffshoreWind: { theme: "能源", group: "再生能源", zh: "離岸風電申請區", alt: "Offshore Wind Applications", icon: Wind, topics: ["愛沙尼亞", "離岸風電", "風電", "TTJA"],
    description: "愛沙尼亞TTJA 離岸風電建築許可申請區 16 處（申請中，非已核准或已建）", processing: "Tarbijakaitse ja Tehnilise Järelevalve Amet (TTJA) — meretuuleparkide taotlused；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles areas z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeDams: { theme: "水資源", group: "水利設施", zh: "水壩與堰", alt: "Dams & Weirs", icon: Waves, topics: ["愛沙尼亞", "水壩", "堰", "EELIS"],
    description: "愛沙尼亞EELIS 水壩、堰 1,203 座（多為小型堰，落差中位數不到 1 m）", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): paisud；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles dams z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeWaterIntakes: { theme: "水資源", group: "自來水", zh: "取水口", alt: "Water Intakes", icon: Droplet, topics: ["愛沙尼亞", "取水", "地下水", "EELIS"],
    description: "愛沙尼亞EELIS 取水口 2,973 處（地下水 2,802、地表水 166、海水 5）；放大後顯示", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): veehaarded；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles intakes z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["愛沙尼亞", "污水處理", "EELIS"],
    description: "愛沙尼亞EELIS 污水處理廠 1,022 座（使用中 1,011）", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): reoveepuhastid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles plants z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeFloodZones: { theme: "災害", group: "淹水", zh: "洪水風險區", alt: "Flood Risk Areas", icon: Waves, topics: ["愛沙尼亞", "洪水", "淹水", "EU 洪水指令"],
    description: "愛沙尼亞Keskkonnaamet 依 EU 洪水指令劃定的重大洪水風險區 44 處（2024 版）", processing: "Keskkonnaamet — üleujutusohuga alade riskipiirkonnad 2024；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles risk_areas z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeShelters: { theme: "災害", group: "避難設施", zh: "公共避難處", alt: "Public Shelters", icon: Shield, topics: ["愛沙尼亞", "避難", "民防", "Päästeamet"],
    description: "愛沙尼亞Huvipunktid 公共避難處（avalik varjumiskoht）303 處（Päästeamet）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles shelters z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeSpringsKarst: { theme: "環境氣候", group: "土壤地下水", zh: "泉與喀斯特", alt: "Springs & Karst", icon: Mountain, topics: ["愛沙尼亞", "泉", "喀斯特", "地下水", "EELIS"],
    description: "愛沙尼亞EELIS 泉 1,953 處、喀斯特區與地形 952 處；喀斯特是地表塌陷與地下水易受污染的指標，不是崩塌潛勢圖", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): allikad, karst；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles karst z7、springs z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeGroundwaterProtection: { theme: "環境氣候", group: "土壤地下水", zh: "地下水保護程度", alt: "Groundwater Protection", icon: Layers, topics: ["愛沙尼亞", "地下水", "地質", "污染"],
    description: "愛沙尼亞Maa- ja Ruumiamet 地下水受保護程度圖（1:400,000）2,206 面：表層地質越薄、越容易被地表污染；放大後填色", processing: "Maa- ja Ruumiamet — Põhjavee kaitstus；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles protection z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeWasteFacilities: { theme: "環境氣候", group: "廢棄物", zh: "廢棄物設施", alt: "Waste Facilities", icon: Recycle, topics: ["愛沙尼亞", "廢棄物", "回收", "KOTKAS"],
    description: "愛沙尼亞Huvipunktid 資源回收站 173 處＋Keskkonnaamet KOTKAS 有效廢棄物處理許可場址 1,254 處", processing: "Keskkonnaamet — jäätmekäitluskohad (KOTKAS); Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles recycling_centres z7、facilities z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeContaminatedSites: { theme: "環境氣候", group: "土壤地下水", zh: "殘留污染場址", alt: "Contaminated Sites", icon: Biohazard, topics: ["愛沙尼亞", "土壤污染", "污染場址", "EELIS"],
    description: "愛沙尼亞EELIS 殘留污染（jääkreostus）場址 269 處，分類依來源原文；多數已部分或全部整治，看 popup 狀態", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): jääkreostusobjektid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles sites z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeRescueStations: { theme: "執法治安", group: "消防", zh: "消防救援隊", alt: "Rescue Stations", icon: Flame, topics: ["愛沙尼亞", "消防", "救援", "Päästeamet"],
    description: "愛沙尼亞Huvipunktid 消防救援隊 187 處（Päästeamet 國家隊 71、志願隊 116）", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles stations z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eePoliceBorder: { theme: "執法治安", group: "警政", zh: "警察與邊防", alt: "Police & Border Guard", icon: Siren, topics: ["愛沙尼亞", "警察", "邊防", "Politsei- ja Piirivalveamet"],
    description: "愛沙尼亞Huvipunktid 警察據點 100 處＋邊防站 53 處（Politsei- ja Piirivalveamet）", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles police z6、border_guard z6 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeSports: { theme: "運動休閒", group: "運動場館", zh: "運動場館", alt: "Sports Facilities", icon: Trophy, topics: ["愛沙尼亞", "運動", "體育館", "游泳池"],
    description: "愛沙尼亞Huvipunktid 運動場館 1,447 處（Eesti Spordiregister）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles stadiums z8、pools z8、halls z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeBathingSites: { theme: "觀光", group: "玩・自然", zh: "游泳地點", alt: "Bathing Sites", icon: Waves, topics: ["愛沙尼亞", "游泳", "海灘", "水質"],
    description: "愛沙尼亞Huvipunktid 游泳地點 375 處（備註含 Terviseamet 最近一次水質採樣日期與結果原文）", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles sites z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeHikingTrails: { theme: "觀光", group: "玩・自然", zh: "步道", alt: "Hiking Trails", icon: Footprints, topics: ["愛沙尼亞", "步道", "健行", "RMK"],
    description: "愛沙尼亞Huvipunktid 步道路線 243 條（RMK 健行與自然步道 197、自行車道 15、保護區步道 31）", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles rmk_trails z7、kea_trails z7、rmk_bike z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeRmkVisitor: { theme: "觀光", group: "營地與山屋", zh: "森林遊憩設施", alt: "Forest Recreation Sites", icon: Tent, topics: ["愛沙尼亞", "露營", "營地", "RMK"],
    description: "愛沙尼亞Huvipunktid：RMK（國家林業局）森林遊憩設施 724 處＋環境局保護區設施 20 處；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles rmk z8、kea z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeAccommodation: { theme: "觀光", group: "住宿", zh: "住宿", alt: "Accommodation", icon: BedDouble, topics: ["愛沙尼亞", "住宿", "旅館"],
    description: "愛沙尼亞Huvipunktid 住宿 1,424 處（營業登記）；地址不輸出（多為私人住宅）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles accommodation z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeCulture: { theme: "文化", group: "文化設施", zh: "文化設施", alt: "Cultural Facilities", icon: Landmark, topics: ["愛沙尼亞", "博物館", "劇院", "圖書館"],
    description: "愛沙尼亞Huvipunktid 博物館 292、劇院 49、音樂廳 6、電影院 43、圖書館 629、文化與青少年中心 675", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles museums z7、theatres z7、concert_halls z7、cinemas z7、libraries z8、culture_centres z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeMonuments: { theme: "文化", group: "文化資產", zh: "文化紀念物", alt: "Cultural Monuments", icon: Landmark, topics: ["愛沙尼亞", "文化資產", "古蹟", "考古", "Muinsuskaitseamet"],
    description: "愛沙尼亞Muinsuskaitseamet 文化紀念物登記 12,509 筆（考古 6,091、建築 4,981…）；面與點並存；放大後顯示", processing: "Muinsuskaitseamet — Kultuurimälestiste register；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles monuments z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeChurchesCemeteries: { theme: "宗教", group: "點位", zh: "教堂與墓園", alt: "Churches & Cemeteries", icon: Church, topics: ["愛沙尼亞", "教堂", "墓園"],
    description: "愛沙尼亞Huvipunktid 教堂 559 處、墓園 506 處；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles churches z8、cemeteries z8 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eePostAtm: { theme: "基礎建設", group: "郵政與便民", zh: "郵局與提款機", alt: "Post Offices & ATMs", icon: Mail, topics: ["愛沙尼亞", "郵局", "包裹櫃", "提款機"],
    description: "愛沙尼亞Huvipunktid 郵局與包裹櫃 1,319 處、提款機 738 台（Swedbank、SEB、LHV、Luminor）；放大後顯示", processing: "Maa- ja Ruumiamet — Huvipunktid；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles post z9、atm z9 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeProtectedAreas: { theme: "自然保育", group: "保護區", zh: "自然保護區", alt: "Protected Areas", icon: Trees, topics: ["愛沙尼亞", "保護區", "國家公園", "EELIS"],
    description: "愛沙尼亞EELIS 保護區 839 處（國家公園 6、自然保護區 243、景觀保護區 150、受保護公園 318 等）；Natura 2000、物種棲地（限閱）不含", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): kaitsealad；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles protected z5 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeKeyHabitats: { theme: "自然保育", group: "關鍵棲地", zh: "森林關鍵棲地", alt: "Woodland Key Habitats", icon: TreePine, topics: ["愛沙尼亞", "森林", "關鍵棲地", "EELIS"],
    description: "愛沙尼亞EELIS 森林關鍵棲地（vääriselupaik）17,480 處：多為小面積，放大後顯示；只是調查登記，不是法定保護區", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): vääriselupaigad；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles habitats z9 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  eeMires: { theme: "自然保育", group: "濕地", zh: "沼澤", alt: "Mires", icon: Sprout, topics: ["愛沙尼亞", "沼澤", "濕地", "EELIS"],
    description: "愛沙尼亞EELIS 沼澤調查 11,514 處（2009–2012 年為主）：依整體評價 A–D 分色；調查員姓名不輸出", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): sood；gsavalik／來源 WFS 擷取，地方政府歸屬以 EHAK 含領海面空間判定；PMTiles mires z7 起（analytics pipelines/base_map/ee/build_waves.py）", note: "相當於 CC BY 4.0（Maa- ja Ruumiamet 開放資料授權）" },
  // 補洞（2026-12-15）
  eeFireWaterPoints: { theme: "執法治安", group: "消防", zh: "消防取水點", alt: "Fire-water Points", icon: Droplet, topics: ["愛沙尼亞", "消防栓", "取水點", "救援署", "消防"],
    description: "愛沙尼亞Päästeamet 消防栓 17,483 個（塔林 13,578）與取水點 2,266 個；取水點來源只給代碼 LVK／VVK、不猜意義；檔案沒標日期、可能落後；授權未明示", processing: "Päästeamet — SMIT 開放資料 hydrant.csv／veevotukohad.csv；座標逐筆與 L-EST97 欄位核對；地方政府歸屬以 EHAK 含領海面空間判定（analytics pipelines/base_map/ee/build_fill.py）", note: "授權未明示" },
  eeMonitoringStations: { theme: "水資源", group: "水文測站", zh: "水文與氣象測站", alt: "Hydrology & Weather Stations", icon: Gauge, topics: ["愛沙尼亞", "測站", "水位", "氣象", "Ilmateenistus"],
    description: "愛沙尼亞環境署觀測檔的測站目錄 153 站：水文站（有水位或水溫）72、只有氣象項目 32、擷取時無值 49；只有位置與觀測項目、沒有即時值；授權未明示", processing: "Keskkonnaagentuur — Ilmateenistus observations.php（2026-12-15 擷取）；analytics pipelines/base_map/ee/build_fill.py", note: "授權未明示" },
  eeNatura2000: { theme: "自然保育", group: "保護區", zh: "Natura 2000", alt: "Natura 2000", icon: Trees, topics: ["愛沙尼亞", "Natura 2000", "鳥類保護區", "棲地保護區", "EELIS"],
    description: "愛沙尼亞EELIS Natura 2000：鳥類保護區 66、棲地保護區 539（共 605 面，40 處兩者皆是）；物種棲地（限閱）不收", processing: "Keskkonnaagentuur — Keskkonnaregister (EELIS): kr_linnuala／kr_loodusala（gsavalik WFS）；面積依幾何計算；analytics pipelines/base_map/ee/build_fill.py", note: "CC BY 4.0" },
  eeNavMarks: { theme: "交通", group: "機場與港口", zh: "航標與燈塔", alt: "Navigation Marks & Lighthouses", icon: LampWallDown, topics: ["愛沙尼亞", "航標", "燈塔", "浮標", "Transpordiamet"],
    description: "愛沙尼亞Transpordiamet 官方航標登記 1,680 筆：燈塔 55、燈標 243、日標 28、浮標與浮筒 1,354；不可用於航行；授權未明示", processing: "Transpordiamet — Navigatsioonimärkide andmekogu（NMA XML）；座標單位 1/1,000,000 角分換算並抽查；持有者與維護者聯絡資料不輸出；analytics pipelines/base_map/ee/build_fill.py", note: "授權未明示" },
  eeFerriesTimetable: { theme: "交通", group: "機場與港口", zh: "渡輪航線（時刻表）", alt: "Ferry Routes (Timetable)", icon: Ship, topics: ["愛沙尼亞", "渡輪", "航線", "時刻表", "GTFS"],
    description: "愛沙尼亞全國公共運輸時刻表（GTFS）內的渡輪 5 條航線（原始 10 條往返合併）；線形取自來源航線形狀；授權未明示", processing: "Transpordiamet／peatus.ee GTFS（Remix 鏡像 2026-12-13 檔）；analytics pipelines/base_map/ee/build_fill.py", note: "授權未明示" },
  eeFerriesOsm: { theme: "交通", group: "機場與港口", zh: "渡輪航線（OpenStreetMap）", alt: "Ferry Routes (OSM)", icon: Ship, topics: ["愛沙尼亞", "渡輪", "航線", "OSM", "跨國航線"],
    description: "愛沙尼亞OpenStreetMap 渡輪航線 24 條（國內小島 16、通往芬蘭瑞典等 8 條整條保留）；與時刻表層走同一水道者不收；示意線形、不可用於航行", processing: "© OpenStreetMap contributors（Overpass 鏡像 2026-12-14），ODbL 1.0；analytics pipelines/base_map/ee/build_fill.py", note: "ODbL 1.0" },
};

const EE_DATA_MANIFEST_ENTRIES = Object.fromEntries(EE_DATA_SPECS.map((spec) => {
  const m = EE_DATA_ENTRY_META[spec.key];
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "EE", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（愛沙尼亞規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<EeDataKey, LayerManifestEntry>;


export const EE_PACK_MANIFEST = {
  // 🇪🇪 愛沙尼亞 Estonia（2026-12-01 第 0、1、3–9 波 42 層；全部由 EE_DATA_MANIFEST_ENTRIES 派生）
  ...EE_DATA_MANIFEST_ENTRIES,
  // <codemod:append EE_PACK_MANIFEST>
} satisfies Record<EeDataKey, LayerManifestEntry>;
