/**
 * 長期時間條的狀態（規範：docs/features/longterm-time/STANDARD.md §2）。
 * 外部 store（useSyncExternalStore），不進 App React state：拖選、播放每一期只通知訂閱者，整個 App 不重繪。
 * 與即時時間軸的 timeStore 完全分開，本檔不讀也不寫 timeStore。
 *
 * - 選取：每層一個期別區間（含兩端），預設最新一期。
 * - 播放：逐期跳、不漸變；1× 每期 1 秒；播到最後一期停住，在最後一期按播放從頭開始。
 * - 「最後打開」：模組層訂閱 layerVisibilityStore（一直掛著，不受即時／歷史模式切換影響），
 *   決定時間條與即時時間軸誰在前。
 * - 可展開成當天（STANDARD.md §5，只有宣告 `intraday` 的每日數值圖層會用到）：
 *   `expanded` 記哪幾層展開中；當天的時刻（格子索引）放在另一組訂閱（slot），
 *   播放時每格只通知時刻的訂閱者，時間條外框與 App 不跟著每格重繪。
 */
import { useSyncExternalStore } from "react";
import { layerVisibilityStore } from "./layerVisibilityStore";
import { LIVE_TIMELINE_KEYS, LONG_TERM_BAR_KEYS, longTermSpecOf } from "../data/longTermLayers";
import { LONG_TERM_DEFAULT_SPEED, LONG_TERM_MS_PER_PERIOD_AT_1X, intradayMsPerSlot, longTermPeriods, type LongTermPeriod, type LongTermPlaySpeed } from "../lib/longTermTime";

export type LongTermRange = readonly [number, number];

export interface LongTermBarState {
  /** 各層選取的期別區間；沒寫＝最新一期 */
  selection: Readonly<Record<string, LongTermRange>>;
  playing: boolean;
  speed: LongTermPlaySpeed;
  /** 各追蹤圖層最近一次打開的順序號（越大越晚） */
  openedAt: Readonly<Record<string, number>>;
  /** 使用者點 chip 指定的時間軸；null＝依最後打開的圖層 */
  pinned: "longTerm" | "live" | null;
  /** 可展開成當天：展開中的圖層（沒寫＝每日長條） */
  expanded: Readonly<Record<string, boolean>>;
}

let state: LongTermBarState = { selection: {}, playing: false, speed: LONG_TERM_DEFAULT_SPEED, openedAt: {}, pinned: null, expanded: {} };
const listeners = new Set<() => void>();
function emit(next: LongTermBarState) {
  state = next;
  listeners.forEach((fn) => fn());
}

// ── 期別（依 manifest 產生，同一頁面內不變） ──
const periodCache = new Map<string, LongTermPeriod[]>();
export function periodsOf(key: string): LongTermPeriod[] {
  let p = periodCache.get(key);
  if (!p) {
    const spec = longTermSpecOf(key);
    p = spec ? longTermPeriods(spec.coverage, spec.granularity) : [];
    periodCache.set(key, p);
  }
  return p;
}

export function selectionOf(s: LongTermBarState, key: string): LongTermRange {
  const sel = s.selection[key];
  if (sel) return sel;
  const last = Math.max(0, periodsOf(key).length - 1);
  return [last, last];
}

// ── 當天時刻（可展開成當天；與主狀態分開訂閱） ──
/** 各層當天的格子索引；沒寫／null＝「這天最後一個有資料的格子」（由圖層自己解讀） */
const slots = new Map<string, number | null>();
const slotListeners = new Set<() => void>();
function emitSlot(key: string, slot: number | null) {
  if (slots.get(key) === slot) return;
  slots.set(key, slot);
  slotListeners.forEach((fn) => fn());
}
export function getLongTermSlot(key: string): number | null {
  return slots.get(key) ?? null;
}
export function subscribeLongTermSlot(fn: () => void): () => void {
  slotListeners.add(fn);
  return () => { slotListeners.delete(fn); };
}
/** 只訂閱某層的當天時刻 */
export function useLongTermSlot(key: string): number | null {
  const get = () => getLongTermSlot(key);
  return useSyncExternalStore(subscribeLongTermSlot, get, get);
}

