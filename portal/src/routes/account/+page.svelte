<script lang="ts">
  import { goto } from "$app/navigation";
  import {
    authReady,
    getSession,
    initAuth,
    signOut,
  } from "$lib/auth.svelte";
  import {
    createTelegramLinkToken,
    getTelegramLink,
    listSubscriptions,
    unsubscribe,
    type SubscriptionView,
  } from "$lib/supabase";

  initAuth();

  const session = $derived(getSession());

  let subs: SubscriptionView[] = $state([]);
  let telegram: { chat_id: number } | null = $state(null);
  let linkToken: string | null = $state(null);
  let error: string | null = $state(null);
  let busy = $state(false);

  const BOT_DEEPLINK = "https://t.me/InfoBanjirMY_bot?start=";

  async function load(): Promise<void> {
    const s = getSession();
    if (!s) return;
    error = null;
    try {
      [subs, telegram] = await Promise.all([
        listSubscriptions(s.access_token),
        getTelegramLink(s.access_token, s.user.id),
      ]);
    } catch (e) {
      error = String(e);
    }
  }

  $effect(() => {
    if (session) void load();
  });

  async function startLink(): Promise<void> {
    const s = getSession();
    if (!s) return;
    busy = true;
    error = null;
    try {
      linkToken = await createTelegramLinkToken(s.access_token, s.user.id);
    } catch (e) {
      error = String(e);
    } finally {
      busy = false;
    }
  }

  /** Poll a few times after the user opens Telegram. */
  let polling = $state(false);
  async function checkLink(): Promise<void> {
    const s = getSession();
    if (!s || polling) return;
    polling = true;
    for (let i = 0; i < 10 && !telegram; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        telegram = await getTelegramLink(s.access_token, s.user.id);
      } catch {
        break;
      }
    }
    polling = false;
    if (telegram) linkToken = null;
  }

  async function removeSub(stationKey: string): Promise<void> {
    const s = getSession();
    if (!s) return;
    try {
      await unsubscribe(s.access_token, s.user.id, stationKey);
      subs = subs.filter((x) => x.station_key !== stationKey);
    } catch (e) {
      error = String(e);
    }
  }

  async function doSignOut(): Promise<void> {
    await signOut();
    goto("/");
  }
</script>

<main class="wrap narrow">
  {#if !authReady()}
    <p class="note">Memuatkan…</p>
  {:else if !session}
    <div class="panel">
      <h3>Belum log masuk</h3>
      <p class="loc">Log masuk untuk melanggan amaran stesen.</p>
      <a class="btn" href="/login">Log masuk</a>
    </div>
  {:else}
    <div class="panel">
      <h3>Akaun</h3>
      <p class="loc">{session.user.email}</p>
      <button class="btn ghost" onclick={doSignOut}>Log keluar</button>
    </div>

    <div class="panel">
      <h3>Telegram</h3>
      {#if telegram}
        <p class="ok">✅ Dipautkan — amaran akan dihantar ke Telegram anda.</p>
      {:else if linkToken}
        <p class="note">
          1. Tekan butang di bawah — Telegram akan terbuka.<br />
          2. Tekan <b>Start</b> dalam bot.<br />
          3. Kod pautan sah 24 jam.
        </p>
        <a class="btn" href={BOT_DEEPLINK + linkToken} target="_blank" rel="noreferrer" onclick={() => checkLink()}>
          Buka Telegram
        </a>
        {#if polling}
          <p class="note">Menunggu pautan…</p>
        {/if}
      {:else}
        <p class="note">Pautkan Telegram untuk menerima amaran banjir.</p>
        <button class="btn" onclick={startLink} disabled={busy}>
          {busy ? "Menyiapkan…" : "Pautkan Telegram"}
        </button>
      {/if}
    </div>

    <div class="panel">
      <h3>Stesen dilanggan</h3>
      {#if subs.length === 0}
        <p class="note">
          Belum ada stesen dilanggan. Tekan butang di bawah, pilih stesen
          (cth. Sungai Golok di Rantau Panjang), kemudian tekan
          <b>🔔 Langgan amaran Telegram</b> pada halaman stesen tersebut.
        </p>
        <a class="btn" href="/">Cari stesen untuk dilanggan &rarr;</a>
      {:else}
        <ul class="sublist">
          {#each subs as sub (sub.station_key)}
            <li>
              <a href="/station/{encodeURIComponent(sub.station_key)}">
                {sub.stations?.name ?? sub.station_key}
              </a>
              <button class="btn ghost small" onclick={() => removeSub(sub.station_key)}>
                Buang
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    {#if error}
      <p class="error">{error}</p>
    {/if}
  {/if}
</main>

<style>
  .narrow {
    max-width: 34rem;
    margin-top: 2rem;
    display: grid;
    gap: 1rem;
  }
  .note {
    font-size: 0.8rem;
    color: var(--dim);
  }
  .ok {
    font-weight: 600;
  }
  .sublist {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.5rem;
  }
  .sublist li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.8rem;
    border: 1px solid var(--card-line);
    border-radius: 10px;
    padding: 0.5rem 0.8rem;
  }
  .sublist a {
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .sublist a:hover {
    color: var(--accent);
  }
  .small {
    padding: 0.35rem 0.7rem;
    font-size: 0.8rem;
  }
</style>
