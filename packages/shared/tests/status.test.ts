import { describe, expect, it } from "vitest";
import { computeStatus, gaugePercent } from "../src/status.js";
import type { Thresholds } from "../src/types.js";

const t = (alert: number, warning: number, danger: number): Thresholds => ({
  normal: alert - 1,
  alert,
  warning,
  danger,
});

describe("computeStatus", () => {
  it("returns no_data when level is null", () => {
    expect(computeStatus(null, t(1, 2, 3))).toBe("no_data");
  });

  it("returns no_data when any status threshold is null", () => {
    expect(computeStatus(1, { normal: 0, alert: null, warning: 2, danger: 3 })).toBe("no_data");
    expect(computeStatus(1, { normal: 0, alert: 1, warning: null, danger: 3 })).toBe("no_data");
    expect(computeStatus(1, { normal: 0, alert: 1, warning: 2, danger: null })).toBe("no_data");
  });

  it("returns normal below the alert threshold", () => {
    expect(computeStatus(0.99, t(1, 2, 3))).toBe("normal");
  });

  it("counts equality with a threshold as that status", () => {
    expect(computeStatus(1, t(1, 2, 3))).toBe("alert");
    expect(computeStatus(2, t(1, 2, 3))).toBe("warning");
    expect(computeStatus(3, t(1, 2, 3))).toBe("danger");
  });

  it("escalates in order", () => {
    expect(computeStatus(1.5, t(1, 2, 3))).toBe("alert");
    expect(computeStatus(2.5, t(1, 2, 3))).toBe("warning");
    expect(computeStatus(99, t(1, 2, 3))).toBe("danger");
  });

  it("handles negative thresholds and levels", () => {
    // Real station: Sg. Klang di Jalan Meranti — Alert -0.42.
    const th: Thresholds = { normal: -1, alert: -0.42, warning: 1.5, danger: 1.7 };
    expect(computeStatus(0.15, th)).toBe("alert");
    expect(computeStatus(-0.5, th)).toBe("normal");
    expect(computeStatus(1.7, th)).toBe("danger");
  });

  it("ignores the normal reference column", () => {
    // Level above the "Normal" reference but below alert is still normal.
    const th: Thresholds = { normal: 5, alert: 7, warning: 8, danger: 9 };
    expect(computeStatus(6.5, th)).toBe("normal");
  });
});

describe("gaugePercent", () => {
  const th = { alert: 5, warning: 6, danger: 7 };

  it("scales the normal zone from zero to the Waspada threshold", () => {
    expect(gaugePercent(2.5, th)).toBe(35);
    expect(gaugePercent(0, th)).toBe(2);
    expect(gaugePercent(-1, th)).toBe(2);
  });

  it("places each threshold at the start of its zone", () => {
    expect(gaugePercent(5, th)).toBe(70);
    expect(gaugePercent(6, th)).toBe(80);
    expect(gaugePercent(7, th)).toBe(90);
  });

  it("interpolates inside the Waspada and Amaran zones", () => {
    expect(gaugePercent(5.5, th)).toBe(75);
    expect(gaugePercent(6.5, th)).toBe(85);
  });

  it("saturates at 100 one span above the danger threshold", () => {
    expect(gaugePercent(7.5, th)).toBe(95);
    expect(gaugePercent(8, th)).toBe(100);
    expect(gaugePercent(20, th)).toBe(100);
  });

  it("keeps the marker in the zone that matches computeStatus", () => {
    const thresholds = { normal: 4, ...th };
    for (const level of [0.5, 4.9, 5, 5.9, 6, 6.9, 7, 9]) {
      const pct = gaugePercent(level, th) as number;
      const status = computeStatus(level, thresholds);
      const zone = pct < 70 ? "normal" : pct < 80 ? "alert" : pct < 90 ? "warning" : "danger";
      expect(zone).toBe(status);
    }
  });

  it("returns null when the level or a threshold is missing", () => {
    expect(gaugePercent(null, th)).toBeNull();
    expect(gaugePercent(5, { ...th, alert: null })).toBeNull();
    expect(gaugePercent(5, { ...th, warning: null })).toBeNull();
    expect(gaugePercent(5, { ...th, danger: null })).toBeNull();
  });

  it("handles a non-positive Waspada threshold without dividing by zero", () => {
    expect(gaugePercent(-2, { alert: 0, warning: 1, danger: 2 })).toBe(2);
  });
});
