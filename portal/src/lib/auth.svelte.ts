import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { browser } from "$app/environment";

let client: SupabaseClient | null = null;

export function getClient(): SupabaseClient {
  if (!client) {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    if (!url || !key) {
      throw new Error(
        "portal/.env missing: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY",
      );
    }
    client = createClient(url, key);
  }
  return client;
}

let session = $state<Session | null>(null);
let ready = $state(false);

/** Load the stored session and subscribe to auth changes. Call once on mount. */
export function initAuth(): void {
  if (!browser) return;
  const c = getClient();
  void c.auth.getSession().then(({ data }) => {
    session = data.session;
    ready = true;
  });
  c.auth.onAuthStateChange((_event, s) => {
    session = s;
    ready = true;
  });
}

/** Current session; reactive when read in components. */
export function getSession(): Session | null {
  return session;
}

/** True once the initial session lookup has completed. */
export function authReady(): boolean {
  return ready;
}

export async function signOut(): Promise<void> {
  await getClient().auth.signOut();
  session = null;
}
