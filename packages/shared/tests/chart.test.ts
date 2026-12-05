import { describe, expect, it } from "vitest";
import { chartMytLabels, chartScale, levelChange } from "../src/chart.js";

const th = { alert: 7, warning: 8, danger: 9 };

describe("chartScale", () => {
  it("returns null without data", () => {
    expect(chartScale([], th)).toBeNull();
    expect(chartScale([null, null], th)).toBeNull();
  });

  it("covers the data and nearby thresholds", () => {
    const s = chartScale([8.5, 8.6, 8.76, 8.7], th)!;
    // Waspada (7 m) is further than three data spans away, so it is left out.
    expect(s.lines.map((l) => l.key)).toEqual(["warning", "danger"]);
    expect(s.min).toBeLessThan(8);
    expect(s.max).toBeGreaterThan(9);
  });

  it("leaves out thresholds far from the data", () => {
    const s = chartScale([0.7, 0.75, 0.8], { alert: 3, warning: 4, danger: 5 })!;
    expect(s.lines).toEqual([]);
    expect(s.max).toBeLessThan(1.2);
  });

  it("skips null thresholds", () => {
    const s = chartScale([8.5, 8.6], { alert: null, warning: 8, danger: null })!;
    expect(s.lines.map((l) => l.key)).toEqual(["warning"]);
  });

  it("never produces repeated tick labels", () => {
    const cases: (number | null)[][] = [
      [8.5, 8.76],
      [8.5, 8.52],
      [0.7, 0.8],
      [82.85, 82.93, 82.9],
      [611, 611.02],
      [14.02, 14.02],
      [3, null, 30],
    ];
    for (const levels of cases) {
      const s = chartScale(levels, th)!;
      const labels = s.ticks.map((v) => v.toFixed(s.decimals));
      expect(new Set(labels).size).toBe(labels.length);
      expect(s.ticks.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("keeps ticks inside the range and on a round step", () => {
    const s = chartScale([8.5, 8.76], th)!;
    for (const v of s.ticks) {
      expect(v).toBeGreaterThanOrEqual(s.min - 1e-9);
      expect(v).toBeLessThanOrEqual(s.max + 1e-9);
    }
    expect(s.ticks).toEqual([8, 8.5, 9]);
  });

  it("never zooms in below half a metre, so a steady level looks steady", () => {
    const s = chartScale([14.02, 14.02, 14.02], { alert: 17, warning: 17.4, danger: 17.7 })!;
    expect(s.max - s.min).toBeGreaterThanOrEqual(0.5 - 1e-9);
    expect(s.min).toBeLessThan(14.02);
    expect(s.max).toBeGreaterThan(14.02);
    const labels = s.ticks.map((v) => v.toFixed(s.decimals));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("copes with perfectly flat data", () => {
    const s = chartScale([5, 5, 5], { alert: null, warning: null, danger: null })!;
    expect(s.max).toBeGreaterThan(s.min);
    expect(s.ticks.length).toBeGreaterThanOrEqual(2);
  });
});

describe("levelChange", () => {
  it("compares oldest and newest reading and reports the window", () => {
    expect(levelChange([0, 43200, 86400], [8.7, 8.6, 8.5])).toEqual({
      delta: expect.closeTo(-0.2, 5),
      hours: 24,
    });
  });

  it("ignores null readings at the ends", () => {
    expect(levelChange([0, 3600, 7200, 10800], [null, 5, 6, null])).toEqual({
      delta: 1,
      hours: 1,
    });
  });

  it("returns null with fewer than two readings", () => {
    expect(levelChange([0], [5])).toBeNull();
    expect(levelChange([0, 1], [null, 5])).toBeNull();
    expect(levelChange([], [])).toBeNull();
  });
});

describe("chartMytLabels", () => {
  it("formats 24-hour Malaysia time and adds the date on the first tick", () => {
    // 2026-12-05 01:00Z = 09:00 MYT
    const t = Date.UTC(2026, 11, 5, 1, 0) / 1000;
    expect(chartMytLabels([t, t + 3600])).toEqual(["09:00\n5 Dis", "10:00"]);
  });

  it("adds the date again when the Malaysia day changes", () => {
    const t = Date.UTC(2026, 11, 5, 15, 0) / 1000; // 23:00 MYT
    expect(chartMytLabels([t, t + 3600, t + 7200])).toEqual([
      "23:00\n5 Dis",
      "00:00\n6 Dis",
      "01:00",
    ]);
  });
});
