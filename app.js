const DEADLINE = new Date("2027-01-07T11:59:00+07:00");
const MAX = 30 * 1024 * 1024;
const $ = id => document.getElementById(id);
const form = $("form"), msg = $("msg"), button = $("kirim");
let session = null;          // disimpan supaya upload gagal bisa diulang
const done = new Set();

if (CONFIG.BRIEF_URL) {
  $("brief").hidden = false;
  $("brief").querySelector("a").href = CONFIG.BRIEF_URL;
}

if (CONFIG.NDA_URL) {
  $("nda").href = CONFIG.NDA_URL;
  const opened = () => { $("setuju_nda").disabled = Boolean(session); $("ndaHint").hidden = true; };
  $("nda").addEventListener("click", opened);
  $("nda").addEventListener("auxclick", opened);
} else {
  $("ndaHint").textContent = "Pautan NDA belum tersedia, jadi borang belum boleh dihantar.";
  button.disabled = true;
}

function tick() {
  const ms = DEADLINE - Date.now();
  if (ms <= 0) { button.disabled = true; $("countdown").textContent = "Penyertaan telah ditutup."; return; }
  $("countdown").textContent = `Tinggal ${Math.floor(ms / 864e5)} hari ${Math.floor(ms / 36e5) % 24} jam`;
}
tick(); setInterval(tick, 60000);

async function api(body) {
  // text/plain menghindari CORS preflight, yang tidak didukung Apps Script
  const res = await fetch(CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
  return out;
}

const toBase64 = file => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result.split(",")[1]);
  r.onerror = reject;
  r.readAsDataURL(file);
});

// sekali sahaja bagi setiap pelayar
const SENT = "casting-ms-dihantar";
try {
  const id = localStorage.getItem(SENT);
  if (id) {
    button.disabled = true; $("semua").disabled = true;
    document.querySelectorAll(".rec").forEach(b => b.disabled = true);
    msg.textContent = `✓ Anda sudah menghantar penyertaan. ID rujukan: ${id}`;
  }
} catch (e) {}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!session && !$("setuju_nda").checked) { msg.textContent = "Sila baca dan setujui NDA dahulu."; return; }
  if (isRecording()) { msg.textContent = "Hentikan rakaman dahulu."; return; }
  const files = [0, 1, 2, 3].map(i => recorded[i]);
  const pendek = tooShort.findIndex(Boolean);
  if (pendek >= 0) { msg.textContent = `Rakaman senario ${pendek + 1} terlalu pendek.`; return; }
  const missing = files.findIndex(f => !f);
  if (missing >= 0) { msg.textContent = `Senario ${missing + 1} belum ada rakaman atau fail.`; return; }
  const bad = files.find(f => f.size > MAX || !/\.(wav|mp3)$/i.test(f.name));
  if (bad) { msg.textContent = `"${bad.name}" mestilah WAV atau MP3 dan tidak melebihi 30 MB.`; return; }
  if (!CONFIG.API_URL) { msg.textContent = "Borang belum disambungkan (API_URL kosong)."; return; }

  button.disabled = true;
  try {
    if (!session) {
      msg.textContent = "Menyimpan maklumat anda...";
      session = await api({ action: "daftar", data: { ...Object.fromEntries(new FormData(form)), nda_url: CONFIG.NDA_URL } });
      // kunci data diri setelah tersimpan
      form.querySelectorAll("input:not([type=file]),select,textarea").forEach(el => el.disabled = true);
    }
    for (let i = 0; i < 4; i++) {
      if (done.has(i)) continue;
      msg.textContent = `Memuat naik fail ${i + 1} daripada 4. Jangan tutup halaman ini.`;
      await api({ action: "upload", id: session.id, token: session.token, scene: i,
                  ext: files[i].name.split(".").pop().toLowerCase(), data: await toBase64(files[i]) });
      done.add(i);
      document.querySelector(`[data-scene="${i}"] .rec`).disabled = true;
      document.querySelector(`[data-scene="${i}"] .timer`).textContent = "✓ Sudah dimuat naik";
    }
    msg.textContent = `✓ Penyertaan diterima. ID rujukan anda: ${session.id}`;
    $("semua").disabled = true;
    try { localStorage.setItem(SENT, session.id); } catch (e) {}
  } catch (err) {
    msg.textContent = `Gagal: ${err.message}. Tekan butang sekali lagi untuk mencuba semula.`;
    button.disabled = false;
  }
});
