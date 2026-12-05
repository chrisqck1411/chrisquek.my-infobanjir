import type { Thresholds } from "./types.js";

export type ChartThresholds = Pick<Thresholds, "alert" | "warning" | "danger">;

export interface ChartScale {
  min: number;
  max: number;
  /** Y-axis tick values, evenly spaced on a round step. */
  ticks: number[];
  /** Decimals needed so that no two tick labels read the same. */
  decimals: number;
  /** Thresholds close enough to the data to be drawn as lines. */
  lines: { key: "alert" | "warning" | "danger"; value: number }[];
}

const NICE_STEPS = [1, 2, 5];

/** Narrowest y range shown, so sensor noise on a steady level reads as flat. */
const MIN_RANGE = 0.5;

/** Smallest "round" step (1, 2, 5 × 10^n) that is at least `raw`. */
function niceStep(raw: number): number {
  const exp = Math.floor(Math.log10(raw));
  const base = 10 ** exp;
  for (const m of NICE_STEPS) {
    if (m * base >= raw - 1e-12) return m * base;
  }
  return 10 * base;
}

function decimalsFor(step: number): number {
  for (let d = 0; d <= 4; d++) {
    const scaled = step * 10 ** d;
    if (Math.abs(scaled - Math.round(scaled)) < 1e-9) return d;
  }
  return 4;
}

/**
 * Y scale for the level chart. The range always covers the data and any
 * threshold within three data-spans of it, so the distance to the next
 * warning level stays visible without flattening the line when the
 * thresholds are far away, and is never narrower than half a metre. Ticks sit on a round step and carry as many
 * decimals as that step needs, so labels never repeat.
 */
export function chartScale(
  levels: (number | null)[],
  thresholds: ChartThresholds,
  targetTicks = 5,
): ChartScale | null {
  const data = levels.filter((v): v is number => v !== null && Number.isFinite(v));
  if (data.length === 0) return null;

  const dMin = Math.min(...data);
  const dMax = Math.max(...data);
  const reach = Math.max(dMax - dMin, 0.2) * 3;

  const lines = (["alert", "warning", "danger"] as const)
    .flatMap((key) => {
      const value = thresholds[key];
      return value !== null && value >= dMin - reach && value <= dMax + reach
        ? [{ key, value }]
        : [];
    });

  const lo = Math.min(dMin, ...lines.map((l) => l.value));
  const hi = Math.max(dMax, ...lines.map((l) => l.value));
  const pad = (hi - lo) * 0.1;
  let min = lo - pad;
  let max = hi + pad;
  if (max - min < MIN_RANGE) {
    const mid = (min + max) / 2;
    min = mid - MIN_RANGE / 2;
    max = mid + MIN_RANGE / 2;
  }

  const step = niceStep((max - min) / targetTicks);
  const decimals = decimalsFor(step);
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + 1e-9; v += step) {
    ticks.push(Number(v.toFixed(decimals)));
  }

  return { min, max, ticks, decimals, lines };
}

/**
 * Change between the oldest and newest reading, with the hours the
 * window actually covers. Null when fewer than two readings exist.
 */
export function levelChange(
  timestamps: number[],
  levels: (number | null)[],
): { delta: number; hours: number } | null {
  let first = -1;
  let last = -1;
  levels.forEach((v, i) => {
    if (v === null) return;
    if (first === -1) first = i;
    last = i;
  });
  if (first === -1 || first === last) return null;
  return {
    delta: (levels[last] as number) - (levels[first] as number),
    hours: Math.round((timestamps[last]! - timestamps[first]!) / 3600),
  };
}

const MONTHS_BM = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];

/**
 * X-axis labels in Malaysia time, 24-hour: "09:00", with the date
 * ("09:00\n5 Dis") on the first tick and whenever the day changes.
 */
export function chartMytLabels(unixSeconds: number[]): string[] {
  const p = (n: number) => String(n).padStart(2, "0");
  let prevDay = "";
  return unixSeconds.map((ts) => {
    const d = new Date((ts + 8 * 3600) * 1000);
    const day = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    const time = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
    const label = day === prevDay ? time : `${time}\n${d.getUTCDate()} ${MONTHS_BM[d.getUTCMonth()]}`;
    prevDay = day;
    return label;
  });
}
