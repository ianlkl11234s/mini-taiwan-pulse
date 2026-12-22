import { useEffect } from "react";
import mapboxgl from "mapbox-gl";
import type { PlainItem, PlainPlace } from "./livelihoodItems";

export type Spot = { lon: number; lat: number; label: string };
type Towns = Record<string, [number, number, string]>;
const norm = (s: string) => s.replace(/台/g, "臺");

/** 來源有座標就用座標；沒有才用鄉鎮代表點，只有縣市時取該縣市鄉鎮代表點的平均。 */
export async function findPlace(place: PlainPlace): Promise<[number, number] | null> {
  if (place.lon != null && place.lat != null && Number.isFinite(place.lon) && Number.isFinite(place.lat))
    return [place.lon, place.lat];
  if (!place.county) return null;
  const towns = Object.values((await import("../../../data/townRepresentativePoints.json")).default as unknown as Towns);
  const full = norm(place.county + place.town);
  const hits = towns.filter((t) => (place.town ? norm(t[2]) === full : norm(t[2]).startsWith(full)));
  if (!hits.length) return null;
  const mean = (i: 0 | 1) => hits.reduce((sum, t) => sum + t[i], 0) / hits.length;
  return [mean(0), mean(1)];
}

/** 每件異常最多六處；同一位置合併成一個標記。 */
export async function findSpots(items: PlainItem[]): Promise<Spot[]> {
  const spots = new Map<string, Spot>();
  for (const item of items) {
    if (item.state !== "affected" && item.state !== "unusual") continue;
    for (const place of (item.places ?? []).slice(0, 6)) {
      const mark = place.mark ?? item.mark;
      const at = mark ? await findPlace(place) : null;
      if (!at || !mark) continue;
      const key = at.map((n) => n.toFixed(2)).join();
      const old = spots.get(key);
      if (!old) spots.set(key, { lon: at[0], lat: at[1], label: mark });
      else if (!old.label.split("、").includes(mark)) old.label += "、" + mark;
    }
  }
  return [...spots.values()];
}

/** 把「哪裡」標在左邊地圖上；離開監看模式或換頁就清掉。 */
export function usePlainMarkers(items: PlainItem[], getMap?: () => mapboxgl.Map | null) {
  useEffect(() => {
    const map = getMap?.();
    if (!map) return;
    let gone = false;
    const markers: mapboxgl.Marker[] = [];
    void findSpots(items)
      .then((spots) => {
        if (gone) return;
        for (const s of spots) {
          const el = document.createElement("div");
          el.className = "mp-marker";
          const text = document.createElement("span");
          text.textContent = s.label;
          el.append(text);
          markers.push(new mapboxgl.Marker({ element: el, anchor: "center" }).setLngLat([s.lon, s.lat]).addTo(map));
        }
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      for (const m of markers) m.remove();
    };
  }, [items, getMap]);
}
