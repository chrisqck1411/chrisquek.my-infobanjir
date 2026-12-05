<script lang="ts">
  import { onMount } from "svelte";
  import { formatMyt, statusLabelBm, type StationRow, type StationStatus } from "$shared";
  import { fetchStations } from "$lib/supabase";
  import { STATUS_ORDER, statusBadgeClass } from "$lib/status";

  let stations: StationRow[] = $state([]);
  let error: string | null = $state(null);
  let loading = $state(true);

  let statusFilter: StationStatus | "all" = $state("all");
  let districtFilter = $state("all");
  let basinFilter = $state("all");
  let search = $state("");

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

  const filtered = $derived(
    stations
      .filter((s) => statusFilter === "all" || s.status === statusFilter)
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

  const lastUpdated = $derived(
    stations.reduce<string | null>(
      (acc, s) =>
        s.last_source_ts && (!acc || s.last_source_ts > acc) ? s.last_source_ts : acc,
      null,
    ),
  );
</script>

<div class="site-header">
  <div class="container">
    <h1>Infobanjir Kelantan</h1>
    <p>
      Pemantauan aras air sungai · Kemas kini sumber:
      {lastUpdated ? formatMyt(new Date(lastUpdated)) : "—"}
    </p>
  </div>
</div>

<main class="container">
  {#if error}
    <p class="error">{error}</p>
  {:else if loading}
    <p>Memuatkan data stesen…</p>
  {:else}
    <div>
      {#each (["danger", "warning", "alert", "no_data", "normal"] as const) as st}
        {#if counts[st] > 0}
          <button
            class="chip"
            onclick={() => (statusFilter = statusFilter === st ? "all" : st)}
          >
            <span class="dot dot-{st}"></span>
            {statusLabelBm[st]}: {counts[st]}
          </button>
        {/if}
      {/each}
    </div>

    <div class="controls">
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
      <input
        type="search"
        placeholder="Cari stesen / sungai…"
        bind:value={search}
        aria-label="Cari"
      />
    </div>

    <p>{filtered.length} stesen</p>

    <div class="station-list">
      {#each filtered as s (s.key)}
        <a class="station-card" href="/station/{encodeURIComponent(s.key)}">
          <div class="meta">
            <span class="name">{s.name}</span>
            <span class="sub">{s.district} · {s.sub_basin}</span>
          </div>
          <div class="side">
            <span class={statusBadgeClass[s.status]}>{statusLabelBm[s.status]}</span>
            <div class="level">
              {s.last_level === null ? "—" : `${s.last_level.toFixed(2)} m`}
            </div>
            <div class="time">
              {s.last_source_ts ? formatMyt(new Date(s.last_source_ts)) : "—"}
            </div>
          </div>
        </a>
      {/each}
    </div>
  {/if}

  <p class="source-note">
    Sumber data: JPS Malaysia —
    <a href="https://publicinfobanjir.water.gov.my" target="_blank" rel="noreferrer">
      Public Infobanjir</a>. Petunjuk aras: Normal, Waspada, Amaran, Bahaya.
  </p>
</main>
