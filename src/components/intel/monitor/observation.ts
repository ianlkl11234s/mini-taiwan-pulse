export type Signal = {
  id: string;
  source: string;
  place: string;
  area: string;
  kind: string;
  title: string;
  start: number | null;
  end: number | null;
  received: number;
  revision: number;
  value?: number;
  unit?: string;
  point?: [number, number];
};
export type Sample = {
  time: number;
  place: string;
  holiday: boolean;
  value: number | null;
  valid: boolean;
  received: number;
};
const week = 7 * 86400000;

// Taipei has no clock changes during the replay period. Compare identical slots only.
export function reference(target: Sample, history: Sample[]) {
  const slots = new Map<number, Sample>();
  for (const s of history) {
    const delta = (target.time - s.time) / week;
    if (
      !Number.isInteger(delta) ||
      delta < 1 ||
      delta > 8 ||
      s.place !== target.place ||
      s.holiday !== target.holiday ||
      s.received > target.time
    )
      continue;
    if ((slots.get(s.time)?.received ?? -Infinity) <= s.received) slots.set(s.time, s);
  }
  const values = [...slots.values()]
    .filter((s) => s.valid && Number.isFinite(s.value))
    .map((s) => s.value!)
    .sort((a, b) => a - b);
  if (values.length < 4 || !target.valid || target.received > target.time || !Number.isFinite(target.value))
    return null;
  function q(p: number) {
    const x = (values.length - 1) * p;
    return values[Math.floor(x)]! + (values[Math.ceil(x)]! - values[Math.floor(x)]!) * (x % 1);
  }
  return { median: q(0.5), low: q(0.1), high: q(0.9), count: values.length, delta: target.value! - q(0.5) };
}

export function episodes(values: (number | null)[], threshold: number, required: number) {
  let run = 0,
    active = false;
  return values.map((v) => {
    if (v === null) {
      run = 0;
      return "缺測";
    }
    if (v < threshold) {
      run = 0;
      const was = active;
      active = false;
      return was ? "解除" : "一般";
    }
    run++;
    if (active) return "持續";
    if (run < required) return "待確認";
    active = true;
    return "出現";
  });
}

export function visibleSignals(rows: Signal[], cutoff: number) {
  const byId = new Map<string, Signal>();
  for (const s of rows) {
    if (s.received > cutoff || (s.start !== null && s.start > cutoff)) continue;
    const key = JSON.stringify([s.source, s.id]);
    const prev = byId.get(key);
    if (!prev || prev.revision < s.revision || (prev.revision === s.revision && prev.received < s.received))
      byId.set(key, s);
  }
  return [...byId.values()].sort((a, b) => (a.start ?? a.received) - (b.start ?? b.received));
}

export function related(a: Signal, b: Signal) {
  return (
    a.source !== b.source &&
    a.area !== "" &&
    a.area === b.area &&
    a.kind === b.kind &&
    a.start !== null &&
    b.start !== null &&
    a.end !== null &&
    b.end !== null &&
    Math.max(a.start, b.start) <= Math.min(a.end, b.end)
  );
}

/** Explicit county, bulletin topic and overlapping publication window are all required.
 * This is a candidate link, never a claim that two records describe the same incident. */
export function matchesBulletin(
  alert: { term: string; area_desc: string; sent_ts: number; expires_ts: number },
  news: { title: string; county?: string; published_ts: number; scope?: "global"; source: string | null },
) {
  if (
    news.scope === "global" ||
    news.source === "合成案例" ||
    !news.county ||
    !alert.area_desc ||
    !alert.term ||
    alert.term.length < 2
  )
    return false;
  if (!(alert.sent_ts > 0 && alert.sent_ts <= news.published_ts && news.published_ts < alert.expires_ts))
    return false;
  const norm = (s: string) => s.replace(/台/g, "臺").trim();
  const county = norm(news.county);
  return (
    /[縣市]$/.test(county) &&
    norm(alert.area_desc).includes(county) &&
    norm(news.title).includes(norm(alert.term))
  );
}

// Experimental reading order only. The loader maps unclassified severity to level 1.
export function reviewScore(a: { severity: number; sent_ts: number; expires_ts: number }, now: number) {
  const age = now - a.sent_ts * 1000;
  if (
    !Number.isInteger(a.severity) ||
    a.severity < 1 ||
    a.severity > 4 ||
    !(a.sent_ts > 0) ||
    !Number.isFinite(age) ||
    age < 0 ||
    !(a.expires_ts * 1000 > now)
  )
    return null;
  const level = a.severity * 20;
  const recent = age < 3600000 ? 20 : age < 21600000 ? 10 : 0;
  return { level, recent, total: level + recent };
}
