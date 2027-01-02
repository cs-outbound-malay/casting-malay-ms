const DEADLINE = new Date("2027-01-07T23:59:00+08:00");
const KEY = "casting-ms-sesi";
const NAMES = ["Kutipan Kewangan", "Pemasaran Pinjaman", "Logistik Kargo", "E-dagang Runcit"];
const RATE = 24000, MIN = 10, MAX = 300;   // Hz, saat minimum, saat maksimum
const $ = id => document.getElementById(id);
const form = $("form"), msg = $("msg");
const scenes = [0, 1, 2, 3];

let scene = 0, rec = null, working = false, session = null, done = new Set();
const clips = {}, history = [[], [], [], []];   // sampel audio bagi setiap kategori
let uploadAfter = false;                        // true jika tekan Berhenti & muat naik
let from = 0, to = 0, anchor = null;            // bahagian gelombang yang dipilih
const secs = s => clips[s] ? clips[s].length / RATE : 0;
const complete = s => secs(s) >= MIN && secs(s) <= MAX;
const clock = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;

// simpan rakaman pada peranti supaya tidak hilang bila halaman ditutup
const db = new Promise(ok => {
  try {
    const r = indexedDB.open("casting-ms-kategori", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("clips");
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch (e) { ok(null); }
});
const keep = async s => {
  const d = await db;
  if (d) try {
    const t = d.transaction("clips", "readwrite").objectStore("clips");
    // simpan sebagai ArrayBuffer supaya semua browser (termasuk Safari) boleh baca balik
    clips[s] ? t.put(clips[s].buffer.slice(clips[s].byteOffset, clips[s].byteOffset + clips[s].byteLength), s) : t.delete(s);
  } catch (e) {}
};

function toWav(samples) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, x) => [...x].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Blob([view], { type: "audio/wav" });
}

// format audio terbaik yang disokong peranti ini (berbeza antara Android, iPhone, komputer)
function bestMimeType() {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg", ""];
  return types.find(t => !t || (window.MediaRecorder && MediaRecorder.isTypeSupported(t))) || "";
}

// nyahkod audio pada kadar asli peranti, kemudian sampel semula ke RATE supaya toWav/secs tetap tepat
async function decode(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const data = buf.getChannelData(0);
    if (buf.sampleRate === RATE) return data.slice();
    const len = Math.max(1, Math.round(data.length * RATE / buf.sampleRate));
    const out = new Float32Array(len);
    const step = buf.sampleRate / RATE;
    for (let i = 0; i < len; i++) {
      const p = i * step, j = Math.min(data.length - 1, Math.floor(p)), f = p - j;
      out[i] = data[j] * (1 - f) + (data[j + 1] ?? data[j]) * f;
    }
    return out;
  } finally { ctx.close(); }
}
const join = (a, b) => { const out = new Float32Array(a.length + b.length); out.set(a); out.set(b, a.length); return out; };

// ganti rakaman kategori s (boleh diundur)
function setClip(s, samples) {
  history[s].push(clips[s]); if (history[s].length > 5) history[s].shift();
  if (samples) clips[s] = samples; else delete clips[s];
  if (done.delete(s)) msg.textContent = "Rakaman diubah. Hantar semula supaya kami terima versi baharu.";
  from = to = 0; save(); keep(s);
}

function draw() {
  const c = $("wave");
  const dw = c.clientWidth || 600;
  if (c.width !== dw) c.width = dw;
  const g = c.getContext("2d"), s = clips[scene], w = c.width, h = c.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#e8edf8"; g.fillRect(0, 0, w, h);
  if (!s) return;
  if (to > from) { g.fillStyle = "#ffc5c5"; g.fillRect(from * w, 0, (to - from) * w, h); }
  const step = s.length / w;
  const peaks = new Float32Array(w);
  let maxPeak = 0;
  for (let x = 0; x < w; x++) {
    let peak = 0;
    for (let k = Math.floor(x * step); k < (x + 1) * step && k < s.length; k += 4)
      peak = Math.max(peak, Math.abs(s[k]));
    peaks[x] = peak; if (peak > maxPeak) maxPeak = peak;
  }
  const scale = maxPeak > 0.001 ? (h * 0.9) / maxPeak : 1;
  g.fillStyle = "#2348b8";
  for (let x = 0; x < w; x++) {
    const barH = Math.max(2, peaks[x] * scale);
    g.fillRect(x, (h - barH) / 2, 1, barH);
  }
  const p = $("player");
  if (p && p.duration > 0) {
    const px = (p.currentTime / p.duration) * w;
    g.fillStyle = "#e03030"; g.fillRect(Math.round(px) - 1, 0, 2, h);
  }
  $("buang").disabled = (to - from) * secs(scene) < 0.2;
  $("play-sel").disabled = (to - from) * secs(scene) < 0.2;
}

