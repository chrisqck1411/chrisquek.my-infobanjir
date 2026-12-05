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
    <div class="zones" aria-hidden="true">
      <span style="left:70%">Waspada</span>
      <span style="left:80%">Amaran</span>
      <span style="left:90%">Bahaya</span>
    </div>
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

  .zones {
    position: relative;
    height: 1.1rem;
    margin-top: 0.5rem;
    font-size: 0.75rem;
    color: var(--dim);
  }

  .zones span {
    position: absolute;
    transform: translateX(-50%);
  }
</style>
