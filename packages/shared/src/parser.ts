import { computeStatus } from "./status.js";
import type { StationRecord, StationStatus, Thresholds } from "./types.js";

/** Matches one `<tr class='item'>` row, up to the first closing `</tr>`. */
const ROW_RE = /<tr[^>]*class='item'[^>]*>([\s\S]*?)<\/tr>/g;
/** Matches one `<td data-th='...'>...</td>` cell inside a row. */
const CELL_RE = /<td[^>]*data-th='([^']*)'[^>]*>([\s\S]*?)<\/td>/g;
/** Extracts the graph page ID from the water-level link. */
const GRAPH_RE = /stationid=([^'&]+)/i;
/** Source-tagged status on the wl cell: `<td data-th='wl' id='alert'>`. */
const SOURCE_STATUS_RE = /<td[^>]*data-th='wl'[^>]*\bid='(normal|alert|warning|danger)'/i;
/** `04/12/2026 23:30` or `05/12/2026 00:45:00`. */
const DATE_RE = /(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/;

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/** Strip tags, decode entities, collapse whitespace. */
function cellText(raw: string): string {
  return decodeEntities(raw.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function toNumber(s: string): number | null {
  const t = cellText(s);
  if (t === "" || /^no data$/i.test(t)) return null;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse a source "Last Update" cell. Source timestamps are Malaysia
 * local time (UTC+8); the returned Date is a real instant.
 */
export function parseSourceDate(s: string): Date | null {
  const m = cellText(s).match(DATE_RE);
  if (!m) return null;
  const [, dd, mm, yyyy, hh = "00", mi = "00", ss = "00"] = m;
  const iso = `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+08:00`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Stable fallback key when no graph ID exists: slug of name@district. */
function slugKey(name: string, district: string): string {
  return `${name}@${district}`
    .toLowerCase()
    .replace(/[^a-z0-9@]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cell(cells: Map<string, string>, ...names: string[]): string {
  for (const n of names) {
    const v = cells.get(n);
    if (v !== undefined) return v;
  }
  return "";
}

/**
 * Parse the JPS Public Infobanjir water-level HTML fragment
 * (`/index.php/aras-air/data-paras-air/aras-air-data/`) into station
 * records. Tolerant by design: the source emits broken markup
 * (stray `</tr>` spam, `<td td`, missing cells, "No Data" IDs).
 *
 * @param html raw HTML fragment text
 * @param stateCode e.g. "KEL"
 */
export function parseStations(
  html: string,
  stateCode: string,
): StationRecord[] {
  const stations: StationRecord[] = [];

  for (const rowMatch of html.matchAll(ROW_RE)) {
    const row = rowMatch[1]!;
    const cells = new Map<string, string>();
    for (const cellMatch of row.matchAll(CELL_RE)) {
      cells.set(cellMatch[1]!, cellMatch[2]!);
    }
    if (cells.size === 0) continue;

    const name = cellText(cell(cells, "Station Name"));
    if (name === "") continue;

    const rawSourceId = cellText(cell(cells, "Station ID"));
    const sourceId =
      rawSourceId === "" || /^no data$/i.test(rawSourceId)
        ? null
        : rawSourceId;

    const wlRaw = cell(cells, "wl");
    const graphMatch = wlRaw.match(GRAPH_RE);
    const graphId = graphMatch ? graphMatch[1]! : null;
    const level = toNumber(wlRaw);

    const thresholds: Thresholds = {
      normal: toNumber(cell(cells, "Normal")),
      alert: toNumber(cell(cells, "Alert")),
      warning: toNumber(cell(cells, "Warning")),
      danger: toNumber(cell(cells, "Danger")),
    };

    const sourceStatusMatch = row.match(SOURCE_STATUS_RE);
    const statusFromSource = (sourceStatusMatch?.[1] ?? null) as
      | StationStatus
      | null;

    const district = cellText(cell(cells, "District"));
    const graphIdKey = graphId ?? slugKey(name, district);

    stations.push({
      key: `${stateCode}:${graphIdKey}`,
      sourceId,
      name,
      district,
      mainBasin: cellText(cell(cells, "Main Basin (mm)", "Main Basin")),
      subBasin: cellText(
        cell(cells, "Sub River Basin (mm)", "Sub River Basin"),
      ),
      stateCode,
      graphId,
      lastUpdated: parseSourceDate(
        cell(cells, "Last Update", "Last Updated"),
      ),
      level,
      thresholds,
      status: computeStatus(level, thresholds),
      statusFromSource,
    });
  }

  return stations;
}
