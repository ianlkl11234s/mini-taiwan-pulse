import type { CategoryFilterDef } from "../categoryFilters";

export const CATEGORY_FILTERS_B: Record<string, CategoryFilterDef | readonly CategoryFilterDef[]> = {
  // G53 批 2／3（2026-11-10）：污染管制區介質、列管類型（列管狀態另由 layerParamsSpec 手寫，預設只開列管中）
  pollutionControlZones: [
    { id: "Medium", property: "medium", label: "介質", options: [{ value: "soil", zh: "土壤" }, { value: "groundwater", zh: "地下水" }] },
    {
      id: "Group", property: "status_group", label: "列管類型",
      options: [{ value: "remediation", zh: "整治場址" }, { value: "control", zh: "控制場址" }, { value: "gw_restriction", zh: "地下水受污染使用限制地區" }],
    },
  ],
  // G53 批 2／3（2026-11-10）：監理所站種類（只作用在所站點；轄區面 skipCategoryFilter）
  vehicleInspectionOffices: {
    property: "office_kind",
    label: "所站種類",
    options: [
      { value: "office", zh: "監理所" },
      { value: "station", zh: "監理站" },
      { value: "substation", zh: "監理分站" },
    ],
  },
  // 台灣圖層延伸 B2（2026-11-20）：值與 atlasLayerTypes 的 ALISHAN／MOUNTAIN／ECO 選項同序
  forestAlishanRail: {
    property: "category",
    label: "點位類別",
    options: [
      { value: "車站", zh: "車站" },
      { value: ["監工區", "車庫園區", "水山"], zh: "其他點位" },
    ],
  },
  mountainMobileImprovement: {
    property: "site_group",
    label: "站點類別",
    options: [
      { value: "山徑步道及林道", zh: "山徑步道及林道" },
      { value: "道路及鐵路", zh: "道路及鐵路" },
      { value: "國家森林園區", zh: "國家森林園區" },
      { value: "山莊及山屋", zh: "山莊及山屋" },
      { value: ["山及三角點", "山峰"], zh: "山及三角點" },
      { value: "國家森林遊樂園", zh: "國家森林遊樂園" },
    ],
  },
  ecoLabelHotels: {
    property: "level",
    label: "等級",
    options: [
      { value: "gold", zh: "金級" },
      { value: "silver", zh: "銀級" },
      { value: "bronze", zh: "銅級" },
    ],
  },
  // 台灣圖層延伸 B3（2026-11-20）：值與 atlasLayerTypes 的 NAMR／AIRPORT／NP 選項同序
  namrBuoys: {
    property: "buoy_kind",
    label: "浮標種類",
    options: [
      { value: "data_buoy", zh: "資料浮標" },
      { value: "gamma_mooring", zh: "加馬輻射錨碇" },
    ],
  },
  airportHeightSurfaces: [
    {
      id: "Surface", property: "surface_name", label: "面別",
      options: [
        { value: "進場面", zh: "進場面" }, { value: "轉接面", zh: "轉接面" }, { value: "水平面", zh: "水平面" }, { value: "圓錐面", zh: "圓錐面" },
        { value: "起落地帶", zh: "起落地帶" }, { value: "傾斜面", zh: "傾斜面" }, { value: "水平銜接面", zh: "水平銜接面" },
        { value: ["機場搜索雷達", "助航燈光"], zh: "設施面（雷達、助航燈光）" },
      ],
    },
    {
      id: "Airport", property: "airport", label: "機場",
      options: [
        { value: "臺灣桃園國際機場", zh: "臺灣桃園國際機場" }, { value: "臺北松山機場", zh: "臺北松山機場" }, { value: "臺東機場", zh: "臺東機場" },
        { value: "恆春機場", zh: "恆春機場" }, { value: "金門機場", zh: "金門機場" }, { value: "綠島機場", zh: "綠島機場" }, { value: "蘭嶼機場", zh: "蘭嶼機場" },
      ],
    },
  ],
  // 菸害空間、空杯回收、便民據點（2026-12-01）：值與 atlasLayerTypes 的對應 OPTIONS 同序
  smokeFreePlaces: [
    {
      property: "venue_category",
      label: "場所類別",
      options: [
        { value: "park", zh: "公園綠地與步道" }, { value: "retail", zh: "超商與咖啡廳" }, { value: "transit", zh: "交通場站" },
        { value: "school", zh: "學校周邊" }, { value: "venue", zh: "文化運動場館" }, { value: "religious", zh: "宗教場所" },
        { value: "medical_social", zh: "醫療與社福" }, { value: "other", zh: "其他" },
      ],
    },
    {
      id: "County", property: "source_county", label: "來源縣市",
      options: [{ value: "臺北市", zh: "臺北市" }, { value: "新北市", zh: "新北市" }, { value: "基隆市", zh: "基隆市" }, { value: "桃園市", zh: "桃園市" }, { value: "新竹市", zh: "新竹市" }, { value: "新竹縣", zh: "新竹縣" }, { value: "苗栗縣", zh: "苗栗縣" }, { value: "臺中市", zh: "臺中市" }, { value: "彰化縣", zh: "彰化縣" }, { value: "南投縣", zh: "南投縣" }, { value: "雲林縣", zh: "雲林縣" }, { value: "嘉義市", zh: "嘉義市" }, { value: "嘉義縣", zh: "嘉義縣" }, { value: "臺南市", zh: "臺南市" }, { value: "高雄市", zh: "高雄市" }, { value: "屏東縣", zh: "屏東縣" }, { value: "宜蘭縣", zh: "宜蘭縣" }, { value: "花蓮縣", zh: "花蓮縣" }, { value: "臺東縣", zh: "臺東縣" }, { value: "澎湖縣", zh: "澎湖縣" }, { value: "金門縣", zh: "金門縣" }, { value: "連江縣", zh: "連江縣" }],
    },
  ],
  designatedSmokingAreas: {
    property: "kind",
    label: "型式",
    options: [
      { value: "outdoor_open", zh: "戶外開放式" }, { value: "outdoor_negative_pressure", zh: "戶外負壓式" }, { value: "indoor_room", zh: "室內吸菸室" },
    ],
  },
  employmentServiceSites: {
    property: "site_kind",
    label: "據點類型",
    options: [
      { value: "分署", zh: "分署" }, { value: "就業中心", zh: "就業中心" }, { value: "就業服務站", zh: "就業服務站" },
      { value: "就業服務台", zh: "就業服務台" }, { value: "其他據點", zh: "其他據點" },
    ],
  },
  taxOffices: [
    {
      property: "authority_group",
      label: "機關體系",
      options: [{ value: "國稅局", zh: "國稅局" }, { value: "地方稅務機關", zh: "地方稅務機關" }],
    },
    {
      id: "Level", property: "office_level", label: "機關層級",
      options: [
        { value: "總局", zh: "總局" }, { value: "分局／分處", zh: "分局／分處" }, { value: "稽徵所", zh: "稽徵所" },
        { value: "服務處", zh: "服務處" }, { value: "其他", zh: "其他" },
      ],
    },
  ],
  // 通訊缺口補資料（2026-12-01）：值與 atlasLayerTypes 的 ITAIWAN_VENUE_OPTIONS 同序
  itaiwanHotspots: {
    property: "venue_type",
    label: "場所別",
    options: [
      { value: "洽公場所", zh: "洽公場所" }, { value: "文教館所", zh: "文教館所" }, { value: "大眾運輸節點", zh: "大眾運輸節點" },
      { value: "旅遊景點", zh: "旅遊景點" }, { value: "公立醫院", zh: "公立醫院" }, { value: "其他", zh: "其他" },
    ],
  },
  npSpeciesSites: {
    property: "park",
    label: "園區",
    options: [
      { value: "陽明山國家公園", zh: "陽明山國家公園" }, { value: "臺中都會公園", zh: "臺中都會公園" }, { value: "臺江國家公園", zh: "臺江國家公園" },
      { value: "壽山國家自然公園", zh: "壽山國家自然公園" }, { value: "澎湖南方四島國家公園", zh: "澎湖南方四島國家公園" }, { value: "玉山國家公園", zh: "玉山國家公園" },
      { value: "墾丁國家公園", zh: "墾丁國家公園" }, { value: "金門國家公園", zh: "金門國家公園" }, { value: "東沙環礁國家公園", zh: "東沙環礁國家公園" },
      { value: "雪霸國家公園", zh: "雪霸國家公園" }, { value: "太魯閣國家公園", zh: "太魯閣國家公園" }, { value: "高雄都會公園", zh: "高雄都會公園" },
    ],
  },
  // 台灣圖層延伸 B7（2026-11-21）：值與 atlasLayerTypes 的 HAKKA／SAND／WELFARE／EV／STREETLIGHT 選項同序
  // 台灣圖層補洞第一批（2026-12-23）
  airQualityZones: {
    property: "zone",
    label: "空品區",
    options: [
      { value: "北部空品區", zh: "北部" },
      { value: "竹苗空品區", zh: "竹苗" },
      { value: "中部空品區", zh: "中部" },
      { value: "雲嘉南空品區", zh: "雲嘉南" },
      { value: "高屏空品區", zh: "高屏" },
      { value: "宜蘭空品區", zh: "宜蘭" },
      { value: "花東空品區", zh: "花東" },
    ],
  },
  nationalParkHazardSpots: {
    property: "kind",
    label: "危險類型",
    options: [
      { value: "山徑崩塌", zh: "山徑崩塌" },
      { value: "水域", zh: "水域" },
      { value: "噴氣區", zh: "噴氣區" },
      { value: "步道與設施", zh: "步道與設施" },
    ],
  },
  publicArtworks: {
    property: "venue",
    label: "設置場域",
    options: [
      { value: "學校", zh: "學校" },
      { value: "政府機構", zh: "政府機構" },
      { value: "園區", zh: "園區" },
      { value: "交通建設", zh: "交通建設" },
      { value: "廣場", zh: "廣場" },
      { value: "醫療院所", zh: "醫療院所" },
      { value: "社區", zh: "社區" },
      { value: "街道設施", zh: "街道設施" },
      { value: "其他", zh: "其他" },
    ],
  },
  coolingSpots: {
    property: "kind",
    label: "涼適點類型",
    options: [
      { value: "公有涼適點", zh: "公有涼適點" },
      { value: "合作涼適點", zh: "合作涼適點（多為超商）" },
      { value: "遮蔭空間", zh: "遮蔭空間" },
    ],
  },
  // 台灣圖層補洞第二批（2026-12-23）
  nationalParkZoning: {
    property: "zone",
    label: "使用分區",
    options: [
      { value: "生態保護區", zh: "生態保護區" },
      { value: "特別景觀區", zh: "特別景觀區" },
      { value: "史蹟保存區", zh: "史蹟保存區" },
      { value: "遊憩區", zh: "遊憩區" },
      { value: "一般管制區", zh: "一般管制區" },
      { value: "其他", zh: "其他（核三廠用地）" },
    ],
  },
  feederHostingCapacity: {
    property: "capacity_class",
    label: "可併網容量",
    options: [
      { value: "0", zh: "0（沒有餘裕）" },
      { value: "1–1,999", zh: "1–1,999 kW" },
      { value: "2,000–4,999", zh: "2,000–4,999 kW" },
      { value: "5,000 以上", zh: "5,000 kW 以上" },
      { value: "未列", zh: "來源未列容量" },
    ],
  },
  trafficSignalsMultiCity: {
    property: "city",
    label: "縣市",
    options: [
      { value: "臺南市", zh: "臺南市（號誌桿）" },
      { value: "臺北市", zh: "臺北市（路口）" },
      { value: "澎湖縣", zh: "澎湖縣（路口）" },
    ],
  },
  coastOilSensitivity: {
    property: "esi_group",
    label: "敏感等級",
    options: [
      { value: "1–2", zh: "1–2 級（最不敏感）" },
      { value: "3–4", zh: "3–4 級" },
      { value: "5–6", zh: "5–6 級" },
      { value: "7–8", zh: "7–8 級" },
      { value: "9–10", zh: "9–10 級（最敏感）" },
    ],
  },
  irrigationWaterQuality: {
    property: "ec_class",
    label: "電導度 μS/cm",
    options: [
      { value: "未滿 250", zh: "未滿 250" },
      { value: "250–499", zh: "250–499" },
      { value: "500–750", zh: "500–750" },
      { value: "超過 750", zh: "超過 750（高於灌溉水質基準）" },
      { value: "沒有讀值", zh: "沒有讀值" },
    ],
  },
  droughtWells: {
    property: "depth_class",
    label: "井深",
    options: [
      { value: "未滿 50", zh: "未滿 50 公尺" },
      { value: "50–99", zh: "50–99 公尺" },
      { value: "100–149", zh: "100–149 公尺" },
      { value: "150 以上", zh: "150 公尺以上" },
    ],
  },
  eastScreenlineTraffic: {
    property: "volume_class",
    label: "平日車流量",
    options: [
      { value: "未滿 3,000", zh: "未滿 3,000 輛" },
      { value: "3,000–9,999", zh: "3,000–9,999 輛" },
      { value: "10,000–19,999", zh: "10,000–19,999 輛" },
      { value: "20,000 以上", zh: "20,000 輛以上" },
    ],
  },
  disusedRailways: {
    property: "status",
    label: "狀態",
    options: [
      { value: "已拆除或廢棄", zh: "已拆除或廢棄" },
      { value: "停用（軌道仍在）", zh: "停用（軌道仍在）" },
    ],
  },
  tunnelSystem: {
    property: "category",
    label: "種類",
    options: [
      { value: "road", zh: "公路隧道" },
      { value: "rail", zh: "臺鐵與林鐵隧道" },
      { value: "hsr", zh: "高鐵隧道" },
      { value: "metro", zh: "捷運與輕軌地下段" },
      { value: "gallery", zh: "明隧道（防落石棚）" },
      { value: "slow", zh: "步道與自行車隧道" },
      { value: "rail_disused", zh: "停用鐵道隧道" },
    ],
  },
  railStructures: {
    property: "structure",
    label: "型式",
    options: [
      { value: "elevated", zh: "高架或橋梁" },
      { value: "surface", zh: "平面" },
      { value: "underground", zh: "地下化" },
      { value: "tunnel", zh: "隧道" },
    ],
  },
  stationExits: {
    property: "category",
    label: "種類",
    options: [
      { value: "exit_yes", zh: "無障礙出入口" },
      { value: "exit_no", zh: "一般出入口（非無障礙）" },
      { value: "exit_unknown", zh: "出入口（無障礙資訊不明）" },
      { value: "elevator", zh: "出入口電梯" },
      { value: "ramp", zh: "無障礙坡道" },
    ],
  },
  railYards: {
    property: "kind",
    label: "種類",
    options: [
      { value: "depot", zh: "機廠與車輛基地" },
      { value: "freight_yard", zh: "調車場與貨場" },
      { value: "rail_land", zh: "車站與其他鐵路用地" },
      { value: "track_yard", zh: "站場股道" },
      { value: "track_siding", zh: "側線" },
      { value: "track_spur", zh: "支線與專用線" },
    ],
  },
  railTrackPoints: {
    property: "kind",
    label: "種類",
    options: [
      { value: "switch", zh: "道岔" },
      { value: "buffer_stop", zh: "止衝擋" },
      { value: "hsr_km", zh: "高鐵里程（每公里）" },
      { value: "milestone", zh: "臺鐵里程標" },
    ],
  },
  portStructures: {
    property: "kind",
    label: "種類",
    options: [
      { value: "breakwater", zh: "防波堤" },
      { value: "pier", zh: "突堤與棧橋" },
      { value: "quay", zh: "碼頭岸壁" },
      { value: "groyne", zh: "海岸突堤" },
    ],
  },
  fishingPortAreas: {
    property: "kind",
    label: "種類",
    options: [
      { value: "class1", zh: "第一類漁港" },
      { value: "class2", zh: "第二類漁港" },
      { value: "angling", zh: "開放垂釣區" },
    ],
  },
  wharfPoints: {
    property: "kind",
    label: "種類",
    options: [
      { value: "commercial", zh: "商港" },
      { value: "industrial", zh: "工業專用港" },
      { value: "yacht", zh: "遊艇碼頭" },
      { value: "ferry", zh: "渡輪與客運碼頭" },
      { value: "river", zh: "藍色公路碼頭" },
      { value: "mooring", zh: "繫船浮球" },
      { value: "other", zh: "其他碼頭" },
    ],
  },
  navAids: {
    property: "kind",
    label: "種類",
    options: [
      { value: "lighthouse", zh: "燈塔" },
      { value: "harbour_light", zh: "港口燈桿" },
      { value: "minor_light", zh: "其他燈號" },
      { value: "beacon", zh: "立標" },
      { value: "buoy", zh: "浮標" },
      { value: "virtual", zh: "虛擬航標" },
    ],
  },
  ferryRoutes: {
    property: "kind",
    label: "種類",
    options: [
      { value: "sea", zh: "離島與跨海航線（5 公里以上）" },
      { value: "river", zh: "短程渡輪（未滿 5 公里）" },
    ],
  },
  airfieldSurfaces: {
    property: "kind",
    label: "種類",
    options: [
      { value: "runway", zh: "跑道" },
      { value: "taxiway", zh: "滑行道" },
      { value: "apron", zh: "停機坪" },
      { value: "terminal", zh: "航廈" },
      { value: "jet_bridge", zh: "空橋" },
    ],
  },
  helipads: {
    property: "kind",
    label: "來源與用途",
    options: [
      { value: "emergency", zh: "臺北市緊急起降點" },
      { value: "mountain", zh: "玉山停機坪與吊掛點" },
      { value: "rescue", zh: "空勤臨時起降場地" },
      { value: "private", zh: "民營飛行場" },
      { value: "mapped", zh: "OpenStreetMap 標示" },
    ],
  },
  airportPoints: {
    property: "kind",
    label: "種類",
    options: [
      { value: "gate", zh: "登機門" },
      { value: "approach_light", zh: "進場燈" },
      { value: "papi", zh: "下滑角指示燈" },
      { value: "windsock", zh: "風向袋" },
    ],
  },
  sidewalks: {
    property: "kind",
    label: "淨寬",
    options: [
      { value: "w1", zh: "未滿 0.9 公尺" },
      { value: "w2", zh: "0.9 到未滿 1.5 公尺" },
      { value: "w3", zh: "1.5 到未滿 2.5 公尺" },
      { value: "w4", zh: "2.5 公尺以上" },
      { value: "unknown", zh: "未填寫" },
    ],
  },
  pedestrianCrossings: {
    property: "kind",
    label: "種類",
    options: [
      { value: "signals", zh: "有號誌" },
      { value: "marked", zh: "有標線" },
      { value: "unmarked", zh: "沒有標線" },
      { value: "unknown", zh: "未註明" },
    ],
  },
  crosswalksTpe: {
    property: "kind",
    label: "標線樣式",
    options: [
      { value: "ladder40", zh: "枕木紋，間隔 40 公分" },
      { value: "ladder80", zh: "枕木紋，間隔 80 公分" },
      { value: "zebra", zh: "斑馬紋" },
    ],
  },
  footbridges: {
    property: "kind",
    label: "種類",
    options: [
      { value: "overpass", zh: "天橋與橋梯" },
      { value: "footbridge", zh: "步橋" },
      { value: "trail", zh: "步道橋" },
      { value: "cycle", zh: "自行車橋與涵洞" },
      { value: "underpass", zh: "人行地下道" },
    ],
  },
  curbRamps: {
    property: "kind",
    label: "種類",
    options: [
      { value: "tpe", zh: "臺北無障礙斜坡道" },
      { value: "ok", zh: "臺中，通行無礙" },
      { value: "steep", zh: "臺中，坡度過大" },
      { value: "txg", zh: "臺中，未註明" },
    ],
  },
  highwayBridges: {
    property: "kind",
    label: "道路等級",
    options: [
      { value: "freeway", zh: "國道" },
      { value: "expressway", zh: "快速公路" },
      { value: "provincial", zh: "省道" },
    ],
  },
  cityTrafficDevices: {
    property: "kind",
    label: "設備",
    options: [
      { value: "vd", zh: "車輛偵測器" },
      { value: "cms", zh: "資訊可變看板" },
    ],
  },
  busTerminals: {
    property: "kind",
    label: "種類",
    options: [
      { value: "terminal", zh: "轉運站（市府資料）" },
      { value: "osm_terminal", zh: "客運站（OpenStreetMap）" },
      { value: "shelter", zh: "彰化縣候車亭" },
    ],
  },
  busLanes: {
    property: "kind",
    label: "來源",
    options: [
      { value: "tpe", zh: "臺北市公布" },
      { value: "osm", zh: "OpenStreetMap 標示" },
    ],
  },
  ropeways: {
    property: "kind",
    label: "種類",
    options: [
      { value: "passenger", zh: "載客纜車" },
      { value: "goods", zh: "貨運索道與流籠" },
      { value: "station", zh: "車站" },
      { value: "pylon", zh: "塔柱" },
    ],
  },
  curbRampDensity: {
    property: "kind",
    label: "每公里斜坡數",
    options: [
      { value: "r1", zh: "未滿 10 個" },
      { value: "r2", zh: "10 到未滿 20 個" },
      { value: "r3", zh: "20 到未滿 30 個" },
      { value: "r4", zh: "30 個以上" },
      { value: "unknown", zh: "人行道不到 1 公里" },
    ],
  },
  tunnelVents: {
    property: "facility",
    label: "設施種類",
    options: [
      { value: "road_tunnel", zh: "公路隧道豎井" },
      { value: "rail_tunnel", zh: "地下軌道附近的通風口" },
      { value: "power_tunnel", zh: "電力電纜隧道通風口" },
      { value: "unknown", zh: "用途不明的通風口" },
    ],
  },
  hakkaLivingSchools: {
    property: "school_kind",
    label: "學制",
    options: [
      { value: "國小", zh: "國小" }, { value: "國中", zh: "國中" }, { value: "高中", zh: "高中" },
      { value: "幼兒園", zh: "幼兒園" }, { value: "其他", zh: "其他" },
    ],
  },
  sandGravelPlants: {
    property: "registration",
    label: "登記類別",
    options: [
      { value: "工廠登記", zh: "工廠登記" }, { value: "工廠登記＋用地變更同意", zh: "工廠登記＋用地變更同意" },
      { value: "特定工廠登記", zh: "特定工廠登記" }, { value: "臨時登記補辦申請中", zh: "臨時登記補辦申請中" },
    ],
  },
  countyWelfarePoints: {
    property: "category",
    label: "據點類別",
    options: [{ value: "社區照顧關懷據點", zh: "社區照顧關懷據點" }, { value: "實物銀行", zh: "實物銀行" }],
  },
  evMotorcycleCharging: {
    property: "facility_kind",
    label: "設施類別",
    options: [{ value: "充電站", zh: "充電站" }, { value: "換電站", zh: "換電站" }],
  },
  // 路燈逐點：圖磚的 led 是字串 "True"／"False"，缺欄＝來源沒有燈具類型欄（不明）；網格與斜線子圖層 skipCategoryFilter
  countyStreetlights: {
    property: "led",
    label: "燈具類型",
    options: [{ value: ["True", "true"], zh: "LED 燈具" }, { value: ["False", "false"], zh: "非 LED 燈具" }],
    other: "不明",
  },
  // G53 批 2／3（2026-11-10）：爆竹煙火場所種類（值與 atlasLayerTypes FIREWORKS_KIND_OPTIONS 同序）
  fireworksSites: {
    property: "site_kind",
    label: "種類",
    options: [
      { value: "manufacturing", zh: "製造場所" },
      { value: "storage", zh: "儲存場所" },
    ],
  },
  // G53 批 2／3（2026-11-10）：iOcean 垂釣類型（值與 atlasLayerTypes FISHING_TYPE_OPTIONS 同序；罕見類型與空值併「其他」）
  iOceanFishing: {
    property: "fishing_type",
    label: "垂釣類型",
    options: [
      { value: "堤岸釣", zh: "堤岸釣" },
      { value: "港區垂釣", zh: "港區垂釣" },
      { value: "岩磯岸釣", zh: "岩磯岸釣" },
      { value: "船釣", zh: "船釣" },
      { value: "島礁垂釣", zh: "島礁垂釣" },
      { value: "沙灘釣", zh: "沙灘釣" },
      { value: "礫灘釣", zh: "礫灘釣" },
      { value: "筏釣", zh: "筏釣" },
    ],
    other: "其他",
  },
  // G53 批 2／3（2026-11-10）：iOcean 目擊推定類群（值與 atlasLayerTypes IOCEAN_GROUP_OPTIONS 同序）
  iOceanSightings: {
    property: "group_key",
    label: "推定類群",
    options: [
      { value: "cetacean", zh: "鯨豚" },
      { value: "turtle_snake", zh: "海龜與海蛇" },
      { value: "mollusc", zh: "貝類與軟體動物" },
      { value: "reef_fish", zh: "珊瑚礁魚類" },
      { value: "other_fish", zh: "其他魚類" },
      { value: "echinoderm", zh: "棘皮動物" },
      { value: "crustacean", zh: "甲殼類與鱟" },
      { value: "coral", zh: "珊瑚" },
      { value: "shark_ray", zh: "鯊魚與魟" },
      { value: "seabird", zh: "海鳥" },
    ],
  },
  // G53 批 2／3（2026-11-10）：臺鐵平交道分類（值與 atlasLayerTypes TRA_CROSSING_TYPE_OPTIONS 同序）
  traLevelCrossings: {
    property: "type_key",
    label: "分類",
    options: [
      { value: "type3a", zh: "第三種甲平交道" },
      { value: "type1", zh: "第一種平交道" },
      { value: "type2", zh: "第二種平交道" },
      { value: "half_closed", zh: "半封閉式平交道" },
      { value: "manual", zh: "人工控制平交道" },
      { value: "private", zh: "專用平交道" },
    ],
  },
  // G53 批 2／3（2026-11-10）：水利署防災影像種類（值與 atlasLayerTypes WRA_CCTV_KIND_OPTIONS 同序）
  wraDisasterCctv: {
    property: "kind",
    label: "種類",
    options: [
      { value: "disaster", zh: "水情影像監視站" },
      { value: "dredging", zh: "疏濬工區管制站" },
    ],
  },
  // G53 批 2／3（2026-11-10）：廣播發射站種類（值與 atlasLayerTypes BROADCAST_KIND_OPTIONS 同序）
  broadcastTransmitters: {
    property: "kind",
    label: "種類",
    options: [
      { value: "fm", zh: "FM 廣播" },
      { value: "am", zh: "AM 廣播" },
      { value: "monitoring", zh: "電波監測站" },
    ],
  },
  // G53 批 1（2026-11-09）：國土利用監測變異點類別＋年度（網格層 skipCategoryFilter，改由 paint 依兩個 mask 加總計數欄）
  landUseChangeMonitoring: [
    {
      property: "change_class",
      options: [
        { value: "bare", zh: "裸露地" },
        { value: "building", zh: "建物" },
        { value: "road", zh: "道路" },
        { value: "water", zh: "水體" },
        { value: ["unknown", "farmland", "orchard", "forest"], zh: "其他" },
      ],
    },
    {
      property: "year",
      id: "Year",
      label: "年度",
      options: [
        { value: "107", zh: "107 年" },
        { value: "108", zh: "108 年" },
        { value: "109", zh: "109 年" },
        { value: "110", zh: "110 年" },
        { value: "111", zh: "111 年" },
        { value: "112", zh: "112 年" },
      ],
    },
  ],
  // G53 批 1（2026-11-09）：土石流潛勢溪流風險等級（三檔＋中點檔都有 risk；值與 DEBRIS_RISK_OPTIONS 同序）
  debrisFlowPotential: {
    property: "risk",
    label: "風險等級",
    options: [
      { value: "高", zh: "高" },
      { value: "中", zh: "中" },
      { value: "低", zh: "低" },
      { value: "持續觀察", zh: "持續觀察" },
    ],
  },
  // G53 批 1（2026-11-09）：特定水土保持區分類（值與 atlasLayerTypes SWC_ZONE_TYPE_OPTIONS 同序）
  swcSpecialZones: {
    property: "zone_type",
    label: "分類",
    options: [
      { value: "large_landslide", zh: "大規模崩塌" },
      { value: "debris_flow", zh: "土石流" },
      { value: "landslide", zh: "崩塌地" },
      { value: "reservoir_catchment", zh: "水庫集水區" },
      { value: "riverbank", zh: "河岸" },
    ],
  },
  // G53 批 1（2026-11-09）：郵筒收件類別（值與 atlasLayerTypes MAILBOX_SERVICE_OPTIONS 同序）
  postMailboxes: {
    property: "service",
    label: "郵筒類別",
    options: [
      { value: "regular", zh: "普通郵筒" },
      { value: "express", zh: "限時郵筒" },
      { value: "dual", zh: "限時普通雙用" },
      { value: "pair", zh: "同址兩筒（普通＋限時）" },
    ],
  },
  forestReserve: {
    property: "種類",
    label: "保安林種類",
    options: [
      { value: "土砂捍止保安林", zh: "土砂捍止" },
      { value: "水源涵養保安林", zh: "水源涵養" },
      { value: "防風保安林", zh: "防風" },
      { value: "飛砂防止保安林", zh: "飛砂防止" },
      { value: "潮害防備保安林", zh: "潮害防備" },
      { value: "漁業保安林", zh: "漁業" },
      { value: "自然保育保安林", zh: "自然保育" },
      { value: "風景保安林", zh: "風景" },
      { value: "墜石防止保安林", zh: "墜石防止" },
      { value: "衛生保建保安林", zh: "衛生保建" },
      { value: "土砂捍止保安林,水源涵養保安林", zh: "土砂+水源" },
      { value: "土砂捍止保安林,漁業保安林", zh: "土砂+漁業" },
      { value: "土砂捍止保安林,風景保安林", zh: "土砂+風景" },
    ],
  },
  fossilFuelInfra: {
    property: "facility_type",
    label: "設施類型",
    options: [
      { value: "lng_terminal", zh: "LNG 接收站" },
      { value: "oil_refinery", zh: "煉油廠" },
      { value: "gas_power_plant", zh: "燃氣電廠" },
    ],
  },
  freewayInterchanges: {
    property: "facility_type",
    label: "設施類型",
    options: [
      { value: "system_interchange", zh: "系統交流道" },
      { value: "interchange", zh: "交流道" },
      { value: "connector", zh: "轉接道" },
      { value: "terminus", zh: "路線端點" },
      { value: "other", zh: "其他" },
    ],
  },
  govServiceOffices: {
    property: "type",
    label: "機關類型",
    options: [
      { value: "district_office", zh: "公所" },
      { value: "household_registration", zh: "戶政事務所" },
      { value: "land_office", zh: "地政事務所" },
      // 台灣圖層延伸 B3（2026-11-20）：戶政事務所轄下辦公據點（7437 的 office_kind=branch，另一份 PMTiles、圖磚沒有 type 欄；overlay 讀這一位元）
      { value: "household_registration_branch", zh: "戶政辦公據點" },
    ],
  },
  hakkaCulturalZones: {
    property: "hakka_accent",
    label: "客語腔調",
    options: [
      { value: "四縣腔", zh: "四縣腔" },
      { value: "海陸腔", zh: "海陸腔" },
      { value: "四縣腔海陸腔", zh: "四縣腔＋海陸腔" },
      { value: "大埔腔", zh: "大埔腔" },
      { value: "四縣腔大埔腔", zh: "四縣腔＋大埔腔" },
      { value: "詔安腔", zh: "詔安腔" },
    ],
  },
  hikingTrails: {
    property: "source",
    label: "步道來源",
    options: [
      { value: "A_forest", zh: "A 林業署國家步道" },
      { value: "B_osm", zh: "B OpenStreetMap" },
      { value: "C_np_sheipa", zh: "C 雪霸國家公園 SHP" },
      { value: "C_np_kinmen", zh: "C 金門國家公園 KML" },
      { value: "D_taipei_grand", zh: "D 臺北大縱走" },
      { value: "D_newtaipei", zh: "D 新北市觀光局" },
    ],
  },
  indigenousIsolationRisk: {
    property: "cause_combo",
    label: "成因",
    options: [
      { value: "debris+flood+road", zh: "土石流＋淹水＋道路中斷" },
      { value: "debris+road", zh: "土石流＋道路中斷" },
      { value: "flood+road", zh: "淹水＋道路中斷" },
      { value: "debris+flood", zh: "土石流＋淹水" },
      { value: "road", zh: "只有道路中斷" },
      { value: "debris", zh: "只有土石流" },
      { value: "flood", zh: "只有淹水" },
      { value: "none", zh: "未勾選成因" },
    ],
  },
  importantWetlandZones: {
    property: "zone",
    label: "功能分區",
    options: [
      { value: "核心保育區", zh: "核心保育區" },
      { value: "生態復育區", zh: "生態復育區" },
      { value: "環境教育區", zh: "環境教育區" },
      { value: "管理服務區", zh: "管理服務區" },
      { value: "其他分區", zh: "其他分區" },
    ],
  },
  water1944Taipei: {
    property: "status",
    label: "今日狀態",
    options: [
      { value: "still", zh: "今日仍是河道" },
      { value: "gone", zh: "今日已非河道" },
    ],
  },
  indigenousLanguageDialects: {
    property: "ethnic_group",
    label: "族別",
    options: [
      { value: "泰雅族", zh: "泰雅族" },
      { value: "阿美族", zh: "阿美族" },
      { value: "排灣族", zh: "排灣族" },
      { value: "布農族", zh: "布農族" },
      { value: "太魯閣族", zh: "太魯閣族" },
      { value: "賽夏族", zh: "賽夏族" },
      { value: "魯凱族", zh: "魯凱族" },
      { value: "賽德克族", zh: "賽德克族" },
      { value: "卑南族", zh: "卑南族" },
      { value: "鄒族", zh: "鄒族" },
      { value: "雅美族(達悟族)", zh: "雅美族（達悟族）" },
      { value: "邵族", zh: "邵族" },
      { value: "噶瑪蘭族", zh: "噶瑪蘭族" },
      { value: "撒奇萊雅族", zh: "撒奇萊雅族" },
      { value: "拉阿魯哇族", zh: "拉阿魯哇族" },
      { value: "卡那卡那富族", zh: "卡那卡那富族" },
      { value: "multiple", zh: "兩族以上" },
    ],
  },
  indigenousTribes: {
    property: "ethnic_group",
    label: "族別",
    options: [
      { value: "泰雅族", zh: "泰雅族" },
      { value: "阿美族", zh: "阿美族" },
      { value: "排灣族", zh: "排灣族" },
      { value: "布農族", zh: "布農族" },
      { value: "太魯閣族", zh: "太魯閣族" },
      { value: "賽夏族", zh: "賽夏族" },
      { value: "魯凱族", zh: "魯凱族" },
      { value: "賽德克族", zh: "賽德克族" },
      { value: "卑南族", zh: "卑南族" },
      { value: "鄒族", zh: "鄒族" },
      { value: "雅美族(達悟族)", zh: "雅美族（達悟族）" },
      { value: "邵族", zh: "邵族" },
      { value: "噶瑪蘭族", zh: "噶瑪蘭族" },
      { value: "撒奇萊雅族", zh: "撒奇萊雅族" },
      { value: "拉阿魯哇族", zh: "拉阿魯哇族" },
    ],
    other: "其他／多族",
  },
  internetExchangePoints: {
    property: "region",
    label: "區域",
    options: [
      { value: "Africa", zh: "非洲" },
      { value: "Asia-Pacific", zh: "亞太" },
      { value: "Europe", zh: "歐洲" },
      { value: "Latin America", zh: "拉丁美洲" },
      { value: "North America", zh: "北美" },
    ],
  },
  iowStructureMonitoring: {
    property: "structure_category",
    label: "結構類別",
    options: [
      { value: "levee_safety", zh: "堤防結構安全" },
      { value: "gate", zh: "閘門" },
    ],
  },
  islandPowerGrid: {
    property: "fuel_type",
    label: "燃料",
    options: [
      { value: "diesel", zh: "柴油" },
      { value: "gas", zh: "天然氣" },
      { value: "solar", zh: "太陽" },
      { value: "wind", zh: "風力" },
      { value: "hydro", zh: "水力" },
    ],
    other: "其他",
  },
  lakesPondsOsm: {
    property: "water",
    label: "水體類型",
    options: [
      { value: "pond", zh: "埤塘" },
      { value: "lake", zh: "湖泊" },
      { value: "reservoir", zh: "水塘" },
      { value: "basin", zh: "水池" },
    ],
  },
  majorOccupationalAccidents: {
    property: "accident_type",
    label: "災害類型",
    options: [
      { value: "墜落、滾落", zh: "墜落、滾落" },
      { value: "物體倒塌、崩塌", zh: "物體倒塌、崩塌" },
      { value: "物體飛落", zh: "物體飛落" },
      { value: "感電", zh: "感電" },
      { value: "被夾、被捲", zh: "被夾、被捲" },
      { value: "被撞", zh: "被撞" },
      { value: "公路交通事故", zh: "公路交通事故" },
    ],
    other: "其他",
  },
  marineWildlifeAreas: {
    property: "category",
    options: [
      { value: "habitat", zh: "野生動物重要棲息環境" },
      { value: "protected", zh: "野生動物保護區" },
    ],
  },
  maritimeBoundary: {
    property: "layer",
    label: "界線類型",
    options: [
      { value: "baseline", zh: "領海基線" },
      { value: "territorial_sea_12nm", zh: "12 浬領海外界線" },
      { value: "contiguous_zone_24nm", zh: "24 浬鄰接區外界線" },
      { value: "basepoint", zh: "領海基點" },
    ],
  },
  mountainHuts: {
    property: "facility_type",
    label: "設施類型",
    options: [
      { value: "hut", zh: "山屋" },
      { value: "lodge", zh: "山莊" },
      { value: "campsite", zh: "營地" },
      { value: "shelter", zh: "避難山屋" },
    ],
  },
  osmCommunicationSites: {
    property: "site_kind",
    label: "通訊類型",
    options: [
      { value: ["mobile_phone", "mobile"], zh: "行動電話" },
      { value: "radio", zh: "廣播" },
      { value: "television", zh: "電視" },
      { value: "microwave", zh: "微波" },
      { value: "general", zh: "其他通訊" },
    ],
  },
};
