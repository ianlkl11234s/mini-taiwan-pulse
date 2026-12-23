// app 走 Vite 時 `import mapboxgl from "mapbox-gl"` 拿到的就是 UMD 的整個物件；這裡等價轉出。
export default window.mapboxgl;
