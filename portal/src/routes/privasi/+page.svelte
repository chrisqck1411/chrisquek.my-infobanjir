<script lang="ts">
  // Static BM privacy notice. Contact: update the email below.
  const CONTACT = "chrisqck@gmail.com";
</script>

<main class="wrap narrow">
  <div class="panel">
    <h3>Notis Privasi</h3>
    <p class="loc">Infobanjir (infobanjir.chrisquek.my)</p>

    <h4>Data yang kami kumpul</h4>
    <ul>
      <li><b>Alamat emel</b> — untuk log masuk (pautan magic) dan penghantaran amaran.</li>
      <li><b>ID chat Telegram</b> — untuk menghantar amaran banjir yang anda langgan.</li>
      <li><b>Senarai stesen dilanggan</b> — stesen yang anda pilih sendiri.</li>
      <li><b>Rekod penghantaran amaran</b> — untuk mengesan penghantaran gagal.</li>
    </ul>

    <h4>Kami tidak kumpul</h4>
    <ul>
      <li>Kata laluan (tiada kata laluan dalam sistem ini).</li>
      <li>Nama, nombor telefon, lokasi atau sebarang data profil.</li>
      <li>Skrip penjejak atau analitik pihak ketiga.</li>
    </ul>

    <h4>Tujuan penggunaan</h4>
    <p>
      Data anda digunakan semata-mata untuk menghantar pautan log masuk dan
      amaran aras air untuk stesen yang anda langgan. Data aras air datangnya
      daripada JPS Malaysia (Public Infobanjir) dan bukan data peribadi anda.
    </p>

    <h4>Simpanan &amp; pemprosesan</h4>
    <p>
      Data disimpan dalam Supabase (Singapura) dan diproses oleh Cloudflare.
      Rekod disimpan selagi akaun anda wujud. Memadam akaun memadamkan semua
      data anda serta-merta.
    </p>

    <h4>Hak anda</h4>
    <ul>
      <li>Meminta salinan, pembetulan, atau pemadaman data anda pada bila-bila masa.</li>
      <li>Padam langganan stesen sendiri bila-bila masa.</li>
      <li>Hubungi: <a href="mailto:{CONTACT}">{CONTACT}</a></li>
    </ul>

    <h4>Keselamatan</h4>
    <p>
      Semua trafik melalui HTTPS. Akses pangkalan data terhad oleh dasar
      keselamatan peringkat baris (RLS) — setiap pengguna hanya boleh melihat
      dan mengubah data miliknya sendiri.
    </p>

    <p class="note">Kemas kini terakhir: Disember 2026.</p>
  </div>
</main>

<style>
  .narrow {
    max-width: 40rem;
    margin-top: 2rem;
  }
  h4 {
    margin: 1.1rem 0 0.35rem;
    font-size: 0.95rem;
  }
  p, li {
    font-size: 0.88rem;
  }
  ul {
    padding-left: 1.2rem;
    margin: 0.3rem 0;
  }
  .note {
    font-size: 0.78rem;
    color: var(--dim);
    margin-top: 1.2rem;
  }
</style>
