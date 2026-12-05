<script lang="ts">
  import { page } from "$app/state";
  import { formatMyt, statusLabelBm, type ReadingRow, type StationRow } from "$shared";
  import { fetchReadings, fetchStation } from "$lib/supabase";
  import { statusBadgeClass } from "$lib/status";
  import LevelChart from "$lib/components/LevelChart.svelte";

  let station: StationRow | null = $state(null);
  let readings: ReadingRow[] = $state([]);
  let error: string | null = $state(null);
  let loading = $state(true);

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

  const chartTimestamps = $derived(
    readings.map((r) => Date.parse(r.ts) / 1000),
  );
  const chartLevels = $derived(readings.map((r) => r.level));

  const jpsGraphUrl = $derived(
    station?.graph_id
      ? `https://publicinfobanjir.water.gov.my/index.php/wl-graph/?stationid=${encodeURIComponent(station.graph_id)}`
      : null,
  );
</script>

<main class="container">
  <a class="back-link" href="/">&larr; Semua stesen</a>

  {#if error}
    <p class="error">{error}</p>
  {:else if loading}
    <p>Memuatkan…</p>
  {:else if !station}
    <p class="error">Stesen tidak dijumpai.</p>
  {:else}
    <div class="detail-card">
      <h2 style="margin: 0 0 0.25rem; overflow-wrap: anywhere;">
        {station.name}
      </h2>
      <p style="margin: 0 0 0.75rem; opacity: 0.75;">
        {station.district} · {station.main_basin} · {station.sub_basin}
      </p>
      <span class={statusBadgeClass[station.status]}>
        {statusLabelBm[station.status]}
      </span>
      <p style="font-size: 1.6rem; font-weight: 700; margin: 0.5rem 0 0; font-variant-numeric: tabular-nums;">
        {station.last_level === null ? "—" : `${station.last_level.toFixed(2)} m`}
        <span style="font-size: 0.9rem; font-weight: 400; opacity: 0.7;">
          ({station.last_source_ts ? formatMyt(new Date(station.last_source_ts)) : "tiada masa"})
        </span>
      </p>
    </div>

    <div class="detail-card">
      <h3 style="margin: 0 0 0.5rem;">Aras ambang</h3>
      <div class="thresholds">
        <div class="t">
          Waspada<b>{station.threshold_alert ?? "—"}</b>
        </div>
        <div class="t">
          Amaran<b>{station.threshold_warning ?? "—"}</b>
        </div>
        <div class="t">
          Bahaya<b>{station.threshold_danger ?? "—"}</b>
        </div>
      </div>
      <p class="source-note" style="margin: 0.5rem 0 0;">
        Aras dalam meter. Rujukan normal:
        {station.threshold_normal ?? "—"} m.
      </p>
    </div>

    <div class="chart-wrap">
      <h3 style="margin: 0 0 0.5rem;">Aras air — 24 jam lepas</h3>
      <LevelChart timestamps={chartTimestamps} levels={chartLevels} />
    </div>

    {#if jpsGraphUrl}
      <p class="source-note">
        Graf penuh di laman rasmi:
        <a href={jpsGraphUrl} target="_blank" rel="noreferrer">JPS Public Infobanjir</a>
      </p>
    {/if}
  {/if}
</main>
