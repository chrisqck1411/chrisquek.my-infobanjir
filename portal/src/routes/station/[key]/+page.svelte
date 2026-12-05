<script lang="ts">
  import { page } from "$app/state";
  import {
    chartScale,
    formatMyt,
    levelChange,
    statusLabelBm,
    type ReadingRow,
    type StationRow,
  } from "$shared";
  import { fetchReadings, fetchStation, isSubscribed, subscribe, unsubscribe } from "$lib/supabase";
  import { getSession } from "$lib/auth.svelte";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import Bell from "@lucide/svelte/icons/bell";
  import Check from "@lucide/svelte/icons/check";
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import LevelChart from "$lib/components/LevelChart.svelte";
  import StatusMark from "$lib/components/StatusMark.svelte";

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

  const thresholds = $derived({
    alert: station?.threshold_alert ?? null,
    warning: station?.threshold_warning ?? null,
    danger: station?.threshold_danger ?? null,
  });

  const hasZones = $derived((chartScale(chartLevels, thresholds)?.lines.length ?? 0) > 0);
  const change = $derived(levelChange(chartTimestamps, chartLevels));
  // The window is up to 24 h; shorter right after a station starts reporting.
  const windowHours = $derived(change ? (change.hours >= 23 ? 24 : change.hours) : 24);
  const changeText = $derived.by(() => {
    if (!change) return null;
    if (Math.abs(change.delta) < 0.005) return `Tiada perubahan sejak ${windowHours} jam lepas`;
    return `${change.delta < 0 ? "Turun" : "Naik"} ${Math.abs(change.delta).toFixed(2)} m sejak ${windowHours} jam lepas`;
  });

  const ladder = $derived([
    { status: "danger", label: "Bahaya", value: station?.threshold_danger ?? null },
    { status: "warning", label: "Amaran", value: station?.threshold_warning ?? null },
    { status: "alert", label: "Waspada", value: station?.threshold_alert ?? null },
    { status: "normal", label: "Rujukan normal", value: station?.threshold_normal ?? null },
  ] as const);

  const toDanger = $derived.by(() => {
    if (!station || station.last_level === null || station.threshold_danger === null) return null;
    return station.threshold_danger - station.last_level;
  });

  const jpsGraphUrl = $derived(
    station?.graph_id
      ? `https://publicinfobanjir.water.gov.my/index.php/wl-graph/?stationid=${encodeURIComponent(station.graph_id)}`
      : null,
  );
</script>

<main class="wrap">
  <a class="back-link" href="/"><ArrowLeft size={18} />Semua stesen</a>

  {#if error}
    <p class="error">{error}</p>
  {:else if loading}
    <p style="color: var(--dim);">Memuatkan…</p>
  {:else if !station}
    <p class="error">Stesen tidak dijumpai.</p>
  {:else}
    <div class="detail-head">
      <div>
        <h1>{station.name}</h1>
        <p>{station.district} · {station.main_basin} · {station.sub_basin}</p>
      </div>
      <span class="status-pill st-{station.status}">
        <StatusMark status={station.status} />{statusLabelBm[station.status]}
      </span>
    </div>

    <div class="detail">
      <section class="detail-card now-card">
        <div>
          <div class="label">Aras air sekarang</div>
          <div class="big">
            {station.last_level === null ? "—" : station.last_level.toFixed(2)}<small>m</small>
          </div>
          <div class="meta">
            {#if changeText}<div>{changeText}</div>{/if}
            <div>
              Kemas kini sumber:
              {station.last_source_ts ? formatMyt(new Date(station.last_source_ts)) : "—"}
            </div>
          </div>
        </div>

        <div class="ladder">
          <h2>Paras amaran (m)</h2>
          {#each ladder as r (r.status)}
            <div class="ladder-row st-{r.status}">
              <StatusMark status={r.status} />
              <span class="name">{r.label}</span>
              <span class="val">{r.value ?? "—"}</span>
              {#if station.status === r.status}<span class="now">Kini</span>{/if}
            </div>
          {/each}
          {#if toDanger !== null}
            <div class="gap">
              {#if toDanger > 0}
                Jarak ke paras Bahaya: <strong>{toDanger.toFixed(2)} m</strong>
              {:else}
                <strong>Telah melepasi paras Bahaya</strong>
              {/if}
            </div>
          {/if}
        </div>

        <div class="actions">
          {#if session}
            <button
              class="btn"
              class:subscribed
              aria-pressed={subscribed}
              onclick={toggleSubscribe}
              disabled={subBusy}
            >
              {#if subscribed}<Check size={18} />Dilanggan · Telegram{:else}<Bell size={18} />Langgan amaran Telegram{/if}
            </button>
            {#if subscribed}
              <p class="hint">Tekan butang di atas untuk berhenti melanggan.</p>
            {/if}
          {:else}
            <a class="btn" href="/login"><Bell size={18} />Log masuk untuk melanggan</a>
          {/if}
          {#if jpsGraphUrl}
            <a class="btn ghost" href={jpsGraphUrl} target="_blank" rel="noreferrer">
              Graf JPS<ExternalLink size={16} />
            </a>
          {/if}
        </div>
      </section>

      <section class="detail-card chart-card">
        <div class="section-head">
          <h2>Aras air · {windowHours} jam lepas</h2>
          <span class="hint">
            {hasZones
              ? "Kawasan berwarna = paras amaran JPS"
              : "Paras amaran JPS masih jauh dari julat graf ini"}
          </span>
        </div>
        <LevelChart timestamps={chartTimestamps} levels={chartLevels} {thresholds} />
      </section>
    </div>
  {/if}
</main>
