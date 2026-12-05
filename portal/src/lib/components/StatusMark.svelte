<script lang="ts">
  import type { StationStatus } from "$shared";

  let { status }: { status: StationStatus } = $props();
</script>

<!-- Shape carries the status as well as colour: octagon, triangle, diamond, circle, ring. -->
<span class="mark mark-{status}" aria-hidden="true"></span>

<style>
  .mark {
    display: inline-block;
    width: 0.75rem;
    height: 0.75rem;
    flex-shrink: 0;
    box-sizing: border-box;
  }

  .mark-danger {
    background: var(--st-danger);
    clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%);
  }

  .mark-warning {
    background: var(--st-warning);
    clip-path: polygon(50% 0, 100% 100%, 0 100%);
  }

  .mark-alert {
    background: var(--st-alert);
    clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
  }

  .mark-normal {
    background: var(--st-normal);
    border-radius: 50%;
  }

  .mark-no_data {
    border: 2px solid var(--st-nodata);
    border-radius: 50%;
  }
</style>
