<script lang="ts">
  import "@fontsource-variable/inter/wght.css";
  import "@fontsource-variable/space-grotesk/wght.css";
  import "../app.css";
  import Moon from "@lucide/svelte/icons/moon";
  import Sun from "@lucide/svelte/icons/sun";
  import { onMount } from "svelte";
  import { getTheme, initTheme, toggleTheme } from "$lib/theme.svelte";
  import { getSession, initAuth } from "$lib/auth.svelte";

  let { children } = $props();

  onMount(() => {
    initTheme();
    initAuth();
  });

  const dark = $derived(getTheme() === "dark");
  const title = $derived(dark ? "Tukar ke tema cerah" : "Tukar ke tema gelap");
  const loggedIn = $derived(getSession() !== null);
</script>

<header class="site">
  <div class="wrap brand">
    <a class="logo-link" href="/" aria-label="Infobanjir — laman utama">
      <svg class="logo" viewBox="0 0 40 40" aria-hidden="true">
        <rect class="mark" width="40" height="40" rx="10" />
        <path class="w1" d="M8 17c4-4 8-4 12 0s8 4 12 0" fill="none" stroke-width="2.5" stroke-linecap="round" />
        <path class="w2" d="M8 25c4-4 8-4 12 0s8 4 12 0" fill="none" stroke-width="2.5" stroke-linecap="round" />
      </svg>
    </a>
    <div>
      <h1>Infobanjir</h1>
      <div class="sub">Aras air sungai · Kelantan</div>
    </div>
    <div class="live"><span class="pulse"></span> Langsung · 15 minit</div>
    <nav class="header-nav">
      {#if loggedIn}
        <a class="nav-link" href="/account">Akaun</a>
      {:else}
        <a class="nav-link" href="/login">Log masuk</a>
      {/if}
      <button class="theme-toggle" onclick={toggleTheme} title={title} aria-label={title}>
        {#if dark}<Sun size={20} />{:else}<Moon size={20} />{/if}
      </button>
    </nav>
  </div>
</header>

{@render children()}

<footer class="site-footer">
  <div class="wrap">
    <div class="foot-info">
      <span>
        Sumber data:
        <a href="https://publicinfobanjir.water.gov.my" target="_blank" rel="noreferrer">JPS Malaysia — Public Infobanjir</a>
      </span>
      <span>Aras dalam meter · Petunjuk: Normal, Waspada, Amaran, Bahaya</span>
    </div>
    <nav class="foot-links" aria-label="Pautan kaki">
      <a href="/privasi">Notis Privasi</a>
    </nav>
  </div>
</footer>
