<script lang="ts">
  import { onMount } from "svelte";
  import {
    attentionNote,
    formatMyt,
    formatMytShort,
    gaugePercent,
    statusLabelBm,
    type StationRow,
    type StationStatus,
  } from "$shared";
  import { fetchStations } from "$lib/supabase";
  import { STATUS_ORDER } from "$lib/status";
  import Gauge from "$lib/components/Gauge.svelte";
  import StatusMark from "$lib/components/StatusMark.svelte";

  const TILE_ORDER = ["danger", "warning", "alert", "no_data", "normal"] as const;
  const ATTENTION = new Set<StationStatus>(["danger", "warning", "alert"]);
  const INITIAL_ROWS = 12;

  let stations: StationRow[] = $state([]);
  let error: string | null = $state(null);
  let loading = $state(true);

  let statusFilter: StationStatus | "all" = $state("all");
  let districtFilter = $state("all");
  let basinFilter = $state("all");
  let search = $state("");
  let showAll = $state(false);

  onMount(async () => {
    try {
      stations = await fetchStations("KEL");
    } catch (e) {
      error = String(e);
    } finally {
      loading = false;
    }
  });

  const districts = $derived(
    [...new Set(stations.map((s) => s.district))].sort(),
  );
  const basins = $derived(
    [...new Set(stations.map((s) => s.main_basin))].sort(),
  );

  const counts = $derived.by(() => {
    const c: Record<StationStatus, number> = {
      normal: 0,
      alert: 0,
      warning: 0,
      danger: 0,
      no_data: 0,
    };
    for (const s of stations) c[s.status]++;
    return c;
  });

  const attentionCount = $derived(counts.danger + counts.warning + counts.alert);

  const scoped = $derived(
    stations
      .filter((s) => districtFilter === "all" || s.district === districtFilter)
      .filter((s) => basinFilter === "all" || s.main_basin === basinFilter)
      .filter(
        (s) =>
          search === "" ||
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.sub_basin.toLowerCase().includes(search.toLowerCase()),
      )
      .toSorted((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]),
  );

  const filtered = $derived(
    scoped.filter((s) => statusFilter === "all" || s.status === statusFilter),
  );

  // The attention cards only make sense when no status filter is active;
  // the same stations stay in the list below.
  const attention = $derived(
    statusFilter === "all" ? scoped.filter((s) => ATTENTION.has(s.status)) : [],
  );

  const narrowed = $derived(
    statusFilter !== "all" ||
      districtFilter !== "all" ||
      basinFilter !== "all" ||
      search !== "",
  );
  const visible = $derived(
    showAll || narrowed ? filtered : filtered.slice(0, INITIAL_ROWS),
  );
  const hidden = $derived(filtered.length - visible.length);

  const lastUpdated = $derived(
    stations.reduce<string | null>(
      (acc, s) =>
        s.last_source_ts && (!acc || s.last_source_ts > acc)
          ? s.last_source_ts
          : acc,
      null,
    ),
  );

  const gauge = (s: StationRow) =>
    gaugePercent(s.last_level, {
      alert: s.threshold_alert,
      warning: s.threshold_warning,
      danger: s.threshold_danger,
    });
  const level = (s: StationRow) =>
    s.last_level === null ? "—" : s.last_level.toFixed(2);
  const when = (s: StationRow) =>
    s.last_source_ts ? formatMytShort(new Date(s.last_source_ts)) : "—";
</script>

