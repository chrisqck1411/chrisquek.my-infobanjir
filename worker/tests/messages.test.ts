import { describe, expect, it } from "vitest";
import { station } from "./helpers.js";
import { formatMyt, formatTransitionMessage, statusLabelBm } from "../src/messages.js";
import type { Transition } from "../src/transitions.js";

function transition(from: Transition["from"], to: Transition["to"]) {
  return { station: station(), from, to };
}

describe("formatMyt", () => {
  it("renders UTC instants as Malaysia local time", () => {
    // 15:30 UTC == 23:30 MYT
    expect(formatMyt(new Date("2026-12-04T15:30:00Z"))).toBe(
      "04/12/2026 23:30 MYT",
    );
  });
});

describe("statusLabelBm", () => {
  it("maps every status to its BM label", () => {
    expect(statusLabelBm.normal).toBe("Normal");
    expect(statusLabelBm.alert).toBe("Waspada");
    expect(statusLabelBm.warning).toBe("Amaran");
    expect(statusLabelBm.danger).toBe("Bahaya");
    expect(statusLabelBm.no_data).toBe("Tiada Data");
  });
});

describe("formatTransitionMessage", () => {
  it("warns on entering warning with thresholds and level", () => {
    const msg = formatTransitionMessage(transition("normal", "warning"));
    expect(msg).toContain("🚨 AMARAN BANJIR");
    expect(msg).toContain("Stesen: Sg. Ujian di Kampung Ujian (F1) (Kota Bharu)");
    expect(msg).toContain("Aras air: 2.50 m");
    expect(msg).toContain("Ambang: Waspada 2 m · Amaran 3 m · Bahaya 4 m");
    expect(msg).toContain("Status: Amaran (sebelumnya Normal)");
    expect(msg).toContain("Kemas kini sumber: 05/12/2026 01:15 MYT");
    expect(msg).toContain("Sumber: JPS Malaysia — Public Infobanjir");
  });

  it("flags danger in the header", () => {
    const msg = formatTransitionMessage(transition("warning", "danger"));
    expect(msg).toContain("AMARAN BANJIR — BAHAYA");
    expect(msg).toContain("Status: Bahaya (sebelumnya Amaran)");
  });

  it("resolves with a recovery header", () => {
    const msg = formatTransitionMessage(transition("danger", "normal"));
    expect(msg).toContain("✅ ARAS AIR PULIH (Normal)");
    expect(msg).toContain("Status: Normal (sebelumnya Bahaya)");
  });

  it("is plain text with no Markdown specials needed", () => {
    const msg = formatTransitionMessage(transition("normal", "warning"));
    expect(msg).not.toMatch(/[*_`]/);
  });

  it("omits level line when level is null", () => {
    const s = station({ level: null });
    const msg = formatTransitionMessage({ station: s, from: "normal", to: "danger" });
    expect(msg).not.toContain("Aras air");
  });
});
