import type { GlobalEventCandidateLink, GlobalEventPoint } from "./globalEventsLoader";

/**
 * 「同一故事」（GNEWS-10，2026-12-01 站主選 A 版）：語意連結（gis-platform 580；embedding cosine ≥0.87、
 * 同國或同分類、±48 小時）的連通分量。一個故事畫成一個琥珀色空心圈，面積 ∝ 則數；成員點收進圈裡，
 * popup 選一則或按「展開」才畫回原位。只用目前地圖上可見（已篩選）的事件，所以時間、分類、嚴重度篩選都生效。
 * 圈的位置＝成員中最常出現的真實地點（不算重心：跨國重心會落在海上）；避讓只移螢幕像素，不改座標。
 */
export interface GlobalEventStory {
  storyId: string;
  /** 依時間排序（舊→新）的 eventId。 */
  memberIds: string[];
  size: number;
  /** AI 合併前的報導篇數（一件 AI 合併事件可含多篇報導）。 */
  reports: number;
  /** 不同新聞網站數（各報導的來源網址網域）。 */
  domains: number;
  /** 涉及國家數（含報導順帶提到的國家）。 */
  countries: number;
  title: string;
  category: string | null;
  severity: number | null;
  first: string | null;
  last: string | null;
  /** sourceKind／researchStatus：popup 照單點寫法說明位置精度（城市／國家代表點不是確認的發生地）。 */
  anchor: { coordinates: [number, number]; name: string | null; kind: string | null; sourceKind: string | null; researchStatus: string | null; votes: number };
}

export interface GlobalEventStoryIndex {
  stories: Map<string, GlobalEventStory>;
  /** eventId → storyId */
  storyOf: Map<string, string>;
}

/** 低縮放（全球）只畫 3 則以上的故事；放大到這個縮放（區域尺度，與點的短標題同一門檻）全部畫。 */
export const GLOBAL_EVENT_STORY_ALL_MIN_ZOOM = 4;
export const GLOBAL_EVENT_STORY_LOW_ZOOM_MIN_SIZE = 3;
export const GLOBAL_EVENT_STORY_RADIUS_MIN = 11;
export const GLOBAL_EVENT_STORY_RADIUS_MAX = 34;
const STORY_SIZE_REF = 150;

/** 圈半徑（螢幕 px，不隨縮放）：面積 ∝ 則數；2 則 11px（大於單點最大 9px），150 則以上 34px。 */
export function globalEventStoryRadius(size: number): number {
  const t = (Math.sqrt(Math.max(2, size)) - Math.SQRT2) / (Math.sqrt(STORY_SIZE_REF) - Math.SQRT2);
  return Math.round(GLOBAL_EVENT_STORY_RADIUS_MIN + Math.min(1, Math.max(0, t)) * (GLOBAL_EVENT_STORY_RADIUS_MAX - GLOBAL_EVENT_STORY_RADIUS_MIN));
}

const KIND_RANK: Record<string, number> = { event_point: 2, city_center: 1, country_center: 0 };

function coordinateKey(coordinates: readonly number[]): string {
  return coordinates.map((value) => value.toFixed(6)).join(",");
}

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.hostname.replace(/^www\./, "") || null;
  } catch { return null; }
}

/**
 * 連結的兩端是 candidate_id；地圖事件 id 是 `candidate:<id>` 或 `candidate-group:<aiGroupId>`（群組用成員的
 * candidateIds 對上）。只保留兩端都在 rows 裡、且屬於不同事件的邊，所以雜訊與被篩掉的候選自然排除。
 */
