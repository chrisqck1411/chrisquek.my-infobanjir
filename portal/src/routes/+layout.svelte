<script lang="ts">
  import "@fontsource-variable/inter/wght.css";
  import "../app.css";
  import { onMount } from "svelte";
  import { getTheme, initTheme, toggleTheme } from "$lib/theme.svelte";
  import { getSession, initAuth } from "$lib/auth.svelte";

  let { children } = $props();

  onMount(() => {
    initTheme();
    initAuth();
  });

  const icon = $derived(getTheme() === "dark" ? "☀️" : "🌙");
  const title = $derived(
    getTheme() === "dark" ? "Tukar ke tema cerah" : "Tukar ke tema gelap",
  );
  const loggedIn = $derived(getSession() !== null);
</script>

<header class="site">
  <div class="wrap brand">
    <a class="logo-link" href="/">
      <div class="logo">🌊</div>
    </a>
    <div>
      <h1>Infobanjir Kelantan</h1>
      <div class="sub">Pemantauan aras air sungai · JPS Malaysia</div>
    </div>
    <div class="live"><span class="pulse"></span> Langsung · 15 minit</div>
    <nav class="header-nav">
      {#if loggedIn}
        <a class="nav-link" href="/account">Akaun</a>
      {:else}
        <a class="nav-link" href="/login">Log masuk</a>
      {/if}
      <button class="theme-toggle" onclick={toggleTheme} title={title} aria-label={title}>
        {icon}
      </button>
    </nav>
  </div>
</header>

{@render children()}

<footer class="site-footer">
  <div class="wrap">
    <span>Sumber data: <a href="https://publicinfobanjir.water.gov.my" target="_blank" rel="noreferrer">JPS Malaysia — Public Infobanjir</a></span>
    <span class="spacer"></span>
    <a href="/privasi">Notis Privasi</a>
  </div>
</footer>
