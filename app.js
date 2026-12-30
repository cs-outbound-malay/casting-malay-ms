const DEADLINE = new Date("2027-01-07T23:59:00+08:00");
const KEY = "casting-ms-sesi";
const NAMES = ["Kutipan Kewangan", "Pemasaran Pinjaman", "Logistik Kargo", "E-dagang Runcit"];
const JEDA = 0.6;   // saat jeda antara bahagian dalam fail gabungan
const $ = id => document.getElementById(id);
const form = $("form"), msg = $("msg");

// setiap giliran "K:" ialah satu rakaman, dengan baris pelanggan sebelumnya sebagai isyarat
const TURNS = SKRIP.map(text => {
  const out = []; let cue = "";
  text.split("\n").forEach(l => {
    if (l.startsWith("P:")) cue = l.slice(3);
    else if (l.startsWith("K:")) { out.push({ cue, say: l.slice(3) }); cue = ""; }
  });
  return out;
});

let scene = 0, turn = 0, rec = null, working = false, session = null, done = new Set();
const clips = {};   // "senario-giliran" -> Blob
const key = (s = scene, t = turn) => `${s}-${t}`;
const count = s => TURNS[s].filter((_, t) => clips[key(s, t)]).length;

// simpan rakaman pada peranti supaya tidak hilang bila halaman ditutup
const db = new Promise(ok => {
  try {
    const r = indexedDB.open("casting-ms-giliran", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("clips");
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch (e) { ok(null); }
});
const keep = async (k, blob) => { const d = await db; if (d) try { d.transaction("clips", "readwrite").objectStore("clips").put(blob, k); } catch (e) {} };

function render(note) {
  const t = TURNS[scene][turn], total = TURNS[scene].length, clip = clips[key()], recording = !!rec;
  $("tabs").querySelectorAll("button").forEach((b, s) => {
    b.textContent = `${done.has(s) ? "✓ " : ""}${s + 1}. ${NAMES[s]} (${count(s)}/${TURNS[s].length})`;
    b.className = s === scene ? "on" : "";
    b.disabled = recording || working;
  });
  $("step").textContent = `Bahagian ${turn + 1} daripada ${total}`;
  $("pos").max = total; $("pos").value = turn + 1;
  $("cue").hidden = !t.cue; $("cue").textContent = "Pelanggan: " + t.cue;
  $("say").textContent = t.say;
  $("rec").textContent = recording ? "■ Berhenti" : clip ? "↺ Rakam semula" : "● Rakam";
  $("rec").disabled = working;
  const player = $("player");
  player.hidden = !clip || recording;
  if (clip && player.blob !== clip) { player.blob = clip; player.src = URL.createObjectURL(clip); }
  if (!clip || recording) player.pause();
  $("prev").disabled = recording || turn === 0;
  $("next").disabled = recording || turn === total - 1;
  $("send").textContent = `⬆ ${done.has(scene) ? "Hantar semula" : "Hantar"} senario ${scene + 1} (${count(scene)}/${total} bahagian)`;
  $("send").disabled = recording || working || count(scene) < total || Date.now() > DEADLINE;
  const total4 = [0, 1, 2, 3].filter(s => done.has(s) || count(s) === TURNS[s].length).length;
  $("semua").textContent = `✔ Hantar semua (${total4}/4 senario siap)`;
  $("semua").disabled = recording || working || !total4 || Date.now() > DEADLINE;
  $("state").textContent = note ?? (recording ? "Sedang merakam..." : clip ? "✓ Bahagian ini sudah dirakam." : "");
}

$("rec").addEventListener("click", async () => {
  if (rec) return rec.stop();
  if (working) return;
  working = true; render("Membuka mikrofon...");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const chunks = [], k = key(), s = scene;
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach(x => x.stop());
      clips[k] = new Blob(chunks, { type: rec.mimeType });
      keep(k, clips[k]);
      const changed = done.delete(s);
      rec = null; save();
      render(changed ? "Rakaman diganti. Tekan Hantar semula supaya kami terima versi baharu." : undefined);
    };
    rec.start();
    working = false; render();
  } catch (e) {
    rec = null; working = false;
    render("Mikrofon tidak boleh digunakan. Benarkan akses mikrofon, atau buka pautan di Chrome/Safari.");
  }
});
$("prev").addEventListener("click", () => { turn--; render(); });
$("next").addEventListener("click", () => { turn++; render(); });
$("tabs").querySelectorAll("button").forEach((b, s) => b.addEventListener("click", () => { scene = s; turn = 0; msg.textContent = ""; render(); }));