export function buildGlobalEventStories(rows: readonly GlobalEventPoint[], links: readonly GlobalEventCandidateLink[]): GlobalEventStoryIndex {
  const byEvent = new Map<string, GlobalEventPoint[]>();
  const eventOfCandidate = new Map<string, string>();
  for (const row of rows) {
    const list = byEvent.get(row.eventId) ?? [];
    list.push(row);
    byEvent.set(row.eventId, list);
    for (const id of row.candidateIds ?? (row.candidateId ? [row.candidateId] : [])) eventOfCandidate.set(id, row.eventId);
  }
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== undefined && parent.get(root) !== root) root = parent.get(root)!;
    let node = x;
    while (node !== root) { const next = parent.get(node)!; parent.set(node, root); node = next; }
    return root;
  };
  for (const [a, b] of links) {
    const ea = eventOfCandidate.get(a);
    const eb = eventOfCandidate.get(b);
    if (!ea || !eb || ea === eb) continue;
    if (!parent.has(ea)) parent.set(ea, ea);
    if (!parent.has(eb)) parent.set(eb, eb);
    const ra = find(ea);
    const rb = find(eb);
    if (ra !== rb) parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }
  const groups = new Map<string, string[]>();
  for (const eventId of parent.keys()) {
    const root = find(eventId);
    const list = groups.get(root) ?? [];
    list.push(eventId);
    groups.set(root, list);
  }
  const stories = new Map<string, GlobalEventStory>();
  const storyOf = new Map<string, string>();
  const timeOf = (eventId: string) => Date.parse(byEvent.get(eventId)?.[0]?.validFrom ?? "") || 0;
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    members.sort((a, b) => timeOf(a) - timeOf(b) || a.localeCompare(b));
    const storyId = `story:${[...members].sort()[0]}`;
    const placeVotes = new Map<string, { votes: number; row: GlobalEventPoint }>();
    const domains = new Set<string>();
    const countries = new Set<string>();
    const categories = new Map<string, number>();
    let severity: number | null = null;
    let reports = 0;
    for (const eventId of members) {
      const eventRows = byEvent.get(eventId)!;
      const first = eventRows[0]!;
      reports += Math.max(1, first.candidateIds?.length ?? 1);
      if (first.category) categories.set(first.category, (categories.get(first.category) ?? 0) + 1);
      if (first.severity !== null && (severity === null || first.severity > severity)) severity = first.severity;
      const seenPlaces = new Set<string>();
      for (const row of eventRows) {
        for (const url of [row.locationSource, ...(row.sourceUrls ?? [])]) { const host = hostOf(url); if (host) domains.add(host); }
        if (row.countryCode) countries.add(`${row.countryCodeScheme ?? ""}:${row.countryCode}`);
        const key = `${coordinateKey(row.coordinates)}/${row.locationKind ?? ""}`;
        if (seenPlaces.has(key)) continue;
        seenPlaces.add(key);
        const vote = placeVotes.get(key);
        if (vote) vote.votes += 1; else placeVotes.set(key, { votes: 1, row });
      }
    }
    const rank = (v: { votes: number; row: GlobalEventPoint }) => [v.votes, KIND_RANK[v.row.locationKind ?? ""] ?? 0] as const;
    const better = (x: { votes: number; row: GlobalEventPoint }, y: { votes: number; row: GlobalEventPoint }) => {
      const [xv, xk] = rank(x); const [yv, yk] = rank(y);
      return xv !== yv ? xv > yv : xk !== yk ? xk > yk : coordinateKey(x.row.coordinates) < coordinateKey(y.row.coordinates);
    };
    let best: { votes: number; row: GlobalEventPoint } | null = null;
    for (const vote of placeVotes.values()) if (!best || better(vote, best)) best = vote;
    // 最高票是國家代表點、但有城市／事件點被至少一半同樣多的成員提到 → 改用較精細的地點（國家中心常與事發地無關）。
    if (best && best.row.locationKind === "country_center") {
      let fine: { votes: number; row: GlobalEventPoint } | null = null;
      for (const vote of placeVotes.values()) if (vote.row.locationKind !== "country_center" && (!fine || better(vote, fine))) fine = vote;
      if (fine && fine.votes * 2 >= best.votes) best = fine;
    }
    const firstRow = byEvent.get(members[0]!)![0]!;
    const lastRow = byEvent.get(members[members.length - 1]!)![0]!;
    stories.set(storyId, {
      storyId, memberIds: members, size: members.length, reports, domains: domains.size, countries: countries.size,
      title: firstRow.titleZhTw,
      category: [...categories.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null,
      severity, first: firstRow.validFrom, last: lastRow.validFrom,
      anchor: { coordinates: best!.row.coordinates, name: best!.row.placeName, kind: best!.row.locationKind,
        sourceKind: best!.row.sourceKind ?? null, researchStatus: best!.row.researchStatus ?? null, votes: best!.votes },
    });
    for (const eventId of members) storyOf.set(eventId, storyId);
  }
  return { stories, storyOf };
}

/** 本縮放要畫的故事：低縮放只畫 3 則以上（2 則的故事成員維持一般點）。 */
export function visibleGlobalEventStories(index: GlobalEventStoryIndex, zoom: number): GlobalEventStory[] {
  return [...index.stories.values()].filter((story) => zoom >= GLOBAL_EVENT_STORY_ALL_MIN_ZOOM || story.size >= GLOBAL_EVENT_STORY_LOW_ZOOM_MIN_SIZE);
}

function worldPixel([lng, lat]: readonly number[], zoom: number): [number, number] {
  const scale = 512 * 2 ** zoom;
  const clamped = Math.max(-85.05, Math.min(85.05, lat!));
  const sin = Math.sin((clamped * Math.PI) / 180);
  return [((lng! + 180) / 360) * scale, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale];
}

/**
 * 圈的螢幕避讓（以整數縮放 `layoutZoom` 的世界像素計算；實際縮放 ≥ layoutZoom 時圈只會更分開）：
 * 大的先放在自己的代表地點，之後的若撞到已放的圈或「代表地點上原本的點／數字圈」，就繞著自己的代表地點
 * 找最近的空位。回傳每個故事相對自己代表地點的像素偏移，地理座標不變。
 */