let _phRaf = null;
function startPlayhead() {
  cancelAnimationFrame(_phRaf);
  function loop() { draw(); _phRaf = requestAnimationFrame(loop); }
  _phRaf = requestAnimationFrame(loop);
}
function stopPlayhead() { cancelAnimationFrame(_phRaf); _phRaf = null; draw(); }

function render(note) {
  const clip = clips[scene], on = !!rec, busy = on || working;
  $("tabs").querySelectorAll("button").forEach((b, s) => {
    b.textContent = `${done.has(s) ? "✓ " : ""}${s + 1}. ${NAMES[s]}${clips[s] ? " (" + clock(secs(s)) + ")" : ""}`;
    b.className = s === scene ? "on" : ""; b.disabled = busy;
  });
  $("script").replaceChildren(...SKRIP[scene].split("\n").filter(l => /^[KP]:/.test(l)).map(l => {
    const p = document.createElement("p");
    p.className = l[0] === "K" ? "say" : "cue";
    const who = document.createElement("b");
    who.textContent = l[0] === "K" ? "ANDA BACA" : "PELANGGAN (berhenti seketika)";
    p.append(who, l.slice(2).trim());
    return p;
  }));
  $("rec").textContent = clip ? "➕ Sambung rakaman" : "● Mula rakam";
  $("rec").hidden = on;
  $("rec").disabled = working;
  $("pause").hidden = !on;
  $("pause").textContent = "⏸ Jeda & edit";
  $("siap").hidden = !on && (!clip || done.has(scene));
  $("siap").textContent = on ? "■ Berhenti & muat naik" : "⬆ Siap, muat naik";
  $("siap").disabled = working || (!on && Date.now() > DEADLINE);
  $("edit").hidden = !clip || busy;
  $("undo").disabled = busy || !history[scene].length;
  const player = $("player");
  if (clip && player.clip !== clip) {
    if (player._blobUrl) URL.revokeObjectURL(player._blobUrl);
    player._blobUrl = URL.createObjectURL(toWav(clip));
    player.clip = clip; player.src = player._blobUrl; player.load();
  }
  if (!clip || on) player.pause();
  draw();
  const ready = scenes.filter(s => done.has(s) || complete(s)).length, closed = Date.now() > DEADLINE;
  $("semua").textContent = `✔ Hantar semua (${ready}/4 kategori siap)`;
  $("semua").disabled = busy || !ready || closed;
  $("state").textContent = note ?? (on ? "" : !clip ? "Belum ada rakaman."
    : secs(scene) < MIN ? `Terlalu pendek (minimum ${MIN} saat). Tekan Sambung rakaman.`
    : secs(scene) > MAX ? "Melebihi 5 minit. Sila potong sebahagian."
    : `✓ Rakaman siap ${clock(secs(scene))}`);
}