// gabungkan semua bahagian menjadi satu fail WAV
async function merge(s) {
  const blobs = TURNS[s].map((_, t) => clips[key(s, t)]).filter(Boolean);
  let rate = 44100, parts;
  for (;;) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: rate });
    parts = [];
    try {
      for (const b of blobs) parts.push((await ctx.decodeAudioData(await b.arrayBuffer())).getChannelData(0).slice());
    } finally { ctx.close(); }
    const size = parts.reduce((n, p) => n + p.length + rate * JEDA, 0) * 2;
    if (size < 29 * 1024 * 1024 || rate === 22050) break;
    rate = 22050;   // terlalu besar: kecilkan fail
  }
  const length = parts.reduce((n, p) => n + p.length + Math.round(rate * JEDA), 0);
  const view = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at, x) => [...x].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, length * 2, true);
  let at = 44;
  parts.forEach(p => {
    p.forEach(v => { view.setInt16(at, Math.max(-1, Math.min(1, v)) * 32767, true); at += 2; });
    at += Math.round(rate * JEDA) * 2;   // jeda pendek antara bahagian
  });
  return new Blob([view], { type: "audio/wav" });
}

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

const complete = s => count(s) === TURNS[s].length;
const scenes = [0, 1, 2, 3];

// hantar senario dalam senarai, satu fail bagi setiap senario. Pulangkan true jika semua berjaya.
async function sendScenes(list) {
  if (!session && !form.reportValidity()) { msg.textContent = "Lengkapkan maklumat anda dan tandakan persetujuan dahulu."; return false; }
  working = true; render();
  const bar = $("bar"); bar.hidden = false; bar.value = 0;
  let ok = false;
  try {
    for (const [n, s] of list.entries()) {
      msg.textContent = `Memuat naik senario ${s + 1} (${n + 1} daripada ${list.length}). Jangan tutup halaman ini.`;
      const data = await toBase64(await merge(s));
      if (!session) {
        const info = { ...formInfo(), nda_url: CONFIG.NDA_URL };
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
  } finally { bar.hidden = true; working = false; render(); }
  return ok;
}

$("send").addEventListener("click", async () => {
  const s = scene;
  checkPerson();
  if (!complete(s) || !await sendScenes([s])) return;
  const next = scenes.find(i => !done.has(i));
  if (next !== undefined) { scene = next; turn = 0; render(); }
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

$("baru").addEventListener("click", async () => {
  if (rec || working || !confirm("Padam data dan rakaman pada peranti ini untuk pendaftar baharu?")) return;
  try { localStorage.removeItem(KEY); } catch (e) {}
  const d = await db;
  if (d) await new Promise(ok => { const t = d.transaction("clips", "readwrite"); t.objectStore("clips").clear(); t.oncomplete = t.onerror = ok; });
  location.reload();
});

form.addEventListener("submit", e => e.preventDefault());
window.addEventListener("beforeunload", e => { if (rec || (working && !$("bar").hidden)) e.preventDefault(); });
if (CONFIG.NDA_URL) $("nda").href = CONFIG.NDA_URL;

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) {
    session = { id: saved.id, token: saved.token, info: saved.info };
    done = new Set(saved.done);
    // isi semula biodata yang pernah dihantar
    Object.entries(saved.info || {}).forEach(([name, value]) => {
      const el = form.elements[name];
      if (!el) return;
      if (el.type === "checkbox") el.checked = true; else el.value = value;
    });
  }
} catch (e) {}

db.then(d => {
  if (!d) return render();
  const store = d.transaction("clips").objectStore("clips");
  const req = store.openCursor();
  req.onsuccess = () => {
    const c = req.result;
    if (c) { clips[c.key] = c.value; c.continue(); } else render();
  };
});

function tick() {
  const ms = DEADLINE - Date.now();
  $("countdown").textContent = ms <= 0 ? "Penyertaan telah ditutup."
    : `Tinggal ${Math.floor(ms / 864e5)} hari ${Math.floor(ms / 36e5) % 24} jam`;
}
tick(); setInterval(tick, 60000);
render();