// ── 兩個以上「可展開成當天」的圖層同開：跟著帶頭的圖層（站主 2026-12-03，FWY-5） ──
// 一次只有一條時間條（帶頭＝開著的、最後打開的那層，同 resolveLongTermView 的 barKey 規則）。
// 其他層不改自己的選取，而是讀帶頭層「解出來的」日期與當天第幾分鐘，換算成自己的格：floor(分鐘 ÷ 自己的格長)。
// 帶頭層的日期沒有檔＝跟隨層畫「沒有資料」，不找最近的一天。帶頭層關掉後，跟隨層回到自己的選取。
export interface IntradayMoment { date: string; minute: number }
const momentGetters = new Map<string, () => IntradayMoment | null>();
/** 各「可展開成當天」圖層登記：不經 React 回傳自己目前解出的日期與當天分鐘（還解不出回 null） */
export function registerIntradayMoment(key: string, get: () => IntradayMoment | null): void {
  momentGetters.set(key, get);
}
const isVisible = (k: string) => !!layerVisibilityStore.getVisibility(k as Parameters<typeof layerVisibilityStore.getVisibility>[0]);
/** 帶頭的圖層：已登記、開著、最後打開 */
export function intradayLeadKey(): string | null {
  let best: string | null = null;
  let bestOrder = -1;
  for (const k of momentGetters.keys()) {
    if (!isVisible(k)) continue;
    const o = state.openedAt[k] ?? 0;
    if (o > bestOrder) { best = k; bestOrder = o; }
  }
  return best;
}
/** 跟隨層讀帶頭層的時刻；自己帶頭、或帶頭層還解不出時回 null（用自己的選取） */
export function intradayLeadMoment(self: string): IntradayMoment | null {
  const lead = intradayLeadKey();
  return lead && lead !== self ? momentGetters.get(lead)?.() ?? null : null;
}
let lastLead: string | null = null;
let lastMoment = "";
/**
 * 帶頭層自己的資料載入後（index、當天檔）解出的時刻可能改變，但沒有經過本 store：
 * 由該層呼叫，時刻真的變了才通知跟隨層（兩組訂閱都通知）。
 */
export function notifyIntradayMoment(): void {
  const lead = intradayLeadKey();
  const m = lead ? momentGetters.get(lead)?.() ?? null : null;
  const sig = `${lead}|${m?.date}|${m?.minute}`;
  if (sig === lastMoment && lead === lastLead) return;
  lastLead = lead;
  lastMoment = sig;
  emit({ ...state });
  slotListeners.forEach((fn) => fn());
}

/** 這層是否有明確選過期別（可展開成當天的圖層，沒選過時由圖層決定「最新一天」） */
export function hasLongTermSelection(s: LongTermBarState, key: string): boolean {
  return !!s.selection[key];
}

// ── 播放 ──
let playingKey: string | null = null;
/** 展開成當天播放時的參數；null＝逐期播放 */
let intradayPlay: { slotMinutes: number; lastSlot: number } | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}
function startTimer() {
  stopTimer();
  const key = playingKey;
  if (!key) return;
  if (intradayPlay) {
    const { slotMinutes, lastSlot } = intradayPlay;
    timer = setInterval(() => {
      const next = Math.min((getLongTermSlot(key) ?? 0) + 1, lastSlot);
      emitSlot(key, next);
      if (next >= lastSlot) {
        stopTimer(); playingKey = null; intradayPlay = null;
        emit({ ...state, playing: false });
      }
    }, intradayMsPerSlot(slotMinutes, state.speed));
    return;
  }
  timer = setInterval(() => {
    const n = periodsOf(key).length;
    const [cur] = selectionOf(state, key);
    const next = Math.min(cur + 1, n - 1);
    const done = next >= n - 1;
    emit({ ...state, selection: { ...state.selection, [key]: [next, next] }, playing: done ? false : state.playing });
    if (done) { stopTimer(); playingKey = null; }
  }, LONG_TERM_MS_PER_PERIOD_AT_1X / state.speed);
}
function stopPlaying() {
  stopTimer(); playingKey = null; intradayPlay = null;
}

