import { getSession } from "$lib/auth.svelte";
import { listSubscriptions, subscribe, unsubscribe } from "$lib/supabase";

export type Scope = "mine" | "all";

// Module-level so the list keeps its state when the user opens a station and comes back.
let keys = $state<ReadonlySet<string>>(new Set());
let loaded = $state(false);
let scope = $state<Scope | null>(null);

/** Station keys the signed-in user follows on Telegram. */
export function getSubscribedKeys(): ReadonlySet<string> {
  return keys;
}

/** True once the subscriptions of the current session have been fetched. */
export function subscriptionsLoaded(): boolean {
  return loaded;
}

/** The scope the user picked, or null to use the default. */
export function getScope(): Scope | null {
  return scope;
}

export function setScope(next: Scope): void {
  scope = next;
}

export async function loadSubscriptions(token: string): Promise<void> {
  try {
    const rows = await listSubscriptions(token);
    keys = new Set(rows.map((r) => r.station_key));
  } finally {
    loaded = true;
  }
}

export function clearSubscriptions(): void {
  keys = new Set();
  loaded = false;
  scope = null;
}

/** Subscribe or unsubscribe the signed-in user; updates the local set on success. */
export async function setSubscribed(stationKey: string, on: boolean): Promise<void> {
  const session = getSession();
  if (!session) throw new Error("Log masuk diperlukan.");
  if (on) await subscribe(session.access_token, session.user.id, stationKey);
  else await unsubscribe(session.access_token, session.user.id, stationKey);
  const next = new Set(keys);
  if (on) next.add(stationKey);
  else next.delete(stationKey);
  keys = next;
}