$("rec").addEventListener("click", async () => {
  if (rec) return rec.stop();
  if (working) return;
  working = true; render("Membuka mikrofon...");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    uploadAfter = false;
    const chunks = [], s = scene, before = secs(s);
    let total = 0;
    const mimeType = bestMimeType();
    rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const timer = setInterval(() => {
      if (rec?.state !== "recording") return;
      total += 0.25;
      $("state").textContent = "● Merakam " + clock(before + total);
      if (before + total >= MAX) rec.stop();
    }, 250);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => {
      clearInterval(timer);
      stream.getTracks().forEach(x => x.stop());
      const type = rec.mimeType;
      rec = null; working = true; render("Memproses...");
      let note;
      try {
        const extra = await decode(new Blob(chunks, { type }));
        setClip(s, clips[s] ? join(clips[s], extra) : extra);
      } catch (e) { note = "Rakaman gagal diproses. Cuba lagi."; }
      working = false; render(note);
      if (uploadAfter && !note) finish(s);
    };
    rec.start(1000);
    // volume meter — tunjukkan tahap mikrofon semasa merakam
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const actx = new AC();
      const src = actx.createMediaStreamSource(stream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const meterEl = $("state");
      const meterLoop = setInterval(() => {
        if (!rec) { clearInterval(meterLoop); actx.close(); return; }
        analyser.getByteFrequencyData(buf);
        const vol = Math.round(buf.reduce((a, b) => a + b, 0) / buf.length);
        const bars = Math.round(vol / 8);
        const bar = "█".repeat(bars) + "░".repeat(Math.max(0, 12 - bars));
        meterEl.textContent = `● Merakam ${clock(before + total)}  🎙 ${bar} ${vol > 5 ? "" : "(tiada suara)"}`;
      }, 200);
    } catch(e) {}
    working = false; render();
  } catch (e) {
    rec = null; working = false;
    render("Mikrofon tidak boleh digunakan. Benarkan akses mikrofon, atau buka pautan di Chrome/Safari.");
  }
});
$("pause").addEventListener("click", () => { if (rec) { uploadAfter = false; rec.stop(); } });
$("tabs").querySelectorAll("button").forEach((b, s) => b.addEventListener("click", () => { scene = s; from = to = 0; msg.textContent = ""; render(); }));

const at = e => { const r = $("wave").getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
$("wave").addEventListener("pointerdown", e => { anchor = from = to = at(e); $("wave").setPointerCapture(e.pointerId); draw(); });
$("wave").addEventListener("pointermove", e => { if (anchor === null) return; from = Math.min(anchor, at(e)); to = Math.max(anchor, at(e)); draw(); });
["pointerup", "pointercancel"].forEach(n => $("wave").addEventListener(n, () => { anchor = null; draw(); }));

// klik wave = seek player ke posisi itu
(() => { try {
  const wave = $("wave"), p = $("player");
  wave.addEventListener("click", e => {
    const clip = clips[scene];
    if (!clip || !p.duration) return;
    if (to - from > 0.01) return;
    const r = wave.getBoundingClientRect();
    p.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * p.duration;
    draw();
  });
  p.addEventListener("play", () => startPlayhead());
  p.addEventListener("pause", () => stopPlayhead());
  p.addEventListener("ended", () => stopPlayhead());
  p.addEventListener("seeked", () => draw());
} catch(e) { console.warn("wave sync:", e); } })();
$("buang").addEventListener("click", () => {
  const s = clips[scene], out = join(s.subarray(0, Math.floor(from * s.length)), s.subarray(Math.ceil(to * s.length)));
  setClip(scene, out.length ? out : null); render();
});
$("play-sel").addEventListener("click", () => {
  const s = clips[scene], p = $("player");
  if (!s) return;
  const a = Math.floor(from * s.length), b = Math.ceil(to * s.length);
  if (b - a < 1) return;
  const part = s.slice(a, b);
  p.pause(); p.clip = null;
  if (p._blobUrl) URL.revokeObjectURL(p._blobUrl);
  p._blobUrl = URL.createObjectURL(toWav(part));
  p.src = p._blobUrl; p.load();
  p.oncanplay = () => { p.play(); p.oncanplay = null; };
});
$("undo").addEventListener("click", () => {
  const prev = history[scene].pop();
  if (prev) clips[scene] = prev; else delete clips[scene];
  done.delete(scene); from = to = 0; save(); keep(scene); render();
});
$("hapus").addEventListener("click", () => { if (confirm("Padam rakaman kategori ini?")) { setClip(scene, null); render(); } });

async function api(body) {
  const res = await fetch(CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
  return out;
}
const toBase64 = blob => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.split(",")[1]); r.onerror = fail;
  r.readAsDataURL(blob);
});
const save = () => { if (session) try { localStorage.setItem(KEY, JSON.stringify({ ...session, done: [...done] })); } catch (e) {} };
const formInfo = () => Object.fromEntries(new FormData(form));
// e-mel lain daripada yang sudah dihantar = pendaftar lain; e-mel sama atau kosong = orang yang sama (tiada duplikat)
function checkPerson() {
  const email = $("email").value.trim().toLowerCase();
  if (session && email && email !== (session.info?.email || "").trim().toLowerCase()) { session = null; done.clear(); render(); }
}