export function packGlobalEventStoryCircles(
  stories: readonly GlobalEventStory[],
  layoutZoom: number,
  reservedAt: ReadonlyMap<string, number>,
): Map<string, [number, number]> {
  const gap = 3;
  const cell = 2 * GLOBAL_EVENT_STORY_RADIUS_MAX + gap;
  const grid = new Map<string, { x: number; y: number; r: number }[]>();
  const cellKey = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const add = (disc: { x: number; y: number; r: number }) => {
    const key = cellKey(disc.x, disc.y);
    const list = grid.get(key) ?? [];
    list.push(disc);
    grid.set(key, list);
  };
  const collides = (x: number, y: number, r: number) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const disc of grid.get(`${cx + dx},${cy + dy}`) ?? []) if (Math.hypot(disc.x - x, disc.y - y) < disc.r + r + gap) return true;
    }
    return false;
  };
  const ordered = [...stories].sort((a, b) => b.size - a.size || a.storyId.localeCompare(b.storyId));
  for (const story of ordered) {
    const reserved = reservedAt.get(coordinateKey(story.anchor.coordinates));
    if (!reserved) continue;
    const [x, y] = worldPixel(story.anchor.coordinates, layoutZoom);
    if (!collides(x, y, 0)) add({ x, y, r: reserved });
  }
  const offsets = new Map<string, [number, number]>();
  for (const story of ordered) {
    const r = globalEventStoryRadius(story.size);
    const [ax, ay] = worldPixel(story.anchor.coordinates, layoutZoom);
    let placed: [number, number] | null = null;
    for (let dist = 0; !placed && dist <= 600; dist += 2) {
      const steps = dist === 0 ? 1 : Math.ceil((2 * Math.PI * dist) / 4);
      for (let s = 0; s < steps; s++) {
        const angle = -Math.PI / 2 + (s / steps) * 2 * Math.PI;
        const x = ax + Math.cos(angle) * dist;
        const y = ay + Math.sin(angle) * dist;
        if (!collides(x, y, r)) { placed = [x, y]; break; }
      }
    }
    // 600px 內都找不到空位（極端密集）：放回代表地點，接受重疊。
    const [px, py] = placed ?? [ax, ay];
    add({ x: px, y: py, r });
    offsets.set(story.storyId, [Math.round(px - ax), Math.round(py - ay)]);
  }
  return offsets;
}

/** 與 layoutGlobalEventPoints 的扇形／數字圈尺寸一致：>6 則數字圈半徑 15；2–6 則扇形半徑 13–24；1 點 ≤9。 */
export function reservedRadiusForPoints(count: number): number {
  return count > 6 ? 17 : count > 2 ? 30 : count === 2 ? 20 : count === 1 ? 10 : 0;
}

/** 標籤位置（em，text-size 11）：在自己位置的圈正下方；被推開的圈往「離開代表地點」的方向放。 */
export function globalEventStoryLabelPlacement(ox: number, oy: number, radius: number): { text_anchor: string; text_offset: [number, number] } {
  const gap = radius + 4;
  if (Math.hypot(ox, oy) < 1) return { text_anchor: "top", text_offset: [0, gap / 11] };
  if (Math.abs(oy) >= Math.abs(ox)) return oy > 0
    ? { text_anchor: "top", text_offset: [ox / 11, (oy + gap) / 11] }
    : { text_anchor: "bottom", text_offset: [ox / 11, (oy - gap) / 11] };
  return ox > 0
    ? { text_anchor: "left", text_offset: [(ox + gap) / 11, oy / 11] }
    : { text_anchor: "right", text_offset: [(ox - gap) / 11, oy / 11] };
}

/** 圈旁標籤：標題取第一個逗號／冒號前，最多 13 字＋「…」。 */
export function globalEventStoryShortTitle(title: string): string {
  const head = [...(title.split(/[，,：:；;（(]/)[0] ?? title)];
  return head.length > 14 ? `${head.slice(0, 13).join("")}…` : head.join("");
}

/**
 * 空心故事圈圖（非 SDF：描邊寬度不隨半徑放大，所以每個半徑各畫一張；pixelRatio 2）。
 * 內部填描邊色 18% 透明，看得出是「一圈收著好幾則」。
 */
export function globalEventStoryRingImage(radius: number, stroke: string, strokeWidth: number, fillAlpha: number): { width: number; height: number; data: Uint8Array } {
  const scale = 2;
  const size = Math.ceil((radius + 3) * 2 * scale);
  const data = new Uint8Array(size * size * 4);
  const hex = stroke.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const outer = radius * scale;
  const inner = (radius - strokeWidth) * scale;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2);
    const edge = Math.max(0, Math.min(1, outer - d + 0.5));
    const ring = Math.max(0, Math.min(1, d - inner + 0.5));
    const offset = (y * size + x) * 4;
    data[offset] = r; data[offset + 1] = g; data[offset + 2] = b;
    data[offset + 3] = Math.round(255 * edge * (ring + (1 - ring) * fillAlpha));
  }
  return { width: size, height: size, data };
}
