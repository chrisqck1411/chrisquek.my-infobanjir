import { describe, expect, it } from "vitest";
import { attentionNote, formatMytShort } from "../src/labels.js";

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
