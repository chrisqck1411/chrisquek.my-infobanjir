<script lang="ts">
  import uPlot from "uplot";
  import "uplot/dist/uPlot.min.css";
  import { getTheme } from "$lib/theme.svelte";

  let {
    timestamps,
    levels,
  }: { timestamps: number[]; levels: (number | null)[] } = $props();

  let container: HTMLDivElement | undefined = $state();
  const HEIGHT = 280;

  $effect(() => {
    if (!container || timestamps.length === 0) return;
    // Theme read makes this effect re-run when the toggle flips.
    const dark = getTheme() === "dark";

    const opts: uPlot.Options = {
      width: container.clientWidth,
      height: HEIGHT,
      cursor: { drag: { x: true, y: false } },
      series: [
        {},
        {
          label: "Aras air (m)",
          stroke: dark ? "#22b8cf" : "#0e3a5d",
          width: 2,
          points: {
            size: 4,
            stroke: dark ? "#22b8cf" : "#0e3a5d",
            fill: dark ? "#13273a" : "#ffffff",
          },
        },
      ],
      axes: [
        {
          grid: { stroke: dark ? "#1d3a57" : "#e4e9ee", width: 1 },
          ticks: { stroke: dark ? "#1d3a57" : "#e4e9ee", width: 1 },
          stroke: dark ? "#7e93a6" : "#5c6b76",
        },
        {
          size: 55,
          grid: { stroke: dark ? "#1d3a57" : "#e4e9ee", width: 1 },
          ticks: { stroke: dark ? "#1d3a57" : "#e4e9ee", width: 1 },
          stroke: dark ? "#7e93a6" : "#5c6b76",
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
  <p style="color: var(--dim);">Tiada data graf.</p>
{:else}
  <div bind:this={container}></div>
{/if}

<style>
  div {
    width: 100%;
  }
</style>
