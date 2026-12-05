<script lang="ts">
  import uPlot from "uplot";
  import "uplot/dist/uPlot.min.css";
  import { chartMytLabels, chartScale, statusLabelBm, type ChartThresholds } from "$shared";
  import { getTheme } from "$lib/theme.svelte";

  let {
    timestamps,
    levels,
    thresholds,
  }: {
    timestamps: number[];
    levels: (number | null)[];
    thresholds: ChartThresholds;
  } = $props();

  let container: HTMLDivElement | undefined = $state();

  const scale = $derived(chartScale(levels, thresholds));
  const summary = $derived.by(() => {
    const data = levels.filter((v): v is number => v !== null);
    if (data.length === 0) return "Tiada data graf.";
    return `Carta aras air: antara ${Math.min(...data).toFixed(2)} dan ${Math.max(...data).toFixed(2)} m.`;
  });

  const FONT = "12px 'Inter Variable', system-ui, sans-serif";

  $effect(() => {
    const sc = scale;
    if (!container || !sc || timestamps.length === 0) return;
    // Reading the theme re-runs this effect when the toggle flips.
    void getTheme();

    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => css.getPropertyValue(name).trim();
    const dim = token("--dim");
    const grid = token("--chart-grid");
    const px = uPlot.pxRatio;

    const zones = [
      { key: "alert", fill: token("--band-alert"), line: token("--st-alert"), text: token("--tint-alert-fg") },
      { key: "warning", fill: token("--band-warning"), line: token("--st-warning"), text: token("--tint-warning-fg") },
      { key: "danger", fill: token("--band-danger"), line: token("--st-danger"), text: token("--tint-danger-fg") },
    ] as const;

    const opts: uPlot.Options = {
      width: container.clientWidth,
      height: container.clientWidth < 480 ? 240 : 380,
      tzDate: (ts) => uPlot.tzDate(new Date(ts * 1000), "Asia/Kuala_Lumpur"),
      cursor: { drag: { x: true, y: false } },
      legend: { show: false },
      scales: {
        // uPlot pads a lone x value by about 2.7 years; give it a 1 hour window.
        x: {
          range: () => {
            const first = timestamps[0]!;
            const last = timestamps[timestamps.length - 1]!;
            return first === last ? [first - 1800, last + 1800] : [first, last];
          },
        },
        y: { range: () => [sc.min, sc.max] },
      },
      series: [
        {},
        {
          label: "Aras air (m)",
          stroke: token("--chart-line"),
          width: 3,
          points: { show: false },
        },
      ],
      axes: [
        {
          font: FONT,
          stroke: dim,
          size: 50,
          grid: { stroke: grid, width: 1 },
          ticks: { stroke: grid, width: 1 },
          values: (_u, vals) => chartMytLabels(vals),
        },
        {
          font: FONT,
          size: 56,
          stroke: dim,
          grid: { stroke: grid, width: 1 },
          ticks: { stroke: grid, width: 1 },
          splits: () => sc.ticks,
          values: (_u, vals) => vals.map((v) => v.toFixed(sc.decimals)),
        },
      ],
      hooks: {
        // Shaded warning zones sit behind the grid and the line.
        drawClear: [
          (u) => {
            const { left, width } = u.bbox;
            const lo = u.scales.y!.min!;
            const hi = u.scales.y!.max!;
            const bounds = zones.map((z) => thresholds[z.key]);
            zones.forEach((z, i) => {
              const from = bounds[i];
              if (from === null || from === undefined) return;
              const upper = bounds.slice(i + 1).find((b) => b !== null && b !== undefined);
              const to = upper ?? hi;
              const a = Math.max(from, lo);
              const b = Math.min(to, hi);
              if (b <= a) return;
              const yTop = u.valToPos(b, "y", true);
              const yBottom = u.valToPos(a, "y", true);
              u.ctx.fillStyle = z.fill;
              u.ctx.fillRect(left, yTop, width, yBottom - yTop);
            });
          },
        ],
        // Threshold lines with labels, and the latest reading, over the line.
        draw: [
          (u) => {
            const { ctx } = u;
            const { left, width } = u.bbox;
            ctx.save();
            ctx.font = `600 ${12 * px}px 'Inter Variable', system-ui, sans-serif`;
            ctx.textAlign = "right";
            for (const line of sc.lines) {
              const z = zones.find((x) => x.key === line.key)!;
              const y = u.valToPos(line.value, "y", true);
              ctx.strokeStyle = z.line;
              ctx.lineWidth = 1.5 * px;
              ctx.setLineDash([5 * px, 4 * px]);
              ctx.beginPath();
              ctx.moveTo(left, y);
              ctx.lineTo(left + width, y);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = z.text;
              ctx.fillText(
                `${statusLabelBm[line.key]} ${line.value} m`,
                left + width - 8 * px,
                y - 6 * px,
              );
            }

            let last = levels.length - 1;
            while (last >= 0 && levels[last] === null) last--;
            if (last >= 0) {
              const x = u.valToPos(timestamps[last]!, "x", true);
              const y = u.valToPos(levels[last] as number, "y", true);
              ctx.beginPath();
              ctx.arc(x, y, 6 * px, 0, Math.PI * 2);
              ctx.fillStyle = token("--chart-line");
              ctx.fill();
              ctx.lineWidth = 3 * px;
              ctx.strokeStyle = token("--card");
              ctx.stroke();
            }
            ctx.restore();
          },
        ],
      },
    };

    const chart = new uPlot(opts, [timestamps, levels], container);
    const onResize = () =>
      chart.setSize({
        width: container!.clientWidth,
        height: container!.clientWidth < 480 ? 240 : 380,
      });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      chart.destroy();
    };
  });
</script>

{#if timestamps.length === 0 || !scale}
  <p style="color: var(--dim);">Tiada data graf.</p>
{:else}
  <div class="chart" bind:this={container} role="img" aria-label={summary}></div>
{/if}

<style>
  .chart {
    width: 100%;
  }
</style>
