import { describe, expect, it } from "vitest";
import { attentionNote, formatMytShort, mineSubtitle, unsubscribedNotice } from "../src/labels.js";

describe("formatMytShort", () => {
  const now = new Date("2026-12-05T10:30:00Z"); // 18:30 MYT, 5 Dec

  it("shows only the time for today in Malaysia time", () => {
    expect(formatMytShort(new Date("2026-12-05T09:15:00Z"), now)).toBe("17:15");
  });

  it("shows day, month and time for other days", () => {
    expect(formatMytShort(new Date("2026-12-04T15:45:00Z"), now)).toBe("4 Dis, 23:45");
  });

  it("uses the Malaysia date, not the UTC date", () => {
    // 5 Dec 00:10 MYT is still 4 Dec in UTC
    expect(formatMytShort(new Date("2026-12-04T16:10:00Z"), now)).toBe("00:10");
  });
});

describe("attentionNote", () => {
  it("reports the remaining distance to Bahaya for Amaran", () => {
    expect(attentionNote("warning", 8.5, 9)).toBe("0.50 m lagi ke paras Bahaya");
  });

  it("never reports a negative distance", () => {
    expect(attentionNote("warning", 9.2, 9)).toBe("0.00 m lagi ke paras Bahaya");
  });

  it("reports that Waspada and Bahaya were passed", () => {
    expect(attentionNote("alert", 7.8, 9)).toBe("Telah melepasi paras Waspada");
    expect(attentionNote("danger", 9.5, 9)).toBe("Telah melepasi paras Bahaya");
  });

  it("returns null for normal and no-data stations", () => {
    expect(attentionNote("normal", 1, 9)).toBeNull();
    expect(attentionNote("no_data", null, null)).toBeNull();
  });
});

describe("mineSubtitle", () => {
  it("counts subscribed stations and those needing attention", () => {
    expect(mineSubtitle(4, 35, 1)).toBe(
      "Anda melanggan 4 daripada 35 stesen. 1 stesen perlu diberi perhatian.",
    );
  });

  it("says so when nothing needs attention", () => {
    expect(mineSubtitle(4, 35, 0)).toBe(
      "Anda melanggan 4 daripada 35 stesen. Tiada stesen langganan anda yang perlu diberi perhatian.",
    );
  });
});

describe("unsubscribedNotice", () => {
  it("returns null when every station needing attention is subscribed", () => {
    expect(unsubscribedNotice([])).toBeNull();
  });

  it("names the status and station for a single one", () => {
    expect(unsubscribedNotice([{ name: "Sg. Golok di Rantau Panjang (F1)", status: "alert" }])).toEqual([
      "1 stesen lain di Kelantan berstatus Waspada",
      "Sg. Golok di Rantau Panjang (F1). Anda tidak melanggannya.",
    ]);
  });

  it("lists two names and counts the rest", () => {
    const o = (name: string) => ({ name, status: "warning" as const });
    expect(unsubscribedNotice([o("A"), o("B")])).toEqual([
      "2 stesen lain di Kelantan perlu diberi perhatian",
      "A, B. Anda tidak melanggannya.",
    ]);
    expect(unsubscribedNotice([o("A"), o("B"), o("C"), o("D")])![1]).toBe(
      "A, B dan 2 lagi. Anda tidak melanggannya.",
    );
  });
});