export const longTermBarStore = {
  getSnapshot: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
  /** 拖選、點長條、「最新一期」：停止播放並設定選取 */
  select(key: string, range: LongTermRange) {
    const n = periodsOf(key).length;
    const a = Math.max(0, Math.min(n - 1, Math.min(range[0], range[1])));
    const b = Math.max(0, Math.min(n - 1, Math.max(range[0], range[1])));
    const cur = selectionOf(state, key);
    if (!state.playing && cur[0] === a && cur[1] === b) return;
    stopPlaying();
    emit({ ...state, playing: false, selection: { ...state.selection, [key]: [a, b] } });
  },
  selectLatest(key: string) {
    const last = Math.max(0, periodsOf(key).length - 1);
    longTermBarStore.select(key, [last, last]);
  },
  /** 從選取的第一期開始逐期播放；已在最後一期則從頭播 */
  play(key: string) {
    const n = periodsOf(key).length;
    if (n < 2) return;
    const [a] = selectionOf(state, key);
    const startAt = a >= n - 1 ? 0 : a;
    stopPlaying();
    playingKey = key;
    emit({ ...state, playing: true, selection: { ...state.selection, [key]: [startAt, startAt] } });
    startTimer();
  },
  /** 可展開成當天：展開某一天（停止播放）；slot null＝那天最後一個有資料的格子 */
  expandDay(key: string, period: number, slot: number | null = null) {
    const n = periodsOf(key).length;
    const i = Math.max(0, Math.min(n - 1, period));
    stopPlaying();
    emitSlot(key, slot);
    emit({ ...state, playing: false, selection: { ...state.selection, [key]: [i, i] }, expanded: { ...state.expanded, [key]: true } });
  },
  /** 回每日長條（保留選的那天與時刻，地圖不跳） */
  collapseDay(key: string) {
    stopPlaying();
    if (!state.expanded[key] && !state.playing) return;
    const expanded = { ...state.expanded };
    delete expanded[key];
    emit({ ...state, playing: false, expanded });
  },
  /** 拖動或鍵盤選當天時刻（停止播放） */
  setSlot(key: string, slot: number) {
    if (state.playing) { stopPlaying(); emit({ ...state, playing: false }); }
    emitSlot(key, slot);
  },
  /**
   * 展開成當天時播放：從目前時刻逐格跳，播到 lastSlot（當天最後一個有資料的格子）停住，不跳到隔天；
   * 已在最後一格則從 0 開始。1× 每秒 30 分鐘（intradayMsPerSlot）。
   */
  playIntraday(key: string, slotMinutes: number, lastSlot: number) {
    if (lastSlot < 1) return;
    const cur = getLongTermSlot(key);
    stopPlaying();
    emitSlot(key, cur == null || cur >= lastSlot ? 0 : cur);
    playingKey = key;
    intradayPlay = { slotMinutes, lastSlot };
    emit({ ...state, playing: true });
    startTimer();
  },
  /** 目前顯示的時間條是 key：正在播的若是別的圖層（切換使用中的長期圖層）就停掉，免得新時間條的 Pause 控制到別層的計時器 */
  pauseIfNotOwnedBy(key: string | null) {
    if (state.playing && playingKey !== key) longTermBarStore.pause();
  },
  pause() {
    stopPlaying();
    if (state.playing) emit({ ...state, playing: false });
  },
  setSpeed(speed: LongTermPlaySpeed) {
    if (speed === state.speed) return;
    emit({ ...state, speed });
    if (state.playing) startTimer();
  },
  pin(which: "longTerm" | "live") {
    if (which === "live") stopPlaying();
    emit({ ...state, pinned: which, playing: which === "live" ? false : state.playing });
  },
  /** 測試用 */
  reset() {
    stopPlaying(); seq = 0; prevOn = null; trackingPaused = false; lastLead = null; lastMoment = "";
    slots.clear();
    emit({ selection: {}, playing: false, speed: LONG_TERM_DEFAULT_SPEED, openedAt: {}, pinned: null, expanded: {} });
  },
};

