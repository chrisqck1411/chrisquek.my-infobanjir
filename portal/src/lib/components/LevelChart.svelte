<script lang="ts">
  import uPlot from "uplot";
  import "uplot/dist/uPlot.min.css";

  let {
    timestamps,
    levels,
  }: { timestamps: number[]; levels: (number | null)[] } = $props();

  let container: HTMLDivElement | undefined = $state();
  const HEIGHT = 280;

  $effect(() => {
    if (!container || timestamps.length === 0) return;

    const opts: uPlot.Options = {
      width: container.clientWidth,
      height: HEIGHT,
      cursor: { drag: { x: true, y: false } },
      series: [
        {},
        {
          label: "Aras air (m)",
          stroke: "#0c6fa4",
          width: 2,
          points: { size: 4 },
        },
      ],
      axes: [
        {},
        {
          size: 55,
          values: (u, vals) => vals.map((v) => v.toFixed(1)),
        },
      ],
    };

    const chart = new uPlot(opts, [timestamps, levels], container);
    const onResize = () =>
      chart.setSize({ width: container!.clientWidth, height: HEIGHT });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      chart.destroy();
    };
  });
</script>

{#if timestamps.length === 0}
  <p>Tiada data graf.</p>
{:else}
  <div bind:this={container}></div>
{/if}

<style>
  div {
    width: 100%;
  }
</style>
