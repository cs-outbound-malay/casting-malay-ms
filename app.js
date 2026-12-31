const DEADLINE = new Date("2027-01-06T23:59:00+08:00");
const MAX = 30 * 1024 * 1024;
const KEY = "casting-ms-sesi";   // disimpan supaya tidak terdaftar/terunggah dua kali
const $ = id => document.getElementById(id);
const form = $("form"), msg = $("msg"), button = $("kirim");
let session = null, registering = null;
// kod rujukan daripada ?ref=..., dibuang daripada bar alamat
let ref = "";
try {
  const url = new URL(location.href);
  ref = localStorage.getItem("casting-ms-ref") || (url.searchParams.get("ref") || "").slice(0, 50);
  if (ref) localStorage.setItem("casting-ms-ref", ref);
  if (url.searchParams.has("ref")) { url.searchParams.delete("ref"); history.replaceState(null, "", url); }
} catch (e) {}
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

function lockDetails(on = true) {
  form.querySelectorAll("input,select,textarea").forEach(el => el.disabled = on);
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...session, done: [...done] })); } catch (e) {}
}

function markDone(i) {
  done.add(i); lock(i, false); paint();
  parts[i].send.textContent = `⬆ Hantar semula senario ${i + 1}`;
  parts[i].status.textContent = "✓ Sudah dimuat naik";
  if (done.size === 4) {
    msg.textContent = "✓ Terima kasih! Penyertaan lengkap anda telah kami terima. Anda masih boleh rakam semula sebelum tarikh tutup.";
  } else {
    msg.textContent = `${done.size} daripada 4 senario sudah dimuat naik.`;
  }
}

// data diri disimpan sekali sahaja, walaupun beberapa senario dihantar serentak
// rakaman baharu selepas dihantar: boleh dihantar semula
function changed(i) {
  if (!done.delete(i)) return;
  parts[i].status.textContent = "Rakaman baharu belum dihantar. Tekan Hantar semula.";
  msg.textContent = "";
  save(); paint();
}

function register() {
  if (session) return Promise.resolve();
  if (!form.reportValidity()) return Promise.reject(new Error("Lengkapkan maklumat anda dan tandakan persetujuan dahulu"));
  if (!registering) {
    const data = { ...Object.fromEntries(new FormData(form)), ref };
    registering = api({ action: "daftar", data })
      .then(out => { session = { id: out.id, token: out.token }; lockDetails(); save(); })
      .finally(() => registering = null);
  }
  return registering;
}

async function sendScene(i) {
  const { status } = parts[i];
  if (busy.has(i)) return;
  const file = recorded[i];
  if (active && active.button === parts[i].box.querySelector(".rec")) { status.textContent = "Hentikan rakaman dahulu."; return; }
  if (!file) { status.textContent = "Belum ada rakaman."; return; }
  if (tooShort[i]) { status.textContent = "Rakaman melebihi 5 minit, sila potong."; return; }
  if (file.size > MAX) { status.textContent = "Fail melebihi 30 MB."; return; }
  if (!CONFIG.API_URL) { status.textContent = "Borang belum disambungkan (API_URL kosong)."; return; }

  busy.add(i); lock(i, true);
  status.textContent = "Memuat naik... anda boleh teruskan ke senario lain. Jangan tutup halaman ini.";
  const { bar } = parts[i];
  let pct = 0;
  const grow = () => {
    pct = Math.min(95, pct + (95 - pct) * 0.04 + 0.3);
    bar.value = $("total").value = pct;
    status.textContent = msg.textContent = `Memuat naik senario ${i + 1}... kira-kira ${Math.round(pct)}%. Jangan tutup halaman ini.`;
  };
  bar.hidden = $("total").hidden = false; grow();
  const timer = setInterval(grow, 700);
  try {
    await register();
    await api({ action: "upload", id: session.id, token: session.token, scene: i,
                ext: file.name.split(".").pop().toLowerCase(), data: await toBase64(file) });
    clearInterval(timer);
    markDone(i); save();
  } catch (err) {
    clearInterval(timer); msg.textContent = `Senario ${i + 1} gagal dimuat naik.`;
    lock(i, false);
    status.textContent = `Gagal: ${err.message}. Tekan butang Hantar untuk cuba lagi.`;
    if (err.message === "Penyertaan tidak dijumpai") {   // data di spreadsheet sudah dihapus
      try { localStorage.removeItem(KEY); } catch (e) {}
      session = null; done.clear(); lockDetails(false);
      status.textContent = "Penyertaan lama tidak dijumpai. Tekan Hantar sekali lagi.";
    }
  } finally {
    clearInterval(timer); busy.delete(i); bar.hidden = true;
    $("total").hidden = !busy.size;
  }
}

// butang bawah: hantar semua yang belum, satu demi satu
form.addEventListener("submit", async e => {
  e.preventDefault();
  const rest = [0, 1, 2, 3].filter(i => recorded[i] && !done.has(i) && !busy.has(i));
  if (!rest.length) { msg.textContent = "Tiada rakaman baharu untuk dihantar."; return; }
  for (const i of rest) await sendScene(i);
});

window.addEventListener("beforeunload", e => { if (busy.size) e.preventDefault(); });

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) {
    session = { id: saved.id, token: saved.token };
    lockDetails();
    saved.done.forEach(markDone);
    if (!saved.done.length) msg.textContent = `Maklumat anda sudah disimpan. ID rujukan: ${session.id}`;
  }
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

// satu kategori dipaparkan pada satu masa
function paint() {
  document.querySelectorAll(".tabs button").forEach((b, i) => {
    b.textContent = b.textContent.replace("✓ ", "");
    if (done.has(i)) b.textContent = "✓ " + b.textContent;
  });
}
function show(n) {
  if (active) { msg.textContent = "Hentikan rakaman dahulu sebelum tukar kategori."; return; }
  boxes.forEach((box, i) => { box.hidden = i !== n; box.querySelector("audio").pause(); });
  document.querySelectorAll(".tabs button").forEach((b, i) => b.classList.toggle("on", i === n));
}
document.querySelectorAll(".tabs button").forEach((b, i) => b.addEventListener("click", () => show(i)));
document.querySelectorAll(".scene details").forEach(d => d.open = true);
paint(); show(0);