// hantar senario dalam senarai, satu fail bagi setiap senario. Pulangkan true jika semua berjaya.
async function sendScenes(list) {
  if (!session && !form.reportValidity()) { msg.textContent = "Lengkapkan maklumat anda dan tandakan persetujuan dahulu."; return false; }
  working = true; render();
  const bar = $("bar"); bar.hidden = false; bar.value = 0;
  let ok = false, end = 0;
  // bar bergerak perlahan semasa menunggu setiap fail
  const timer = setInterval(() => bar.value += Math.max(0, end - bar.value) * 0.06, 300);
  try {
    for (const [n, s] of list.entries()) {
      end = (n + 0.95) / list.length * 100;
      msg.textContent = `Memuat naik senario ${s + 1} (${n + 1} daripada ${list.length}). Jangan tutup halaman ini.`;
      const data = await toBase64(toWav(clips[s]));
      if (!session) {
        const info = formInfo();
        const out = await api({ action: "daftar", data: info });
        session = { id: out.id, token: out.token, info: formInfo() }; save();
      }
      await api({ action: "upload", id: session.id, token: session.token, scene: s, ext: "wav", data });
      done.add(s); save();
      bar.value = (n + 1) / list.length * 100;
    }
    msg.textContent = list.length ? "✓ Sudah dihantar." : "";
    ok = true;
  } catch (err) {
    msg.textContent = `Gagal: ${err.message}. Cuba tekan butang hantar sekali lagi.`;
    if (err.message === "Penyertaan tidak dijumpai") {
      session = null; done.clear();
      try { localStorage.removeItem(KEY); } catch (e) {}
    }
  } finally { clearInterval(timer); bar.hidden = true; working = false; render(); }
  return ok;
}

// kategori siap: terus dimuat naik
async function finish(s) {
  checkPerson();
  if (!complete(s)) return render();
  if (!await sendScenes([s])) return;
  const next = scenes.find(i => !done.has(i));
  if (next !== undefined) { scene = next; from = to = 0; render(); }
}
$("siap").addEventListener("click", () => {
  if (rec) { uploadAfter = true; rec.stop(); } else if (!working) finish(scene);
});

function showThanks(on) {
  document.querySelector("main").hidden = on;
  $("terima").hidden = !on;
  window.scrollTo(0, 0);
}

$("semua").addEventListener("click", async () => {
  checkPerson();
  const ready = scenes.filter(s => complete(s) && !done.has(s));
  const total = done.size + ready.length;
  if (total < 4 && !confirm(`Baru ${total} daripada 4 senario yang lengkap. Hantar sekarang? Senario yang belum lengkap tidak akan dihantar.`)) return;
  if (await sendScenes(ready)) showThanks(true);
});
$("ganti").addEventListener("click", () => { msg.textContent = ""; showThanks(false); });

form.addEventListener("submit", e => e.preventDefault());
window.addEventListener("beforeunload", e => { if (rec || (working && !$("bar").hidden)) e.preventDefault(); });

// Pernah menghantar? Mulakan borang baharu. Rakaman yang sudah dihantar dibuang, yang belum dihantar disimpan.
let sent = [];
try { sent = JSON.parse(localStorage.getItem(KEY))?.done || []; localStorage.removeItem(KEY); } catch (e) {}

db.then(d => {
  if (!d) return render();
  const store = d.transaction("clips", "readwrite").objectStore("clips");
  const req = store.openCursor();
  req.onsuccess = () => {
    const c = req.result;
    if (!c) return render();
    if (sent.includes(c.key)) c.delete();
    else {
      // pastikan data adalah Float32Array (kadang IndexedDB pulangkan ArrayBuffer)
      const v = c.value;
      clips[c.key] = v instanceof Float32Array ? v : new Float32Array(v instanceof ArrayBuffer ? v : v.buffer ?? v);
    }
    c.continue();
  };
});

function tick() {
  const ms = DEADLINE - Date.now();
  $("countdown").textContent = ms <= 0 ? "Penyertaan telah ditutup."
    : `Tinggal ${Math.floor(ms / 864e5)} hari ${Math.floor(ms / 36e5) % 24} jam`;
}
tick(); setInterval(tick, 60000);
render();

