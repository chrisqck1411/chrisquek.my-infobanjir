import { describe, expect, it } from "vitest";
import { computeStatus, levelPercent } from "../src/status.js";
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

describe("levelPercent", () => {
  it("scales the level against the danger threshold", () => {
    expect(levelPercent(4.5, 9)).toBe(50);
    expect(levelPercent(9, 9)).toBe(100);
    expect(levelPercent(18, 9)).toBe(100);
  });

  it("clamps to a visible minimum", () => {
    expect(levelPercent(0, 9)).toBe(2);
    expect(levelPercent(-1, 9)).toBe(2);
  });

  it("returns null when inputs are missing or danger is zero", () => {
    expect(levelPercent(null, 9)).toBeNull();
    expect(levelPercent(5, null)).toBeNull();
    expect(levelPercent(5, 0)).toBeNull();
  });
});