// ── 「最後打開」追蹤 ──
const TRACKED: readonly string[] = [...LONG_TERM_BAR_KEYS, ...LIVE_TIMELINE_KEYS];
let seq = 0;
let prevOn: Set<string> | null = null;

/**
 * 依開關變化記錄打開順序。
 * - 一次只打開一層（使用者操作）：記為最新，清掉 chip 的手動指定。
 * - 同一批打開多層（離開歷史模式還原、會員場景還原）：視為還原，依原本的先後重新編號、
 *   沒記錄過的排在前面（以 manifest 順序），不清手動指定。這樣來回切模式後時間軸不會翻面。
 */
export function trackOpened(isOn: (key: string) => boolean): void {
  if (trackingPaused) return;
  const nowOn = new Set(TRACKED.filter(isOn));
  const opened = [...nowOn].filter((k) => !prevOn?.has(k));
  prevOn = nowOn;
  if (opened.length === 0) return;
  const order = (k: string) => state.openedAt[k] ?? 0;
  opened.sort((x, y) => order(x) - order(y) || TRACKED.indexOf(x) - TRACKED.indexOf(y));
  const openedAt = { ...state.openedAt };
  for (const k of opened) openedAt[k] = ++seq;
  emit({ ...state, openedAt, pinned: opened.length === 1 ? null : state.pinned });
}

const readVisibility = () => {
  trackOpened(isVisible);
  // 開關圖層可能換了帶頭層（例如關掉帶頭層）：跟隨層要重讀時刻
  if (intradayLeadKey() !== lastLead) notifyIntradayMoment();
};

/**
 * 暫停／恢復「最後打開」追蹤（時間條所在的即時時間軸卸載＝進歷史模式時暫停）。
 * 歷史模式會先全關、離開時再整包還原；暫停期間凍結比較基準，恢復時延到同一輪的還原寫完之後
 * （setTimeout 0）才比對，所以來回切模式不會把還原的圖層當成「剛打開」。
 */
let trackingPaused = false;
let resumeTimer: ReturnType<typeof setTimeout> | null = null;
export function setLongTermTrackingPaused(paused: boolean): void {
  if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
  if (paused) { trackingPaused = true; return; }
  resumeTimer = setTimeout(() => {
    resumeTimer = null;
    trackingPaused = false;
    readVisibility();
  }, 0);
}

if (typeof window !== "undefined") {
  readVisibility();
  layerVisibilityStore.subscribe(readVisibility);
}

export function useLongTermBarState(): LongTermBarState {
  return useSyncExternalStore(longTermBarStore.subscribe, longTermBarStore.getSnapshot, longTermBarStore.getSnapshot);
}

/** 只訂閱某層的選取（播放時只有這層的消費者重繪） */
export function useLongTermSelection(key: string): LongTermRange {
  const get = () => selectionOf(state, key);
  // selectionOf 對同一層回傳同一個陣列參照（state.selection[key]）；預設值每次新建，故先快取
  return useSyncExternalStore(longTermBarStore.subscribe, () => stableSel(key, get()), () => stableSel(key, get()));
}
const selCache = new Map<string, LongTermRange>();
function stableSel(key: string, r: LongTermRange): LongTermRange {
  const prev = selCache.get(key);
  if (prev && prev[0] === r[0] && prev[1] === r[1]) return prev;
  selCache.set(key, r);
  return r;
}
