<script lang="ts">
  import { onMount } from "svelte";
  import {
    attentionNote,
    formatMyt,
    formatMytShort,
    gaugePercent,
    mineSubtitle,
    statusLabelBm,
    unsubscribedNotice,
    type StationRow,
    type StationStatus,
  } from "$shared";
  import { fetchStations, getTelegramLink } from "$lib/supabase";
  import { authReady, getSession } from "$lib/auth.svelte";
  import {
    clearSubscriptions,
    getScope,
    getSubscribedKeys,
    loadSubscriptions,
    setScope,
    setSubscribed,
    subscriptionsLoaded,
    type Scope,
  } from "$lib/subscriptions.svelte";
  import { STATUS_ORDER } from "$lib/status";
  import Gauge from "$lib/components/Gauge.svelte";
  import StatusMark from "$lib/components/StatusMark.svelte";
  import Bell from "@lucide/svelte/icons/bell";
  import Check from "@lucide/svelte/icons/check";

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

  let actionError: string | null = $state(null);
  let busyKey: string | null = $state(null);
  let telegramLinked: boolean | null = $state(null);

  onMount(async () => {
    try {
      stations = await fetchStations("KEL");
    } catch (e) {
      error = String(e);
    } finally {
      loading = false;
    }
  });

  const session = $derived(getSession());
  const signedIn = $derived(session !== null);
  const subscribed = $derived(getSubscribedKeys());

  $effect(() => {
    const s = session;
    if (!s) {
      clearSubscriptions();
      telegramLinked = null;
      return;
    }
    loadSubscriptions(s.access_token).catch((e) => {
      actionError = `Gagal memuatkan langganan: ${e}`;
    });
    getTelegramLink(s.access_token, s.user.id)
      .then((link) => (telegramLinked = link !== null))
      .catch(() => (telegramLinked = null));
  });

  // Hold the page back until we know who is looking, so a signed-in user
  // never sees the full list flash before their own stations appear.
  const waiting = $derived(
    loading || !authReady() || (signedIn && !subscriptionsLoaded()),
  );

  const mineCount = $derived(stations.filter((s) => subscribed.has(s.key)).length);
  const scope: Scope = $derived(
    signedIn && mineCount > 0 ? (getScope() ?? "mine") : "all",
  );
  const mine = $derived(scope === "mine");

  const base = $derived(
    mine ? stations.filter((s) => subscribed.has(s.key)) : stations,
  );

  const districts = $derived([...new Set(base.map((s) => s.district))].sort());
  const basins = $derived([...new Set(base.map((s) => s.main_basin))].sort());

  const counts = $derived.by(() => {
    const c: Record<StationStatus, number> = {
      normal: 0,
      alert: 0,
      warning: 0,
      danger: 0,
      no_data: 0,
    };
    for (const s of base) c[s.status]++;
    return c;
  });

  const attentionCount = $derived(counts.danger + counts.warning + counts.alert);

  const scoped = $derived(
    base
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
  // the same stations stay in the list.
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

  // Stations needing attention that the user does not follow (signed-in, "mine" view).
  const unfollowed = $derived(
    mine
      ? stations
          .filter((s) => ATTENTION.has(s.status) && !subscribed.has(s.key))
          .toSorted((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
      : [],
  );
  const notice = $derived(unsubscribedNotice(unfollowed));

  const lastUpdated = $derived(
    stations.reduce<string | null>(
      (acc, s) =>
        s.last_source_ts && (!acc || s.last_source_ts > acc)
          ? s.last_source_ts
          : acc,
      null,
    ),
  );

  function chooseScope(next: Scope): void {
    setScope(next);
    statusFilter = "all";
    districtFilter = "all";
    basinFilter = "all";
    search = "";
    showAll = false;
  }

  async function toggleBell(s: StationRow): Promise<void> {
    if (busyKey) return;
    busyKey = s.key;
    actionError = null;
    try {
      await setSubscribed(s.key, !subscribed.has(s.key));
    } catch (e) {
      actionError = `Tidak dapat menukar langganan: ${e}`;
    } finally {
      busyKey = null;
    }
  }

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

{#snippet attentionSection()}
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
{/snippet}

{#snippet listSection()}
  <section class="section">
    <div class="section-head">
      <h2>{mine ? "Stesen yang dilanggan" : "Semua stesen"}</h2>
      <span class="hint">
        {#if signedIn}
          Loceng = amaran Telegram dihidupkan
        {:else}
          {filtered.length} stesen · disusun mengikut tahap risiko · skala: biasa → Bahaya
        {/if}
      </span>
    </div>
    <div class="rows">
      {#each visible as s (s.key)}
        {@const on = subscribed.has(s.key)}
        <div class="row-item">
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
          {#if signedIn}
            <button
              class="bell"
              class:on
              aria-pressed={on}
              aria-label="{on ? 'Henti langganan' : 'Langgan'} {s.name}"
              disabled={busyKey === s.key}
              onclick={() => toggleBell(s)}
            >
              <Bell size={20} />
            </button>
          {/if}
        </div>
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
{/snippet}

<main class="wrap">
  {#if error}
    <p class="error">{error}</p>
  {:else if waiting}
    <p style="margin-top: 2rem; color: var(--dim);">Memuatkan data stesen…</p>
  {:else}
    <section class="hero">
      <div class="hero-top">
        <div>
          <h1>{mine ? "Stesen saya" : "Keadaan sungai di Kelantan"}</h1>
          <p>
            {#if mine}
              {mineSubtitle(mineCount, stations.length, attentionCount)}
            {:else if attentionCount === 0}
              Tiada stesen yang perlu diberi perhatian.
            {:else}
              {attentionCount} daripada {stations.length} stesen perlu diberi perhatian.
            {/if}
            Data daripada JPS Malaysia, {lastUpdated ? formatMyt(new Date(lastUpdated)) : "—"}.
          </p>
        </div>
        {#if signedIn && telegramLinked === true}
          <span class="tg-pill"><Check size={16} />Telegram dipautkan</span>
        {:else if signedIn && telegramLinked === false}
          <a class="tg-pill warn" href="/account"><Bell size={16} />Pautkan Telegram untuk terima amaran</a>
        {/if}
      </div>

      {#if actionError}
        <p class="error" role="alert">{actionError}</p>
      {/if}

      {#if signedIn && mineCount === 0}
        <div class="info-banner">
          <Bell size={20} />
          <p>
            Anda belum melanggan mana-mana stesen. Tekan loceng pada sesebuah stesen untuk
            menerima amaran Telegram apabila paras air naik.
          </p>
        </div>
      {:else if signedIn}
        <div class="scope-bar">
          <div class="scope" role="group" aria-label="Skop paparan">
            <button aria-pressed={mine} onclick={() => chooseScope("mine")}>
              Stesen saya · {mineCount}
            </button>
            <button aria-pressed={!mine} onclick={() => chooseScope("all")}>
              Semua stesen · {stations.length}
            </button>
          </div>
          <a class="btn ghost" href="/account">Urus langganan</a>
        </div>
      {/if}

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
          placeholder={mine ? "Cari dalam stesen saya…" : "Cari stesen atau sungai…"}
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

    {#if mine}
      {@render listSection()}
      {@render attentionSection()}
      {#if notice}
        <section class="notice" aria-label="Stesen yang tidak dilanggan">
          <div class="notice-text">
            <StatusMark status={unfollowed[0]!.status} />
            <p><strong>{notice[0]}</strong> — {notice[1]}</p>
          </div>
          <div class="notice-actions">
            {#if unfollowed.length === 1}
              <button
                class="btn ghost"
                disabled={busyKey === unfollowed[0]!.key}
                onclick={() => toggleBell(unfollowed[0]!)}
              >
                Langgan
              </button>
            {/if}
            <button class="btn" onclick={() => chooseScope("all")}>
              Lihat semua stesen · {stations.length}
            </button>
          </div>
        </section>
      {/if}
    {:else}
      {@render attentionSection()}
      {@render listSection()}
    {/if}
  {/if}

  <p class="source-note">
    Sumber data: JPS Malaysia —
    <a href="https://publicinfobanjir.water.gov.my" target="_blank" rel="noreferrer">
      Public Infobanjir</a>. Aras dalam meter. Petunjuk: Normal, Waspada, Amaran, Bahaya.
  </p>
</main>
