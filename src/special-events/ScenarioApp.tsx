import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import { Pause, Play, Globe2 } from "lucide-react";
import land from "./land.json";
import { cargoPlaces, cargoViews, type CargoRow, type CargoSegment } from "./cargoData";
import { CargoGantt, KIND_LABELS, TIMING_LABELS } from "./CargoGantt";
import { cursorMeaning } from "./cargoTimeline";
import { loadingRegistry } from "../lib/loadingRegistry";
import { Slider } from "../components/controls/Slider";
import { daysInclusive, nextCursor } from "./timeline";
import { COLORS, SURFACE, LIGHT, FONT_CJK } from "../styles/designTokens";

const WORLD: [[number, number], [number, number]] = [[-150, -50], [160, 65]];
const placeById = new Map(cargoPlaces.map(place => [place.id, place]));
const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

function featuresFor(rows: CargoRow[], selectedId: string | null): { lines: GeoJSON.FeatureCollection; points: GeoJSON.FeatureCollection } {
  const features: GeoJSON.Feature[] = [];
  const ids = new Set<string>();
  for (const row of rows) for (const segment of row.segments) {
    if (segment.id !== selectedId && selectedId) continue;
    const from = segment.from ? placeById.get(segment.from) : undefined;
    const to = segment.to ? placeById.get(segment.to) : undefined;
    if (from) ids.add(from.id);
    if (to) ids.add(to.id);
    if (from && to && from.id !== to.id) features.push({ type: "Feature", properties: { id: segment.id }, geometry: { type: "LineString", coordinates: [from.coordinates, to.coordinates] } });
  }
  return { lines: { type: "FeatureCollection", features }, points: { type: "FeatureCollection", features: [...ids].map(id => {
    const place = placeById.get(id)!;
    return { type: "Feature", properties: { id, label: place.label }, geometry: { type: "Point", coordinates: place.coordinates } };
  }) } };
}

