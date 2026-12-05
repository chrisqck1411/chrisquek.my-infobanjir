import { describe, expect, it } from "vitest";
import { readingsQuery, stationQuery, stationsQuery } from "../src/rest.js";

describe("stationsQuery", () => {
  it("filters by state, selects all view columns, orders by name", () => {
    expect(stationsQuery("KEL")).toBe(
      "stations?state_code=eq.KEL&select=key,source_id,name,district,main_basin,sub_basin,state_code,graph_id,threshold_normal,threshold_alert,threshold_warning,threshold_danger,last_level,last_source_ts,status&order=name",
    );
  });
});

describe("stationQuery", () => {
  it("encodes keys with colons", () => {
    expect(stationQuery("KEL:26296")).toBe(
      "stations?key=eq.KEL%3A26296&select=key,source_id,name,district,main_basin,sub_basin,state_code,graph_id,threshold_normal,threshold_alert,threshold_warning,threshold_danger,last_level,last_source_ts,status",
    );
  });
});

describe("readingsQuery", () => {
  it("orders newest-first with a default limit of 96", () => {
    expect(readingsQuery("KEL:26296")).toBe(
      "readings?station_key=eq.KEL%3A26296&select=ts,level,status&order=ts.desc&limit=96",
    );
  });

  it("accepts a custom limit", () => {
    expect(readingsQuery("KEL:26296", 500)).toContain("limit=500");
  });
});
