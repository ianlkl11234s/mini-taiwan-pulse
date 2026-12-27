// 站主限定靜態資料通用家族 owner-data（2026-11-08 起，取代 Supabase owner-only RPC 的靜態圖層）。
// 只有這些 key 可讀，請求不能指定路徑；新增檔案＝匯出→上傳（scripts/deploy/upload-owner-data-private.mjs）→在此加一列，
// 並同步 src/data/ownerDataAssets.ts（測試逐一比對）。sha256 改變＝內容定址的新物件，舊版本仍留在 bucket 可回滾。
export const OWNER_DATA_ASSETS = Object.freeze({
  // 畜禽飼養場 13,087 筆（public.get_livestock_farms() 的輸出，2026-11-08 匯出）
  "jp-ski-areas-skimap": Object.freeze({ filename: "jp_ski_areas_skimap.geojson", size: 63133, sha256: "f554feea47639dd2351826a2a1b9bcc58cc8befd63a7a2423afb0323767ede68" }),
  "kr-ski-areas-skimap": Object.freeze({ filename: "kr_ski_areas_skimap.geojson", size: 1162, sha256: "6959bc93cda49bd663f8f7dd8e30193ca33aef2aa477e193fecc4c3e8890ea4e" }),
  "livestock-farms": Object.freeze({ filename: "livestock_farms.geojson", size: 4170582, sha256: "74e140009fc62521a0cc86dc65be73c6158b25d47b8fb52f80a220e59878bf81" }),
  // 屠宰場 185 筆（public.get_livestock_slaughterhouses() 的輸出，2026-11-08 匯出）
  "livestock-slaughterhouses": Object.freeze({ filename: "slaughterhouses.geojson", size: 50103, sha256: "56a52c7cfcfcca29214e6eb88a20bcff71938259d3337359baf5608633aafafe" }),
  // ── 第 2 批：能源與石化（2026-11-08）──
  // public.get_fossil_fuel_layers() 的輸出 1,520 筆（已剔除公開的 gas_station_* 5 層），2026-11-08 匯出
  "fossil-fuel-layers": Object.freeze({ filename: "fossil_fuel_layers.json", size: 1552056, sha256: "eff1289ba7c48e8e8e10e845bf82da9e652d8fd3dc05ef6e8fa70bc0cd8a64c2" }),
  // public.get_fossil_fuel_infrastructure() 的輸出 9 筆，2026-11-08 匯出
  "fossil-fuel-infrastructure": Object.freeze({ filename: "fossil_fuel_infrastructure.json", size: 2493, sha256: "8eaae96f46b7e24444ee57b3cc85a68904b019eb016f27cdb7044d5ba5373e97" }),
  // public.get_osm_substations() 的輸出 785 筆，2026-11-08 匯出
  "osm-substations": Object.freeze({ filename: "osm_substations.json", size: 176738, sha256: "0b3d37612292fbdc2b97b12abd7aaf49f0f130e580bfc94d3e96a13bd70f6b9a" }),
  // public.get_osm_power_lines() 的輸出 2,305 筆，2026-11-08 匯出
  "osm-power-lines": Object.freeze({ filename: "osm_power_lines.json", size: 1328573, sha256: "a087e507e584023a7d784ddba5aa4479b5b9f8b1781b200f6ab67f01e1ba3846" }),
  // public.get_osm_power_towers() 的輸出 26,589 筆，2026-11-08 匯出
  "osm-power-towers": Object.freeze({ filename: "osm_power_towers.json", size: 3452080, sha256: "b29f756eaef8d1c8f7daefb776e6f5d8e9168e0bb9644d04979ec0390a4c3dbb" }),
  // public.get_ssot_facilities_primary_operating() 的輸出 209 筆，2026-11-08 匯出
  "fac-primary": Object.freeze({ filename: "fac_primary.json", size: 69951, sha256: "4e6a40d8ec3b6404d84a29943463f6087e98943dfb5e74ae0eab9fab84d6f13f" }),
  // public.get_ssot_facilities_offshore_zones() 的輸出 8 筆，2026-11-08 匯出
  "fac-offshore": Object.freeze({ filename: "fac_offshore.json", size: 4229, sha256: "d5d988e15b2ea0f8ff3c4445b56de8028ee9f880c09d93b881f37f1f5859ed2f" }),
  // public.get_ssot_facilities_planned() 的輸出 35 筆，2026-11-08 匯出
  "fac-planned": Object.freeze({ filename: "fac_planned.json", size: 11105, sha256: "082dc60bd4dee6a8b5e14b729950fc8362c96a74a6941d5014e3cbb5263aacea" }),
  // public.get_ssot_facilities_historical() 的輸出 15 筆，2026-11-08 匯出
  "fac-historical": Object.freeze({ filename: "fac_historical.json", size: 4210, sha256: "989eca1e84151a85accd6c8346fd5d056b1065d050ae871a6ba934dab1b4f641" }),
  // public.get_ssot_facilities_secondary_small() 的輸出 341 筆，2026-11-08 匯出
  "fac-secondary": Object.freeze({ filename: "fac_secondary.json", size: 105925, sha256: "79a50993954402eecb9a55f2ffad7d45610fd5f2c90eb1efeb2f1693b1d4cc72" }),
  // public.get_ssot_facilities_osm_supplement() 的輸出 1,215 筆，2026-11-08 匯出
  "fac-osm-supplement": Object.freeze({ filename: "fac_osm_supplement.json", size: 161885, sha256: "3e1c7c08bb21c32a4fa000e6063c13916f56d970001eaee8bb422b9fff0ddd72" }),
  // public.get_osm_power_plants_static() 的輸出 513 筆，2026-11-08 匯出
  "osm-power-plants-static": Object.freeze({ filename: "osm_power_plants_static.json", size: 103409, sha256: "887809b2a043903efebd870dc78f3b39eda64ec005d34596f2541bda3828f719" }),
  // ── 南韓首爾用途地域（2026-11-14，站主限定；data.go.kr 註含第三方權利，不入倉；analytics data/processed/urban_composite/kr/seoul_zoning）──
  "kr-seoul-zoning": Object.freeze({ filename: "kr_seoul_zoning.pmtiles", size: 7364833, sha256: "3fd6df7db523d0b3ef7e8d078e2ed18b45ea9fbb73ef02782f263a57db6efe62" }),
  // ── 越南 WDPCA 保護區 raster（2026-11-17，站主限定；WDPCA 條款禁再散布與可下載地圖，W6-1 站主選 A＋B；analytics data/processed/conservation/vn/wdpca）──
  "vn-wdpca-raster": Object.freeze({ filename: "vn_wdpca_raster.pmtiles", size: 2457302, sha256: "6b68fc2f64387b2f1d3ea1658c2c553e9e2b17d5f0ea3e98457e7487d074b771" }),
  // ── 中國第 0–1 波（2026-11-13，站主限定；瘦身版 PMTiles，taipei-gis-analytics #377）──
  "cn-admin-boundaries": Object.freeze({ filename: "cn_admin_boundaries.pmtiles", size: 8035001, sha256: "930b5dcefcb1e8b7bd3b0ab5383bd867138a9c45b4bf5ce2be329ae84907bd6b" }),
  "cn-population": Object.freeze({ filename: "cn_population.pmtiles", size: 5164691, sha256: "2dcd85c60b99556064cf18d52caea9561b96383f08dbba6ae2abb71446b0a158" }),
  "cn-population-grid": Object.freeze({ filename: "cn_population_grid.pmtiles", size: 9298095, sha256: "2bb4a2dff102ff099290fc1a4ad48e64cef1681ca7f5ad1ad1067f6d042fd678" }),
  "cn-bus-stops": Object.freeze({ filename: "cn_bus_stops.pmtiles", size: 10782841, sha256: "4750977d73eb93a415b9aa9cfcd020689a9044c00d0afaa3a426ac5e290a2359" }),
  "cn-power-plants": Object.freeze({ filename: "cn_power_plants.pmtiles", size: 8737832, sha256: "26059e16166146dba5baff7272b580d660abf4590abb88900bebc22ac81451c6" }),
  "cn-pipelines": Object.freeze({ filename: "cn_pipelines.pmtiles", size: 6458511, sha256: "c18afcce7f00c1bb027e473a67f9ae50fbc08646afef65a7112ce167c5c1c89a" }),
  "cn-transport-hubs": Object.freeze({ filename: "cn_transport_hubs.pmtiles", size: 2787937, sha256: "42c4ed85899beebf69a56b8e50bb39f64f2b2ded1781334a212691e74b482812" }),
  "cn-major-roads": Object.freeze({ filename: "cn_major_roads.pmtiles", size: 27769071, sha256: "301bb1bb1cf485632982b69e583ea552dc4401e815526f754eb2707f752955a8" }),
  "cn-power-grid": Object.freeze({ filename: "cn_power_grid.pmtiles", size: 19270244, sha256: "d89e67c2fd6b57ead2cb51fcb3398d0f130482c6c49e23affdb5e6da9e16475c" }),
  // ── 中國第 2–5 波（2026-11-16，站主限定，taipei-gis-analytics #395）──
  "cn-eez": Object.freeze({ filename: "cn_eez.pmtiles", size: 265862, sha256: "35a8f6044365e2c25a28e42e6168545921bbd96b7e32a54f089f1acfa44e60c3" }),
  "cn-terrain": Object.freeze({ filename: "cn_terrain.pmtiles", size: 11463788, sha256: "0ae9f6a98311acb90f278ae5da68ce76f2b4aca80dfa0c7606b4d9da8d5ecffb" }),
  "cn-place-names": Object.freeze({ filename: "cn_place_names.pmtiles", size: 2039852, sha256: "277c679c5abae611ee84c7ea53d300dad7ff54bd6a15d17dd798e1b55cb2f912" }),
  "cn-ethnic-autonomy": Object.freeze({ filename: "cn_ethnic_autonomy.pmtiles", size: 1070664, sha256: "786e955a251e154e74771bded0e8c4bf7c35a6581a34fa9c87e7ba9c780c3b4f" }),
  "cn-dams": Object.freeze({ filename: "cn_dams.pmtiles", size: 5405303, sha256: "783be446a2b824e5a4f58a8aaa297a3c512c7a0a6847ddcdd4ee2ecf0cd7b439" }),
  "cn-rivers": Object.freeze({ filename: "cn_rivers.pmtiles", size: 6409140, sha256: "698814325b20174fa260e33b898ad1ab369b613fcff937b86abc22f2204d5ac4" }),
  "cn-active-faults": Object.freeze({ filename: "cn_active_faults.pmtiles", size: 668787, sha256: "974759632c6b355e9d089f3fc5d11853b677dd17cecd7ecc937f52cb9278f1e2" }),
  "cn-nature-reserves": Object.freeze({ filename: "cn_nature_reserves.pmtiles", size: 2237674, sha256: "f52084f923ad2407b7c612df47401fbf38101dc486f400af5af6882639269d1f" }),
  "cn-wdpa": Object.freeze({ filename: "cn_wdpa.pmtiles", size: 858576, sha256: "f19aa9143e19af803039fb7ba8c67aa44626e82e885ca5a851e8397e59f1b133" }),
  "cn-aquaculture": Object.freeze({ filename: "cn_aquaculture.pmtiles", size: 1002957, sha256: "1d0f05e301cafce68e21f331e9c5672c1b0ce0caad8492b5b1c0f7243cbf5f58" }),
  "cn-soil": Object.freeze({ filename: "cn_soil.pmtiles", size: 3535996, sha256: "10b9b486a10c52cbd2e568eee9b982cfe31614f34c43678531c8a03c2622332e" }),
  "cn-bridges-tunnels": Object.freeze({ filename: "cn_bridges_tunnels.pmtiles", size: 3994943, sha256: "a9c0ae12cad39916b6fbb658f42a39f571917626afaf3cf340033e07c4643e59" }),
  "cn-schools": Object.freeze({ filename: "cn_schools.pmtiles", size: 3433795, sha256: "421ac3dc74e883d79d4e04318c051c8ac9aabd940d2cc8867d1703fa022a5dc4" }),
  "cn-medical": Object.freeze({ filename: "cn_medical.pmtiles", size: 1213713, sha256: "744992366fc9cc157d8bb4698df36953546711907b1e425a58a20b848621924b" }),
  "cn-nuclear-plants": Object.freeze({ filename: "cn_nuclear_plants.pmtiles", size: 70028, sha256: "dc9a5f17b1135e9e2257c8cac003896c63028e57e3eae7bedd78a0f6963fb96a" }),
  // ── 門牌搜尋站主版（地址搜尋第二階段，2026-11-22 建置；TGOS＋稅籍／公司非內插門牌，只含公開版沒有的鍵）──
  // 臺北市 10,501 鍵
  "address-owner-63000": Object.freeze({ filename: "address_owner_63000.json", size: 441947, sha256: "44f7b78da1a21c474293dbcce0c55e660651237e04a2012f489dbcfe63c361fb" }),
  // 新北市 14,590 鍵
  "address-owner-65000": Object.freeze({ filename: "address_owner_65000.json", size: 627454, sha256: "6e061025db4edacf8eb2bb9385c6ef51a95ce9fc10a1846e72da75833ba57d16" }),
  // 桃園市 8,643 鍵
  "address-owner-68000": Object.freeze({ filename: "address_owner_68000.json", size: 382853, sha256: "9508519434e62106ba8ce445820484a69474a6929013d6ce3df3591edf6c49f3" }),
  // 臺中市 23,098 鍵
  "address-owner-66000": Object.freeze({ filename: "address_owner_66000.json", size: 974860, sha256: "ca28bd1fe55d4f45e61e571c49e90364b479e783793c5f39784cc61138c15440" }),
  // 臺南市 22,582 鍵
  "address-owner-67000": Object.freeze({ filename: "address_owner_67000.json", size: 901893, sha256: "5609d6c3ff6458fc024863b64ada53de1b6822dd85a4d7019501a4fc854ebe96" }),
  // 高雄市 15,360 鍵
  "address-owner-64000": Object.freeze({ filename: "address_owner_64000.json", size: 671374, sha256: "bc6c5cc1b2971756076a594d2a9cb02af6f2cf84136fb90447b5a7d4b87e9651" }),
  // 新竹市 2,058 鍵
  "address-owner-10018": Object.freeze({ filename: "address_owner_10018.json", size: 87571, sha256: "68b99d6cfbe317c861fd9c0a27205d0144417a23456068879377991d7f52bb6d" }),
  // 新竹縣 2,640 鍵
  "address-owner-10004": Object.freeze({ filename: "address_owner_10004.json", size: 114316, sha256: "fb5ec1dcc5868bbb514971f1d049f13c4910bd239440283e883ddaf48c197c4e" }),
  // 苗栗縣 5,971 鍵
  "address-owner-10005": Object.freeze({ filename: "address_owner_10005.json", size: 244855, sha256: "dd054f63a4445175652090036b597535ccc0e7642fae07537e47f0f30cbbd4d9" }),
  // 彰化縣 19,972 鍵
  "address-owner-10007": Object.freeze({ filename: "address_owner_10007.json", size: 852279, sha256: "85d76b6ffeb6a6437eedd826a33f89271e63fc8f5c452f50864ace8e49b9b445" }),
  // 雲林縣 6,515 鍵
  "address-owner-10009": Object.freeze({ filename: "address_owner_10009.json", size: 276988, sha256: "977343cbee33bd2a9616b06052175674a5d46cd26867f045eab697211c6a9fbb" }),
  // 嘉義縣 8,936 鍵
  "address-owner-10010": Object.freeze({ filename: "address_owner_10010.json", size: 356414, sha256: "dd888fc8db3bbf2be8d7d330ed20bc2f1d07a0905d0cde9c77b94b8a4b2420d8" }),
  // 屏東縣 7,366 鍵
  "address-owner-10013": Object.freeze({ filename: "address_owner_10013.json", size: 320688, sha256: "18db8df107972d43fbc10ab015f71763c5d569321514cfe0ef04f517892eaaad" }),
  // 臺東縣 2,507 鍵
  "address-owner-10014": Object.freeze({ filename: "address_owner_10014.json", size: 101243, sha256: "4e5fa14efe6a3ae7a49941649a7b6f7613465585c50fe5e678a56d9c61e00cb7" }),
  // 花蓮縣 2,469 鍵
  "address-owner-10015": Object.freeze({ filename: "address_owner_10015.json", size: 109837, sha256: "93f318e4947cb5d7dd5cf75bdfcb4cada7392163ac5997b4916ffa657eb5be40" }),
  // 金門縣 2,894 鍵
  "address-owner-09020": Object.freeze({ filename: "address_owner_09020.json", size: 110258, sha256: "6b7648a4c2d508d485fc9193ffcc9d4168c674d4f7a98c792c379986b62d3eca" }),
  // 澎湖縣 2,815 鍵
  "address-owner-10016": Object.freeze({ filename: "address_owner_10016.json", size: 103047, sha256: "fff47234de31793601d8dea575938f41d2c7ef5f807ab849554c5c0fef993c7f" }),
  // 基隆市 1,894 鍵
  "address-owner-10017": Object.freeze({ filename: "address_owner_10017.json", size: 85506, sha256: "543929d7cf5d710d4c84e634e763130689bbf5fd2aa45c351ea6521d881870cd" }),
  // 宜蘭縣 20,862 鍵
  "address-owner-10002": Object.freeze({ filename: "address_owner_10002.json", size: 759971, sha256: "134c73b2d20a03de2ee348742ed9b0af0239befab53450e3fee2f62adcd10b4f" }),
  // 南投縣 17,813 鍵
  "address-owner-10008": Object.freeze({ filename: "address_owner_10008.json", size: 673881, sha256: "4591447539de0337093f7414eba5eb11c8cabd6e7be3f36ccf52152dab65c619" }),
  // 嘉義市 9,516 鍵
  "address-owner-10020": Object.freeze({ filename: "address_owner_10020.json", size: 336498, sha256: "d76b571a902af120d934302ed57944108c191c6c9ad35bf957685146514474c9" }),
  // 連江縣 905 鍵
  "address-owner-09007": Object.freeze({ filename: "address_owner_09007.json", size: 29983, sha256: "bcdc8485e07c25db730dde6d7a08e9bf8eb4cf19c0e29353be8f0f421153a46a" }),
  // ── 英國列車重播（測試圖層，2026-11-23 站主限定；Darwin 前一日重播，只有 2026-11-21 一天；gzip JSON，前端解壓；
  //    來源 taipei-gis-analytics output/uk_rail_darwin/replay/{geometry.json.gz,trips_2026-11-21.json.gz}）──
  "gb-rail-replay-geometry": Object.freeze({ filename: "gb_rail_replay_geometry_20261121.json.gz", size: 907575, sha256: "32c62ec2d5e1fd5b6eee862717dec229ad9453299f41de241bb023f8d4dd26e3" }),
  "gb-rail-replay-trips-20261121": Object.freeze({ filename: "gb_rail_replay_trips_20261121.json.gz", size: 2743026, sha256: "34aaf353dd9c107f41bb2fc69e9ccb5c41cfac2d428ae35059e5d270f956d41b" }),
  // ── 設施研究 M（2026-11-24，站主限定研究資料；GeoJSON FeatureCollection＋頂層 meta.legend，圖例與 popup 文字都在檔內）──
  "study-m-sites": Object.freeze({ filename: "study_m_sites.geojson", size: 1210791, sha256: "8c6151fc79f28e2af152776b5eb2494963c73f006282b18eeb3a3855826c5b44" }),
  "study-m-ranges": Object.freeze({ filename: "study_m_ranges.geojson", size: 405911, sha256: "c37f90dca928284fe4dd1208cf0478482a0c6464f85a0bd89c98cd85b810410b" }),
  "study-m-parcels": Object.freeze({ filename: "study_m_parcels.geojson", size: 985416, sha256: "b5e4ba8cac547932d22f7146b6f2d98e6e8fb0f798022967a82a92357c6cdaa0" }),
  "study-m-past": Object.freeze({ filename: "study_m_past.geojson", size: 181978, sha256: "e48542337cacb21f53945af2155faee4a37fcaba4e63d47cc28cfd064d0ca967" }),
  "mo-soil": Object.freeze({ filename: "mo_soil.pmtiles", size: 23278, sha256: "7dfa0c8080aeb7313fa281b993d747b024161a0c1f94bbfd7449a7fdd3475001" }),
  "mo-admin-boundaries": Object.freeze({ filename: "mo_admin_boundaries.pmtiles", size: 59042, sha256: "81096b3fc5ac15dd942e9b2b72471a09fab23629c8b76a63e5ea4570499b1af1" }),
  "mo-buildings": Object.freeze({ filename: "mo_buildings.pmtiles", size: 1993443, sha256: "b9af1d23ff4683de68ea4050587f97a8cdf6e120d342a840165a73d05a87fb58" }),
  "mo-carparks": Object.freeze({ filename: "mo_carparks.pmtiles", size: 102405, sha256: "9d8599cf81309dcd1c067eb136869a0de9c18b1108ca9e3b337017e753c7d9ca" }),
  "mo-gazetteer": Object.freeze({ filename: "mo_gazetteer.pmtiles", size: 347655, sha256: "8298a6a039436c354c1fa6c7f7e2190e21fc62a2d9dde92063db65cf45d5291f" }),
  "mo-lrt": Object.freeze({ filename: "mo_lrt.pmtiles", size: 25675, sha256: "91b13491abb1185aa0e9a521c8b26c718b6299de3ad85a1af24fa7c9b74064a0" }),
  "mo-pedestrian-overpass": Object.freeze({ filename: "mo_pedestrian_overpass.pmtiles", size: 103852, sha256: "2cc7945cab68762503265853de061a4d630a45c2d9516487e4944b06567b02dc" }),
  "mo-reclamation": Object.freeze({ filename: "mo_reclamation.pmtiles", size: 241692, sha256: "f443750a61d4a3a6428aa773deeadc22584bb714b6ffd89f66af9224ee565cac" }),
  "mo-roads": Object.freeze({ filename: "mo_roads.pmtiles", size: 3009241, sha256: "93e78d6b40690455ba02c95109b4237d81f5fa4cca5ead4a5627a6b91e570abc" }),
  "mo-taxi-stands": Object.freeze({ filename: "mo_taxi_stands.pmtiles", size: 89816, sha256: "873f84e5441092cec8321b6fca9f341f5524549cec9028a3e2173a9c91aae223" }),
  "mo-terrain-hillshade": Object.freeze({ filename: "mo_terrain_hillshade.pmtiles", size: 52953, sha256: "18c440e48a20b9237ff268aea641cbe917979fb6859d219a8394563bfc59696c" }),
  "mo-terrain-relief": Object.freeze({ filename: "mo_terrain_relief.pmtiles", size: 80187, sha256: "60a27dc7a6baec6690ecc2f03c941d66c1f3178db4bdefd68e36e93f81275c9f" }),
  "mo-transport-hubs": Object.freeze({ filename: "mo_transport_hubs.pmtiles", size: 22242, sha256: "515a80cef8704bab4cb96209e37836ccab7c16b9a9edae32a8de571a89204b0c" }),
  "mo-vehicle-overpass": Object.freeze({ filename: "mo_vehicle_overpass.pmtiles", size: 58736, sha256: "af6027f2df8a7e566c3ac8e61f61fafb0c65b4b9690392367ee0903742a92f3b" }),
  "mo-culture-facilities": Object.freeze({ filename: "mo_culture_facilities.pmtiles", size: 140812, sha256: "c59c44d0bed3be8a4d120a263235275ddf6465552c4abe6085f58cbadee74aaa" }),
  "mo-heritage": Object.freeze({ filename: "mo_heritage.pmtiles", size: 228567, sha256: "6b3ae49a5475d1ede8ed0f44a40a35626a8274a3a9c2ee659673cdc3924f8d44" }),
  "mo-religion": Object.freeze({ filename: "mo_religion.pmtiles", size: 62306, sha256: "bb19504ed7f295c8162f35682ef3110456c8523fc1ffcdcac6b014ca4070dc15" }),
  "mo-shops": Object.freeze({ filename: "mo_shops.pmtiles", size: 275490, sha256: "78be36370844cdf959f5be08e197e9a12499d967b759a04fe4a3d557cf35eafd" }),
  "mo-world-heritage": Object.freeze({ filename: "mo_world_heritage.pmtiles", size: 33300, sha256: "1b633a77f67e10d4a42fd863dcdac54a76b11156adf1063e47fbc72ad79a0aff" }),
  "mo-parish-expense": Object.freeze({ filename: "mo_parish_expense.pmtiles", size: 53192, sha256: "6026282620293c6435196d06343e23c80bef80bdb1656e0a06af9ef490bd7610" }),
  "mo-population-2021": Object.freeze({ filename: "mo_population_2021.pmtiles", size: 768214, sha256: "c1bac67eee43c5011687577bc6c77701c77af09681ee0b87783cfadb329ee165" }),
  "mo-public-housing": Object.freeze({ filename: "mo_public_housing.pmtiles", size: 100090, sha256: "a022f3d67784742bd809a5477020bb975db859c6b319875397986e4112ab3f53" }),
  "mo-earthquakes": Object.freeze({ filename: "mo_earthquakes.pmtiles", size: 10760, sha256: "a72e0e54c5dc18b8d9f9e5faef3962e208837c1bc12358a9bba5278ebac2d014" }),
  "mo-fire-stations": Object.freeze({ filename: "mo_fire_stations.pmtiles", size: 22014, sha256: "2d9599030e0f92921e7b87d35639eed4b1794954e1cbcd897eef1030e03fc87f" }),
  "mo-shelters": Object.freeze({ filename: "mo_shelters.pmtiles", size: 30136, sha256: "70b10674485544a9a03e79a5829933790de549f5dadc09b3bbe4306358d05e92" }),
  "mo-slopes": Object.freeze({ filename: "mo_slopes.pmtiles", size: 77428, sha256: "68e09ea5f833279ae096e61c8e799b018f07b25b85a393143394531be28b2c26" }),
  "mo-storm-surge-zones": Object.freeze({ filename: "mo_storm_surge_zones.pmtiles", size: 99168, sha256: "c25b32a773b0e57a3bca3fbe5b2d99532cf382b40a05f485e608dbaeedea084f" }),
  "mo-finance": Object.freeze({ filename: "mo_finance.pmtiles", size: 242880, sha256: "41ed9680700ec9ec17a8c72ad65c96033b0eadbf8c8a658a8a5931a1f0f27fa0" }),
  "mo-industrial": Object.freeze({ filename: "mo_industrial.pmtiles", size: 126882, sha256: "e47619f97e4f7757d216197e21444665782e90e46e95f57260dfcc07da45bb54" }),
  "mo-childcare": Object.freeze({ filename: "mo_childcare.pmtiles", size: 72729, sha256: "48ec6bbc95ff558d92f16a3e2682ee8ff5ac097b8c188ce9100ce1b97d47f918" }),
  "mo-schools": Object.freeze({ filename: "mo_schools.pmtiles", size: 141403, sha256: "2e7177d7cc5d20094b1919fd630269ad0c3ac75c34106456561c2ff1abdb2df0" }),
  "mo-fuel-stations": Object.freeze({ filename: "mo_fuel_stations.pmtiles", size: 33825, sha256: "9e8738a53870938144345741815813f6e5b3de2d707823087ac2c1a7bbd4726f" }),
  "mo-power-plants": Object.freeze({ filename: "mo_power_plants.pmtiles", size: 10775, sha256: "59cf9906e17683e0bd80c993aa444fe9eaaa9fffe61d039e8838de0d1b2f2534" }),
  "mo-substations-osm": Object.freeze({ filename: "mo_substations_osm.pmtiles", size: 54460, sha256: "30011e0be076a5d60bcf81bc6a7de40631ac879505ff9b10a6d5e4d9d2251a3d" }),
  "mo-eco-hotels": Object.freeze({ filename: "mo_eco_hotels.pmtiles", size: 50261, sha256: "42c4e6f35a25c770a9b837ae6508fe69441b56bc3cf065a07838950f9456f3e3" }),
  "mo-noise-stations": Object.freeze({ filename: "mo_noise_stations.pmtiles", size: 19881, sha256: "e3670c12460ecc4976aa8f20396a3de231a80c4b1368260841f39614c0a38f13" }),
  "mo-species-grid": Object.freeze({ filename: "mo_species_grid.pmtiles", size: 61926, sha256: "867c3f40f0dd46a7ae751394a32bc2189677005e20a1c5411594e0257afd4c57" }),
  "mo-waste-facilities": Object.freeze({ filename: "mo_waste_facilities.pmtiles", size: 9543, sha256: "2316c20af4a021bc640b9b28ef29f06c0c8c5ebfc654beaefa3457775904d1a2" }),
  "mo-water-sewage": Object.freeze({ filename: "mo_water_sewage.pmtiles", size: 22561, sha256: "a62f155eb4a3233958f8fa77f40b7f66df31ecce90b1a15da40654dba82f5bcb" }),
  "mo-weather-stations": Object.freeze({ filename: "mo_weather_stations.pmtiles", size: 32118, sha256: "08440ee2738fc246ad3321182f08bed8b0db4f046254f2b2bd0b645904a4a9f6" }),
  "mo-wetlands": Object.freeze({ filename: "mo_wetlands.pmtiles", size: 6564, sha256: "5c28f7ff03199d22449931116cd6753696be5c88553d6d27096889a038f5f55e" }),
  "mo-trail-pavilions": Object.freeze({ filename: "mo_trail_pavilions.pmtiles", size: 11822, sha256: "c2c5accc4103e2139da7eaab57dc8dc30babf8c41ffdf488a502cbd7f10549c5" }),
  "mo-tree-cover": Object.freeze({ filename: "mo_tree_cover.pmtiles", size: 153744, sha256: "42cd7f386b1f10f94bbeed4c8049d2bcf738ce6b3e940ffe236b6dcf08898ba9" }),
  "mo-health": Object.freeze({ filename: "mo_health.pmtiles", size: 834646, sha256: "ab67ee1aade6bd2ad4d389dc4f6656dc0a25606800b4c90a3873957ec2856dfb" }),
  "mo-cemeteries": Object.freeze({ filename: "mo_cemeteries.pmtiles", size: 39329, sha256: "01a6283aaf4f40a9a0eb163f60f96ed684d6250c7e5e0492b2097a72fb4f20f7" }),
  "mo-markets": Object.freeze({ filename: "mo_markets.pmtiles", size: 14604, sha256: "971d157063712f8bda9315e3aadc33c1b464ef58eed3d7dde3a4ca20cc3f7874" }),
  "mo-postal-services": Object.freeze({ filename: "mo_postal_services.pmtiles", size: 110624, sha256: "9fdac29a389bcc74c28a8e9096cd3c248da8f14bfaf66d2c8fbb480bbf401708" }),
  "mo-recycling": Object.freeze({ filename: "mo_recycling.pmtiles", size: 388749, sha256: "e936a5bc82852a5148a21b5536d5c08795319de26b8149fdebf24446177f67b1" }),
  "mo-toilets": Object.freeze({ filename: "mo_toilets.pmtiles", size: 220782, sha256: "aecf9f240612a12629b93f27866b7a321be672b10d1d284832ecde6aaab1b6f5" }),
  "mo-customs-immigration": Object.freeze({ filename: "mo_customs_immigration.pmtiles", size: 48429, sha256: "102c1346aed5785fd6424a1d4eb1a759a76e63cce0812834fdd3f5378721cf61" }),
  "mo-justice": Object.freeze({ filename: "mo_justice.pmtiles", size: 25787, sha256: "8e1fd5550c75e1318e7d41cb23c740812761b5e3c9ff498a6b63f034feefafb5" }),
  "mo-police": Object.freeze({ filename: "mo_police.pmtiles", size: 47115, sha256: "0fd5c3ec5d72035edd7b9fa8d8c05434d9d9de3c2c1541594c2de202e6663e2c" }),
  "mo-parks": Object.freeze({ filename: "mo_parks.pmtiles", size: 118482, sha256: "5f3868e2db2ceee5c8d38416ac5a5a29326530181508113e35eca2678d2fede0" }),
  "mo-sports": Object.freeze({ filename: "mo_sports.pmtiles", size: 64053, sha256: "36342cd8cf66ad8eb0b622ecdfa7fd40d426aea84723071a693262f017d4c6af" }),
  "mo-trails": Object.freeze({ filename: "mo_trails.pmtiles", size: 222956, sha256: "1fd74e5a511e44dd817d185320e97ee5f9a5960d8eff78aa426fff435f9b9f33" }),
  "mo-casinos": Object.freeze({ filename: "mo_casinos.pmtiles", size: 30471, sha256: "3ba7390955c6fccf59c0bb9a38cafcd86dd7df3d1f963ee5f1870331e8ef0794" }),
  "mo-stay-eat": Object.freeze({ filename: "mo_stay_eat.pmtiles", size: 608804, sha256: "742af5f0833394881110547d0dda098a00676b1983ff74b15d017254827276e4" }),
  "mo-walking-tour": Object.freeze({ filename: "mo_walking_tour.pmtiles", size: 88873, sha256: "fb8302455579b69842490176c7417d1707c6b6128d46a21cc67543860ae74c50" }),
  "mo-land-use": Object.freeze({ filename: "mo_land_use.pmtiles", size: 250558, sha256: "aed2953edde4f8f929b06b0ada093e5c9444cd6be8cbc507efe53fb447d33120" }),
  "mo-planning-conditions": Object.freeze({ filename: "mo_planning_conditions.pmtiles", size: 265252, sha256: "38a187bf0d53d4644746401f5fe562339c95bf2f8c175d73e7bf369729af1b4b" }),
  "mo-flood-works": Object.freeze({ filename: "mo_flood_works.pmtiles", size: 35479, sha256: "b24a70ad361d949b92eeb991421a6f56aa77edbce86892c5b940301022f273ff" }),
  "mo-water-level-stations": Object.freeze({ filename: "mo_water_level_stations.pmtiles", size: 30484, sha256: "b610cd842321ddf3f12cdc10a2975b8bfbcace6ecce6d3ac7b76af7b5510addd" }),
  "mo-elderly-services": Object.freeze({ filename: "mo_elderly_services.pmtiles", size: 98043, sha256: "472ff5601766e36882433d27923a99d345dd944d424dd9e1c10e3dd735982a7e" }),
  "mo-social-services": Object.freeze({ filename: "mo_social_services.pmtiles", size: 193009, sha256: "175316131af579113bc81d761244a3bcb97a3bb45964f88125a1092145fa6de4" }),
});
