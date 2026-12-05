<script lang="ts">
  /** Threshold gauge: fixed zones at 70/80/90%, marker at `percent`. */
  let {
    percent,
    size = "sm",
    labels = false,
  }: { percent: number | null; size?: "sm" | "lg"; labels?: boolean } = $props();
</script>

<div class="gauge {size}" class:empty={percent === null}>
  <div class="track">
    {#if percent !== null}
      <span class="marker" style="left:{percent}%"></span>
    {/if}
  </div>
  {#if labels}
    <ul class="legend" aria-label="Zon paras air">
      <li><i style="background:var(--zone-alert)"></i>Waspada</li>
      <li><i style="background:var(--zone-warning)"></i>Amaran</li>
      <li><i style="background:var(--zone-danger)"></i>Bahaya</li>
    </ul>
  {/if}
</div>

<style>
  .track {
    position: relative;
    border-radius: 999px;
    background: linear-gradient(
      90deg,
      var(--zone-normal) 0% 70%,
      var(--zone-alert) 70% 80%,
      var(--zone-warning) 80% 90%,
      var(--zone-danger) 90% 100%
    );
  }

  .sm .track { height: 0.5rem; }
  .lg .track { height: 0.75rem; }
  .empty .track { opacity: 0.45; }

  .marker {
    position: absolute;
    background: var(--ink);
    border-radius: 3px;
    transform: translateX(-50%);
  }

  .sm .marker { top: -0.25rem; width: 0.3rem; height: 1rem; }
  .lg .marker { top: -0.3rem; width: 0.375rem; height: 1.35rem; }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.78rem;
    color: var(--dim);
  }

  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }

  .legend i {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 3px;
  }
</style>
