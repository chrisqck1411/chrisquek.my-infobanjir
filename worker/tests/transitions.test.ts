import { describe, expect, it } from "vitest";
import { station, statusMap } from "./helpers.js";
import {
  computeTransitions,
  effectiveStatus,
  shouldNotifyTelegram,
  STALE_AFTER_MS,
} from "../src/transitions.js";

const NOW = Date.parse("2026-12-05T02:00:00+08:00");

describe("effectiveStatus", () => {
  it("passes through the parsed status when fresh", () => {
    const s = station({ status: "warning" });
    expect(effectiveStatus(s, NOW)).toBe("warning");
  });

  it("returns no_data when the reading has no timestamp", () => {
    const s = station({ lastUpdated: null });
    expect(effectiveStatus(s, NOW)).toBe("no_data");
  });

  it("returns no_data when older than 60 minutes", () => {
    const s = station({ lastUpdated: new Date(NOW - STALE_AFTER_MS - 1) });
    expect(effectiveStatus(s, NOW)).toBe("no_data");
  });

  it("keeps status exactly at the 60-minute boundary", () => {
    const s = station({ status: "danger", lastUpdated: new Date(NOW - STALE_AFTER_MS) });
    expect(effectiveStatus(s, NOW)).toBe("danger");
  });
});

describe("computeTransitions", () => {
  it("reports every status change", () => {
    const stations = [
      station({ key: "KEL:a", status: "warning" }),
      station({ key: "KEL:b", status: "normal" }),
    ];
    const previous = statusMap([
      ["KEL:a", "normal"],
      ["KEL:b", "normal"],
    ]);
    const t = computeTransitions(stations, previous, NOW);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ from: "normal", to: "warning" });
  });

  it("records first sighting of a non-normal station as from no_data", () => {
    const stations = [station({ key: "KEL:new", status: "danger" })];
    const t = computeTransitions(stations, statusMap([]), NOW);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ from: "no_data", to: "danger" });
  });

  it("produces no event for a first-sighting normal station", () => {
    const stations = [station({ key: "KEL:new", status: "normal" })];
    expect(computeTransitions(stations, statusMap([]), NOW)).toHaveLength(0);
  });

  it("applies staleness before diffing", () => {
    // Freshly normal in the parse, but reading is 2 hours old -> no_data.
    const stale = station({
      key: "KEL:stale",
      status: "warning",
      lastUpdated: new Date(NOW - 2 * STALE_AFTER_MS),
    });
    const t = computeTransitions([stale], statusMap([["KEL:stale", "warning"]]), NOW);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ from: "warning", to: "no_data" });
  });
});

describe("shouldNotifyTelegram", () => {
  it("notifies entering warning and danger", () => {
    expect(shouldNotifyTelegram("normal", "warning")).toBe(true);
    expect(shouldNotifyTelegram("normal", "danger")).toBe(true);
    expect(shouldNotifyTelegram("no_data", "danger")).toBe(true);
  });

  it("notifies escalation warning -> danger", () => {
    expect(shouldNotifyTelegram("warning", "danger")).toBe(true);
  });

  it("notifies resolve back to normal", () => {
    expect(shouldNotifyTelegram("warning", "normal")).toBe(true);
    expect(shouldNotifyTelegram("danger", "normal")).toBe(true);
  });

  it("stays silent for alert level and de-escalation above normal", () => {
    expect(shouldNotifyTelegram("normal", "alert")).toBe(false);
    expect(shouldNotifyTelegram("danger", "warning")).toBe(false);
    expect(shouldNotifyTelegram("normal", "no_data")).toBe(false);
    expect(shouldNotifyTelegram("warning", "warning")).toBe(false);
  });
});
