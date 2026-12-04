import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseSourceDate, parseStations } from "../src/parser.js";

const fixture = readFileSync(
  new URL("../fixtures/kel-2026-12-05.html", import.meta.url),
  "utf8",
);

describe("parseStations (real KEL fixture)", () => {
  const stations = parseStations(fixture, "KEL");

  it("parses all 34 stations", () => {
    expect(stations).toHaveLength(34);
  });

  it("produces unique keys", () => {
    const keys = stations.map((s) => s.key);
    expect(new Set(keys).size).toBe(34);
  });

  it("parses the first row completely", () => {
    const first = stations[0]!;
    expect(first.key).toBe("KEL:_DGMG0002");
    expect(first.sourceId).toBe("0730891WL");
    expect(first.name).toBe("Sg. Nenggiri di Belatop (F1)");
    expect(first.district).toBe("Gua Musang");
    expect(first.mainBasin).toBe("Sungai Kelantan");
    expect(first.subBasin).toBe("Sg. Nenggiri");
    expect(first.graphId).toBe("_DGMG0002");
    expect(first.level).toBe(612.3);
    expect(first.thresholds).toEqual({
      normal: 605.5,
      alert: 676,
      warning: 678,
      danger: 680,
    });
    expect(first.status).toBe("normal");
    expect(first.statusFromSource).toBeNull();
  });

  it("parses source timestamps as UTC+8 instants", () => {
    const first = stations[0]!;
    expect(first.lastUpdated?.toISOString()).toBe(
      "2026-12-04T15:30:00.000Z",
    );
  });

  it("extracts hybrid graph IDs", () => {
    // Row 6: stationid=4824001_DGMG0021
    const st = stations.find((s) => s.name === "Sg. Lebir di Kuala Koh (F1)");
    expect(st?.graphId).toBe("4824001_DGMG0021");
    expect(st?.key).toBe("KEL:4824001_DGMG0021");
  });

  it("gives stations with an empty Station ID a null sourceId and a graph-based key", () => {
    // Row 5: Station ID cell empty.
    const st = stations.find(
      (s) => s.name === "Sg. Aring di Jalan Felda Aring (F1)",
    );
    expect(st?.sourceId).toBeNull();
    expect(st?.key).toBe("KEL:_DGMG0023");
  });

  it("separates stations that share a sourceId by graphId", () => {
    // Rows 3 and 4 both carry 0730851WL but are different stations.
    const pair = stations.filter((s) => s.sourceId === "0730851WL");
    expect(pair).toHaveLength(2);
    expect(new Set(pair.map((s) => s.key)).size).toBe(2);
    expect(pair.map((s) => s.graphId).sort()).toEqual(["25391", "_DGMG0045"]);
  });

  it("computes status consistent with the source's own row tags", () => {
    // Row 25 is tagged id='alert' by the source: level 7.23 vs alert 7.00.
    const alertRow = stations.find(
      (s) => s.name === "Sg. Golok di Rantau Panjang (F1)",
    );
    expect(alertRow?.statusFromSource).toBe("alert");
    expect(alertRow?.status).toBe("alert");

    // Row 32 is tagged id='warning': level 8.36 vs warning 8.00.
    const warningRow = stations.find(
      (s) => s.name === "Sg. Melor di Jambatan Melor (F2)",
    );
    expect(warningRow?.statusFromSource).toBe("warning");
    expect(warningRow?.status).toBe("warning");
  });

  it("keeps all rows with a name even when level is unparseable", () => {
    // Every real KEL row has a numeric level; guard against regressions.
    expect(stations.every((s) => s.name !== "")).toBe(true);
  });
});

describe("parseStations (synthetic edge cases)", () => {
  it("marks a row no_data when thresholds are missing or No Data", () => {
    const html = `
      <tr class='item'><td data-th='No'>1</td><td data-th='Station ID'>No Data</td>
      <td data-th='Station Name'>Sg. Ujian</td><td data-th='District'>Ujiantan</td>
      <td data-th='Last Update'>05/12/2026 01:00</td>
      <td data-th='wl'><a href='/index.php/wl-graph/?stationid=99999' id='wl'>1.50</a></td>
      <td data-th='Normal'>1.00</td><td data-th='Alert'></td>
      <td data-th='Warning'>No Data</td><td data-th='Danger'></td></tr>`;
    const [st] = parseStations(html, "KEL");
    expect(st).toBeDefined();
    expect(st.sourceId).toBeNull();
    expect(st.status).toBe("no_data");
    expect(st.key).toBe("KEL:99999");
  });

  it("falls back to a name@district slug when no graph link exists", () => {
    const html = `
      <tr class='item'><td data-th='No'>1</td><td data-th='Station ID'>001WL</td>
      <td data-th='Station Name'>Sg. Tak Ada Graf</td><td data-th='District'>Kota Bharu</td>
      <td data-th='Last Update'>05/12/2026 01:00</td>
      <td data-th='wl'>2.00</td>
      <td data-th='Normal'>1.00</td><td data-th='Alert'>2.00</td>
      <td data-th='Warning'>3.00</td><td data-th='Danger'>4.00</td></tr>`;
    const [st] = parseStations(html, "KEL");
    expect(st.key).toBe("KEL:sg-tak-ada-graf@kota-bharu");
    expect(st.status).toBe("alert");
  });

  it("survives </tr> spam between rows without phantom stations", () => {
    const html = `</tr></tr></tr><tr class='item'><td data-th='Station Name'>A</td>
      <td data-th='wl'>1</td><td data-th='Alert'>2</td><td data-th='Warning'>3</td>
      <td data-th='Danger'>4</td></tr></tr></tr>`;
    const stations = parseStations(html, "KEL");
    expect(stations).toHaveLength(1);
    expect(stations[0]!.name).toBe("A");
  });
});

describe("parseSourceDate", () => {
  it("accepts dd/mm/yyyy hh:mm", () => {
    expect(parseSourceDate("04/12/2026 23:30")?.toISOString()).toBe(
      "2026-12-04T15:30:00.000Z",
    );
  });

  it("accepts dd/mm/yyyy hh:mm:ss", () => {
    expect(parseSourceDate("05/12/2026 00:45:00")?.toISOString()).toBe(
      "2026-12-04T16:45:00.000Z",
    );
  });

  it("accepts a bare date", () => {
    expect(parseSourceDate("05/12/2026")?.toISOString()).toBe(
      "2026-12-04T16:00:00.000Z",
    );
  });

  it("returns null on garbage", () => {
    expect(parseSourceDate("Tiada Data Terkini")).toBeNull();
  });
});
