const DEADLINE = new Date("2027-01-06T23:59:00+08:00");
const MAX = 30 * 1024 * 1024;
const KEY = "casting-ms-sesi";   // disimpan supaya tidak terdaftar/terunggah dua kali
const $ = id => document.getElementById(id);
const form = $("form"), msg = $("msg"), button = $("kirim");
let session = null, registering = null;
const done = new Set(), busy = new Set();

if (CONFIG.BRIEF_URL) {
  $("brief").hidden = false;
  $("brief").querySelector("a").href = CONFIG.BRIEF_URL;
}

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

// tombol dan status untuk setiap senario
const parts = boxes.map((box, i) => {
  const send = document.createElement("button");
  send.type = "button"; send.className = "hantar"; send.textContent = `⬆ Hantar senario ${i + 1}`;
  const status = document.createElement("div");
  status.className = "msg"; status.setAttribute("role", "status");
  const bar = document.createElement("progress");
  bar.max = 100; bar.hidden = true;
  box.append(status, bar, send);
  send.addEventListener("click", () => sendScene(i));
  return { box, send, status, bar };
});

function lock(i, on) {
  const { box, send } = parts[i];
  box.classList.toggle("sending", on);
  box.querySelector(".rec").disabled = on;
  send.disabled = on;
  on ? locked.add(i) : locked.delete(i);
}

function lockDetails() {
  form.querySelectorAll("input:not([type=file]):not([name=cara]),select,textarea").forEach(el => el.disabled = true);
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...session, done: [...done] })); } catch (e) {}
}

let speed = 150000;   // bait sesaat, dikemas kini selepas setiap muat naik
function markDone(i) {
  done.add(i); if (!recorded[i]) parts[i].box.querySelector(".timer").textContent = "";
  $("total").value = done.size; $("total").hidden = false; lock(i, false);
  parts[i].status.textContent = "✓ Sudah dimuat naik. Boleh diganti sebelum tarikh tutup.";
  if (done.size === 4) {
    button.disabled = true; $("semua").disabled = true;
    document.querySelector("main").hidden = true;
    $("terima").hidden = false;
    scrollTo(0, 0);
    $("terima").querySelector("h1").focus({ preventScroll: true });
  } else {
    msg.textContent = `${done.size} daripada 4 senario sudah dimuat naik.`;
  }
}

// data diri disimpan sekali sahaja, walaupun beberapa senario dihantar serentak
function register() {
  if (session) return Promise.resolve();
  if (!form.reportValidity()) return Promise.reject(new Error("Lengkapkan maklumat anda dan tandakan persetujuan dahulu"));
  if (!registering) {
    const data = { ...Object.fromEntries(new FormData(form)), nda_url: CONFIG.NDA_URL };
    registering = api({ action: "daftar", data })
      .then(out => { session = { id: out.id, token: out.token }; lockDetails(); save(); })
      .finally(() => registering = null);
  }
  return registering;
}

async function sendScene(i) {
  const { status } = parts[i];
  if (done.has(i) || busy.has(i)) return;
  if (Date.now() > DEADLINE) { status.textContent = "Penyertaan telah ditutup."; return; }
  const file = recorded[i];
  if (active && active.button === parts[i].box.querySelector(".rec")) { status.textContent = "Hentikan rakaman dahulu."; return; }
  if (!file) { status.textContent = "Belum ada rakaman."; return; }
  if (tooShort[i] && !form.classList.contains("mode-telefon")) { status.textContent = "Rakaman belum memenuhi tempoh 40 saat–5 minit."; return; }
  if (file.size > MAX) { status.textContent = "Fail melebihi 30 MB."; return; }
  if (!CONFIG.API_URL) { status.textContent = "Borang belum disambungkan (API_URL kosong)."; return; }
  if (!CONFIG.NDA_URL) { status.textContent = "Pautan NDA belum tersedia."; return; }

  busy.add(i); lock(i, true);
  status.textContent = "Memuat naik... anda boleh teruskan ke senario lain. Jangan tutup halaman ini.";
  const { bar } = parts[i], start = Date.now(), bytes = file.size * 4 / 3;
  const show = () => {
    const pct = Math.min(95, Math.round((Date.now() - start) / 10 / (bytes / speed + 5)));
    bar.value = pct;
    status.textContent = pct < 95 ? `Memuat naik... kira-kira ${pct}%. Jangan tutup halaman ini.`
      : "Hampir siap, sila tunggu. Jangan tutup halaman ini.";
  };
  bar.hidden = false; show();
  const timer = setInterval(() => {
    show();
    if (form.classList.contains("mode-telefon")) msg.textContent = status.textContent;
  }, 500);
  $("total").value = done.size; $("total").hidden = false;
  try {
    await register();
    await api({ action: "upload", id: session.id, token: session.token, scene: i,
                ext: file.name.split(".").pop().toLowerCase(), data: await toBase64(file) });
    clearInterval(timer);
    speed = bytes / Math.max(1, (Date.now() - start) / 1000);
    markDone(i); save();
  } catch (err) {
    clearInterval(timer);
    lock(i, false);
    status.textContent = `Gagal: ${err.message}. Tekan butang Hantar untuk cuba lagi.`;
    if (err.message === "Penyertaan tidak dijumpai") {   // data di spreadsheet sudah dihapus
      try { localStorage.removeItem(KEY); } catch (e) {}
      status.textContent = "Penyertaan lama tidak dijumpai. Sila muat semula halaman.";
    }
  } finally { clearInterval(timer); bar.hidden = true; busy.delete(i); }
}

