<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { getTheme, initTheme, toggleTheme } from "$lib/theme.svelte";

  let { children } = $props();

  onMount(() => initTheme());

  const icon = $derived(getTheme() === "dark" ? "☀️" : "🌙");
  const title = $derived(
    getTheme() === "dark" ? "Tukar ke tema cerah" : "Tukar ke tema gelap",
  );
</script>

<header class="site">
  <div class="wrap brand">
    <div class="logo">🌊</div>
    <div>
      <h1>Infobanjir Kelantan</h1>
      <div class="sub">Pemantauan aras air sungai · JPS Malaysia</div>
    </div>
    <div class="live"><span class="pulse"></span> Langsung · 15 minit</div>
    <button class="theme-toggle" onclick={toggleTheme} title={title} aria-label={title}>
      {icon}
    </button>
  </div>
</header>

{@render children()}