export function ScenarioApp() {
  const [viewId, setViewId] = useState(cargoViews[0]!.id);
  const view = cargoViews.find(item => item.id === viewId)!;
  const [cursors, setCursors] = useState<Record<string, string>>(() => Object.fromEntries(cargoViews.map(item => [item.id, item.initialDate])));
  const cursor = cursors[viewId] ?? view.initialDate;
  const setCursor = (date: string) => setCursors(previous => ({ ...previous, [viewId]: date }));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [light, setLight] = useState(false);
  const [showMapData, setShowMapData] = useState(true);
  const [opacity, setOpacity] = useState(0.85);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const dates = useMemo(() => daysInclusive(view.start, view.end), [view.start, view.end]);
  const selectedRow = view.rows.find(row => row.segments.some(segment => segment.id === selectedId));
  const selected = selectedRow?.segments.find(segment => segment.id === selectedId);
  const mapped = useMemo(() => featuresFor(view.rows, selectedId), [view, selectedId]);

  useEffect(() => {
    if (!mapNode.current) return;
    setMapReady(false);
    let disposed = false;
    let pending = true;
    const finish = (failed = false) => { if (pending) { pending = false; loadingRegistry.end("cargo-scenario:map", failed); } };
    loadingRegistry.start("cargo-scenario:map", "設備轉運地圖");
    let map: MapLibreMap | undefined;
    try {
      map = new maplibregl.Map({ container: mapNode.current, renderWorldCopies: false, style: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": SURFACE.app } }] }, bounds: WORLD, fitBoundsOptions: { padding: 24, animate: false }, attributionControl: false, localIdeographFontFamily: FONT_CJK });
      mapRef.current = map;
      const instance = map;
      map.on("load", () => {
        if (disposed) return;
        instance.addSource("land", { type: "geojson", data: land as unknown as GeoJSON.FeatureCollection });
        instance.addLayer({ id: "land", type: "fill", source: "land", paint: { "fill-color": COLORS.textGhost } });
        instance.addSource("routes", { type: "geojson", data: EMPTY });
        instance.addLayer({ id: "routes", type: "line", source: "routes", paint: { "line-color": COLORS.accent, "line-width": 2, "line-dasharray": [2, 2] } });
        instance.addSource("nodes", { type: "geojson", data: EMPTY });
        instance.addLayer({ id: "nodes", type: "circle", source: "nodes", paint: { "circle-radius": 4.5, "circle-color": COLORS.statusWarn, "circle-stroke-color": COLORS.textStrong, "circle-stroke-width": 1 } });
        instance.on("click", "routes", event => { const id = event.features?.[0]?.properties?.id; if (typeof id === "string") setSelectedId(id); });
        instance.on("mouseenter", "routes", () => { instance.getCanvas().style.cursor = "pointer"; });
        instance.on("mouseleave", "routes", () => { instance.getCanvas().style.cursor = ""; });
        setMapReady(true); finish();
      });
      map.on("error", event => { if (!disposed) { setMapError(event.error.message); finish(true); } });
    } catch (error) { finish(true); setMapError(String(error)); }
    const observer = new ResizeObserver(() => map?.resize());
    observer.observe(mapNode.current);
    return () => { disposed = true; observer.disconnect(); map?.remove(); mapRef.current = null; finish(); };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map?.getSource("routes")) return;
    (map.getSource("routes") as GeoJSONSource).setData(showMapData ? mapped.lines : EMPTY);
    (map.getSource("nodes") as GeoJSONSource).setData(showMapData ? mapped.points : EMPTY);
    map.setPaintProperty("routes", "line-opacity", opacity);
    map.setPaintProperty("nodes", "circle-opacity", opacity);
    map.setPaintProperty("nodes", "circle-stroke-opacity", opacity);
  }, [mapped, showMapData, opacity, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current?.getLayer("land")) return;
    mapRef.current?.setPaintProperty("background", "background-color", light ? LIGHT.surfaceSolid : SURFACE.app);
    mapRef.current?.setPaintProperty("land", "fill-color", light ? LIGHT.borderMid : COLORS.textGhost);
  }, [light, mapReady]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setCursors(previous => ({ ...previous, [view.id]: nextCursor(previous[view.id] ?? view.initialDate, view.end) })), 160);
    return () => window.clearInterval(timer);
  }, [playing, view]);
  useEffect(() => { if (cursor >= view.end && playing) setPlaying(false); }, [cursor, view.end, playing]);

  const selectSegment = (_row: CargoRow, segment: CargoSegment) => {
    setSelectedId(segment.id); setShowMapData(true); setPlaying(false);
    // Keep the shared cursor: selecting a plan does not invent the event's date.
    const points = [segment.from, segment.to].flatMap(id => id && placeById.has(id) ? [placeById.get(id)!.coordinates] : []);
    if (points.length === 2 && points[0] !== points[1]) mapRef.current?.fitBounds([[Math.min(points[0]![0], points[1]![0]), Math.min(points[0]![1], points[1]![1])], [Math.max(points[0]![0], points[1]![0]), Math.max(points[0]![1], points[1]![1])]], { padding: 42, maxZoom: 4 });
    else if (points[0]) mapRef.current?.flyTo({ center: points[0], zoom: 3, duration: 500 });
  };

  return <main className={`cargo-app${light ? " cargo-app--light" : ""}`}>
    <header className="cargo-header"><div><p>特殊情境 / F1 物流</p><h1>六套設備，一場接一場。</h1></div>
      <div className="cargo-view-tabs" aria-label="選擇資料年份">{cargoViews.map(item => <button key={item.id} aria-pressed={view.id === item.id} onClick={() => { setPlaying(false); setSelectedId(null); setViewId(item.id); mapRef.current?.fitBounds(WORLD, { padding: 24 }); }}>{item.title}</button>)}</div>
      <button onClick={() => setLight(value => !value)}>{light ? "暗色" : "淡色"}</button>
    </header>
    <div className="cargo-overview">
      <section className="cargo-map-pane" aria-label="轉運地圖">
        <div ref={mapNode} className="cargo-map" />
        <div className="cargo-map-toolbar"><button onClick={() => { setSelectedId(null); mapRef.current?.fitBounds(WORLD, { padding: 24 }); }}><Globe2 size={13} /> 全部關係</button><button role="switch" aria-checked={showMapData} onClick={() => setShowMapData(value => !value)}>{showMapData ? "關閉點線" : "顯示點線"}</button><Slider min={0.2} max={1} step={0.1} value={opacity} onChange={setOpacity} ariaLabel="地圖不透明度" /></div>
        <p className="cargo-map-caption">{selected ? selected.label : "全套轉運關係總覽"} · 虛線為起訖示意，非實際航跡<br />Natural Earth · 地區代表點，非港口／貨物 GPS</p>
        {!mapReady && !mapError && <p className="cargo-map-message">地圖載入中…</p>}{mapError && <p className="cargo-map-message">{mapError}</p>}
      </section>
      <aside className="cargo-inspector" aria-label="階段詳情">
        {selected && selectedRow ? <><p className="cargo-kicker">{selectedRow.label} / {KIND_LABELS[selected.kind]}</p><h2>{selected.label}</h2><span className="cargo-badge">{TIMING_LABELS[selected.timing]}</span><span className="cargo-badge">{selected.status === "planned" ? "來源所述計畫" : selected.status === "reported" ? "來源已報導" : "未知"}</span><p>{selected.note}</p><p className="cargo-caveat">{cursorMeaning(selected, cursor)}</p><p>{[selected.from, selected.to].filter((id, i, all) => id && all.indexOf(id) === i).map(id => placeById.get(id!)?.label).filter(Boolean).join(" → ") || "地點未公開"}</p><a href={selected.sourceUrl} target="_blank" rel="noreferrer">檢視官方來源 ↗</a>{selected.calendarSourceUrl && <a href={selected.calendarSourceUrl} target="_blank" rel="noreferrer">賽程日期來源 ↗</a>}<small>來源發布 {selected.sourcePublishedAt} · 查核 2026-10-05</small></> : <><p className="cargo-kicker">讀圖方式</p><h2>同一時間，設備各在哪一段？</h2><p>{view.description}</p><p>下方每列代表一套設備。點選色塊或順序籤，查看轉運關係、時間依據與缺口。</p><p className="cargo-caveat">斜線是時間窗口，非實際工期。日期未公開的階段列在順序籤，不補成精確進度。</p><a href={view.sourceUrl} target="_blank" rel="noreferrer">這一年的官方物流說明 ↗</a></>}
      </aside>
    </div>
    <section className="cargo-schedule" aria-label="設備接力排程">
      <div className="cargo-schedule-header"><div><h2>設備接力甘特圖 <span>{view.rows.length} 列</span></h2><p>橫軸：日期　縱軸：設備套件　下方箭頭：轉運先後（不按時間比例）</p></div><div className="cargo-playback"><button title={playing ? "暫停" : "播放"} aria-label={playing ? "暫停回放" : "播放回放"} onClick={() => { if (!playing && cursor >= view.end) setCursor(view.start); setPlaying(value => !value); }}>{playing ? <Pause size={14} /> : <Play size={14} />}</button><output>{cursor}</output><Slider min={0} max={dates.length - 1} value={dates.indexOf(cursor)} onChange={index => { setPlaying(false); setCursor(dates[index] ?? view.start); }} ariaLabel="設備時間軸" ariaValueText={cursor} /><button onClick={() => { setPlaying(false); setCursor(view.initialDate); }}>重設</button></div></div>
      <div className="cargo-legend"><span className="cargo-legend-item cargo-race">賽程錨點</span><span className="cargo-legend-item cargo-sea">海運／轉運</span><span className="cargo-legend-item cargo-service">整備</span><span className="cargo-legend-item cargo-storage">停放</span><span className="cargo-legend-window">斜線：日期未知的窗口</span><span>◆ 報導日</span><span>空白：缺資料，非閒置</span></div>
      <CargoGantt view={view} cursor={cursor} selectedId={selectedId} onSelect={selectSegment} onDate={date => { setPlaying(false); setCursor(date); }} />
      <footer>2025 是官方年初規劃，並非全年實績；2026 按地點辨識的套件不對應 2025 編號。游標不會把計畫變成完成。僅供本地研究。</footer>
    </section>
  </main>;
}