<main class="wrap">
  {#if error}
    <p class="error">{error}</p>
  {:else if loading}
    <p style="margin-top: 2rem; color: var(--dim);">Memuatkan data stesen…</p>
  {:else}
    <section class="hero">
      <h1>Keadaan sungai di Kelantan</h1>
      <p>
        {#if attentionCount === 0}
          Tiada stesen yang perlu diberi perhatian.
        {:else}
          {attentionCount} daripada {stations.length} stesen perlu diberi perhatian.
        {/if}
        Data daripada JPS Malaysia, {lastUpdated ? formatMyt(new Date(lastUpdated)) : "—"}.
      </p>

      <div class="tiles">
        {#each TILE_ORDER as st}
          <button
            class="tile"
            class:hot-danger={st === "danger" && counts[st] > 0}
            class:hot-warning={st === "warning" && counts[st] > 0}
            class:hot-alert={st === "alert" && counts[st] > 0}
            class:active={statusFilter === st}
            aria-pressed={statusFilter === st}
            onclick={() => (statusFilter = statusFilter === st ? "all" : st)}
          >
            <span class="n">{counts[st]}</span>
            <span class="l"><StatusMark status={st} />{statusLabelBm[st]}</span>
          </button>
        {/each}
      </div>

      <div class="controls">
        <input
          type="search"
          placeholder="Cari stesen atau sungai…"
          bind:value={search}
          aria-label="Cari stesen atau sungai"
        />
        <select bind:value={districtFilter} aria-label="Daerah">
          <option value="all">Semua daerah</option>
          {#each districts as d}
            <option value={d}>{d}</option>
          {/each}
        </select>
        <select bind:value={basinFilter} aria-label="Lembangan">
          <option value="all">Semua lembangan</option>
          {#each basins as b}
            <option value={b}>{b}</option>
          {/each}
        </select>
      </div>
    </section>

    {#if attention.length > 0}
      <section class="section">
        <div class="section-head"><h2>Perlu perhatian</h2></div>
        <div class="attention">
          {#each attention as s (s.key)}
            <a class="alert-card st-{s.status}" href="/station/{encodeURIComponent(s.key)}">
              <div class="top">
                <div>
                  <div class="name">{s.name}</div>
                  <div class="where">{s.district} · {s.sub_basin}</div>
                </div>
                <span class="state-pill">
                  <StatusMark status={s.status} />{statusLabelBm[s.status]}
                </span>
              </div>
              <div class="level">{level(s)}<small>m</small></div>
              <Gauge percent={gauge(s)} size="lg" labels />
              <div class="foot">
                <b>{attentionNote(s.status, s.last_level, s.threshold_danger) ?? ""}</b>
                <span>Dikemas kini {when(s)}</span>
              </div>
            </a>
          {/each}
        </div>
      </section>
    {/if}

    <section class="section">
      <div class="section-head">
        <h2>Semua stesen</h2>
        <span class="hint">
          {filtered.length} stesen · disusun mengikut tahap risiko · skala: biasa → Bahaya
        </span>
      </div>
      <div class="rows">
        {#each visible as s (s.key)}
          <a class="row" href="/station/{encodeURIComponent(s.key)}">
            <span class="state st-{s.status}">
              <StatusMark status={s.status} />{statusLabelBm[s.status]}
            </span>
            <span class="who">
              <b>{s.name}</b>
              <span>{s.district} · {s.sub_basin}</span>
            </span>
            <span class="gauge-cell"><Gauge percent={s.status === "no_data" ? null : gauge(s)} /></span>
            <span class="lvl" class:muted={s.status === "no_data"}>{level(s)} <small>m</small></span>
            <span class="when">{when(s)}</span>
          </a>
        {:else}
          <p class="empty-note">Tiada stesen sepadan dengan carian ini.</p>
        {/each}
        {#if hidden > 0}
          <div class="more">
            <button onclick={() => (showAll = true)}>Tunjuk {hidden} stesen lagi</button>
          </div>
        {/if}
      </div>
    </section>
  {/if}

  <p class="source-note">
    Sumber data: JPS Malaysia —
    <a href="https://publicinfobanjir.water.gov.my" target="_blank" rel="noreferrer">
      Public Infobanjir</a>. Aras dalam meter. Petunjuk: Normal, Waspada, Amaran, Bahaya.
  </p>
</main>
