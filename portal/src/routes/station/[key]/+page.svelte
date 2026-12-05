<script lang="ts">
  import { page } from "$app/state";
  import {
    formatMyt,
    statusLabelBm,
    type ReadingRow,
    type StationRow,
  } from "$shared";
  import { fetchReadings, fetchStation, isSubscribed, subscribe, unsubscribe } from "$lib/supabase";
  import { getSession } from "$lib/auth.svelte";
  import { statusBadgeClass } from "$lib/status";
  import LevelChart from "$lib/components/LevelChart.svelte";

  let station: StationRow | null = $state(null);
  let readings: ReadingRow[] = $state([]);
  let error: string | null = $state(null);
  let loading = $state(true);
  let subscribed = $state(false);
  let subBusy = $state(false);

  $effect(() => {
    const key = page.params.key;
    if (!key) return;
    loading = true;
    error = null;
    (async () => {
      try {
        const [s, r] = await Promise.all([
          fetchStation(key),
          fetchReadings(key, 96),
        ]);
        station = s;
        // Newest-first from the API; charts need chronological order.
        readings = [...r].reverse();
      } catch (e) {
        error = String(e);
      } finally {
        loading = false;
      }
    })();
  });

  const session = $derived(getSession());

  $effect(() => {
    const s = session;
    const key = station?.key;
    subscribed = false;
    if (!s || !key) return;
    void isSubscribed(s.access_token, s.user.id, key).then((b) => {
      subscribed = b;
    });
  });

  async function toggleSubscribe(): Promise<void> {
    const s = getSession();
    if (!s || !station) return;
    subBusy = true;
    try {
      if (subscribed) {
        await unsubscribe(s.access_token, s.user.id, station.key);
        subscribed = false;
      } else {
        await subscribe(s.access_token, s.user.id, station.key);
        subscribed = true;
      }
    } catch (e) {
      error = String(e);
    } finally {
      subBusy = false;
    }
  }

  const chartTimestamps = $derived(readings.map((r) => Date.parse(r.ts) / 1000));
  const chartLevels = $derived(readings.map((r) => r.level));

  const jpsGraphUrl = $derived(
    station?.graph_id
      ? `https://publicinfobanjir.water.gov.my/index.php/wl-graph/?stationid=${encodeURIComponent(station.graph_id)}`
      : null,
  );
</script>

<main class="wrap">
  <a class="back-link" href="/">&larr; Semua stesen</a>

  {#if error}
    <p class="error">{error}</p>
  {:else if loading}
    <p style="color: var(--dim);">Memuatkan…</p>
  {:else if !station}
    <p class="error">Stesen tidak dijumpai.</p>
  {:else}
    <div class="detail">
      <div class="panel">
        <h3>{station.name}</h3>
        <div class="loc">
          {station.district} · {station.main_basin} · {station.sub_basin}
        </div>
        <span class={statusBadgeClass[station.status]}>
          {statusLabelBm[station.status]}
        </span>
        <div class="big">
          {station.last_level === null ? "—" : station.last_level.toFixed(2)}<small> m</small>
        </div>
        <div class="th">
          <div>Waspada<b>{station.threshold_alert ?? "—"}</b></div>
          <div>Amaran<b>{station.threshold_warning ?? "—"}</b></div>
          <div>Bahaya<b>{station.threshold_danger ?? "—"}</b></div>
        </div>
        <div class="btn-row">
          {#if session}
            <button class="btn" onclick={toggleSubscribe} disabled={subBusy}>
              {subscribed ? "✅ Dilanggan — buang" : "🔔 Langgan amaran Telegram"}
            </button>
          {:else}
            <a class="btn" href="/login">🔔 Log masuk untuk melanggan</a>
          {/if}
          {#if jpsGraphUrl}
            <a class="btn ghost" href={jpsGraphUrl} target="_blank" rel="noreferrer">
              Graf JPS
            </a>
          {/if}
        </div>
        <p class="source-note" style="margin: 0.8rem 0 0;">
          Kemas kini sumber:
          {station.last_source_ts ? formatMyt(new Date(station.last_source_ts)) : "—"}
          · Rujukan normal: {station.threshold_normal ?? "—"} m
        </p>
      </div>

      <div class="chart-wrap">
        <h3 style="margin: 0 0 0.5rem;">Aras air — 24 jam lepas</h3>
        <LevelChart timestamps={chartTimestamps} levels={chartLevels} />
      </div>
    </div>
  {/if}
</main>
