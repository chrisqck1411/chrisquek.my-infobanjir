import { parseStations, type StationRecord } from "@infobanjir/shared";
import type { Env } from "./env.js";

/**
 * URL of the JPS station-table AJAX fragment for one state.
 */
export function stationTableUrl(baseUrl: string, stateCode: string): string {
  return `${baseUrl}/index.php/aras-air/data-paras-air/aras-air-data/?state=${stateCode}&district=ALL&station=ALL&lang=en`;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * fetch with retries (2) and exponential backoff. Also retries 5xx once.
 */
export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  retries = 2,
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.status >= 500 && attempt < retries) {
        await sleep(250 * 2 ** attempt);
        continue;
      }
      return res;
    } catch (e) {
      lastError = e;
      if (attempt < retries) await sleep(250 * 2 ** attempt);
    }
  }
  throw lastError;
}

/**
 * Fetch and parse one state's station table.
 * Throws on non-200 after retries.
 */
export async function ingestState(
  env: Env,
  stateCode: string,
): Promise<StationRecord[]> {
  const res = await fetchWithRetry(stationTableUrl(env.SOURCE_BASE_URL, stateCode));
  if (!res.ok) {
    throw new Error(`source ${stateCode} HTTP ${res.status}`);
  }
  const html = await res.text();
  return parseStations(html, stateCode);
}