// barisan hantar: satu fail pada satu masa supaya tidak membebankan internet
const queued = new Set();
let queue = Promise.resolve();
function autoSend(i) {
  done.delete(i); $("total").value = done.size;
  button.disabled = $("semua").disabled = false;
  if (queued.has(i)) return;
  queued.add(i);
  parts[i].status.textContent = "Menunggu giliran untuk dimuat naik...";
  queue = queue.then(() => { queued.delete(i); return sendScene(i); }).catch(() => {}).then(finishPhone);
}
// mod telefon: selesai sebaik sahaja semua fail yang dipilih sudah masuk
function finishPhone() {
  if (!form.classList.contains("mode-telefon") || queued.size || active) return;
  const failed = [0, 1, 2, 3].find(i => recorded[i] && !done.has(i));
  if (failed !== undefined) msg.textContent = parts[failed].status.textContent;
  else if (done.size) showThanks();
}
function showThanks() {
  document.querySelector("main").hidden = true;
  $("terima").hidden = false;
  scrollTo(0, 0);
}
$("ganti").addEventListener("click", () => {
  $("terima").hidden = true;
  document.querySelector("main").hidden = false;
});

// butang bawah: hantar semua yang belum
form.addEventListener("submit", e => {
  e.preventDefault();
  const rest = [0, 1, 2, 3].filter(i => !done.has(i) && !busy.has(i));
  const missing = rest.find(i => !recorded[i] || tooShort[i]);
  if (form.classList.contains("mode-telefon")) {
    const picked = rest.filter(i => recorded[i]);
    if (!picked.length) msg.textContent = "Pilih fail dahulu.";
    picked.forEach(autoSend);
    return;
  }
  if (missing !== undefined) { msg.textContent = `Senario ${missing + 1} belum ada rakaman 40 saat–5 minit.`; return; }
  rest.forEach(autoSend);
});

window.addEventListener("beforeunload", e => { if (busy.size || queued.size) e.preventDefault(); });

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) {
    session = { id: saved.id, token: saved.token };
    lockDetails();
    saved.done.forEach(markDone);
    if (!saved.done.length) msg.textContent = `Maklumat anda sudah disimpan.`;
  }
} catch (e) {}

if (!CONFIG.NDA_URL) msg.textContent = "Pautan NDA belum tersedia, jadi borang belum boleh dihantar.";
else $("nda").href = CONFIG.NDA_URL;

// pilihan cara rakaman: di laman web atau dengan telefon
const MODE = "casting-ms-cara";
function setMode(mode) {
  if (active && active.button) active.stop();
  $("audio").hidden = false;
  form.classList.toggle("mode-web", mode === "web");
  form.classList.toggle("mode-telefon", mode === "telefon");
  try { localStorage.setItem(MODE, mode); } catch (e) {}
}
form.querySelectorAll("[name=cara]").forEach(r => r.addEventListener("change", () => setMode(r.value)));
try {
  const radio = form.querySelector(`[name=cara][value="${localStorage.getItem(MODE)}"]`);
  if (radio) { radio.checked = true; setMode(radio.value); }
  else if (session) { form.querySelector("[name=cara][value=web]").checked = true; setMode("web"); }
} catch (e) {}

function tick() {
  const ms = DEADLINE - Date.now();
  if (ms <= 0) {
    button.disabled = true; parts.forEach(p => p.send.disabled = true);
    $("countdown").textContent = "Penyertaan telah ditutup."; return;
  }
  $("countdown").textContent = `Tinggal ${Math.floor(ms / 864e5)} hari ${Math.floor(ms / 36e5) % 24} jam`;
}
tick(); setInterval(tick, 60000);
