# owner-gated-layers 交接
<!-- portfolio-contract: platform:migrations/275_owner_gated_layers.sql | platform:migrations/276_governance_layer.sql | platform:migrations/277_fix_gated_rpc_volatility.sql | platform:migrations/278_lock_type.sql | platform:migrations/279_lock_public_power_plants.sql -->

權限契約見 gis-platform migrations 275–279 與本功能 README 的後續更新。核對 `get_layer_gates` 和前端站主清單。驗收登出與撤權時關閉所有私人圖層、清除 module 快取及 Mapbox source，再用非站主測試。不要複製私人資料到交接單。

[功能說明與驗收脈絡](README.md)
