<script lang="ts">
  import { goto } from "$app/navigation";
  import { getSession } from "$lib/auth.svelte";
  import { getClient } from "$lib/auth.svelte";

  let email = $state("");
  let sent = $state(false);
  let otp = $state("");
  let error: string | null = $state(null);
  let busy = $state(false);

  async function sendLink() {
    error = null;
    busy = true;
    const { error: err } = await getClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/account` },
    });
    busy = false;
    if (err) {
      error = err.message;
      return;
    }
    sent = true;
  }

  async function verifyCode() {
    error = null;
    busy = true;
    const { error: err } = await getClient().auth.verifyOtp({
      email,
      token: otp,
      type: "email",
    });
    busy = false;
    if (err) {
      error = err.message;
      return;
    }
    goto("/account");
  }

  // Already signed in? Straight to the account page.
  $effect(() => {
    if (getSession()) goto("/account");
  });
</script>

<main class="wrap narrow">
  <div class="panel">
    <h3>Log masuk</h3>
    <p class="loc">Masukkan emel anda. Kami akan hantar pautan log masuk.</p>

    {#if !sent}
      <form onsubmit={(e) => { e.preventDefault(); sendLink(); }}>
        <input
          class="field"
          type="email"
          bind:value={email}
          placeholder="emel@anda.com"
          required
          aria-label="Alamat emel"
        />
        <p class="note">
          Emel anda digunakan hanya untuk pautan log masuk dan amaran banjir
          yang anda langgan. Tiada kata laluan, tiada iklan.
        </p>
        <button class="btn" type="submit" disabled={busy || email === ""}>
          {busy ? "Menghantar…" : "Hantar pautan"}
        </button>
      </form>
    {:else}
      <p class="ok">📨 Semak emel anda — pautan log masuk telah dihantar.</p>
      <form onsubmit={(e) => { e.preventDefault(); verifyCode(); }}>
        <label class="note" for="otp">Atau masukkan kod 6 digit dari emel tersebut:</label>
        <input
          class="field"
          id="otp"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          bind:value={otp}
          placeholder="000000"
        />
        <button class="btn ghost" type="submit" disabled={busy || otp.length < 6}>
          {busy ? "Menyemak…" : "Sahkan kod"}
        </button>
      </form>
      <p class="note">
        Emel tak sampai? Semak folder spam, atau
        <a href="/login">hantar semula</a>.
      </p>
    {/if}

    {#if error}
      <p class="error">{error}</p>
    {/if}
  </div>
</main>

<style>
  .narrow {
    max-width: 30rem;
    margin-top: 2rem;
  }
  .field {
    width: 100%;
    padding: 0.65rem 0.8rem;
    border: 1px solid var(--card-line);
    border-radius: 10px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    margin: 0.4rem 0 0.8rem;
  }
  .note {
    font-size: 0.8rem;
    color: var(--dim);
    margin: 0.4rem 0 0.9rem;
  }
  .ok {
    font-weight: 600;
  }
</style>
