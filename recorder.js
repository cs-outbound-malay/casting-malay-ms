// Merekam di browser dan menyimpannya sebagai WAV mono 16-bit (tanpa pengolahan suara)
const recorded = [];
let active = null;
const isRecording = () => active !== null;
const MAX_SECONDS = 300;
const minSeconds = () => Math.min(CONFIG.MIN_SECONDS ?? 40, 40);

function toWav(samples, rate) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Blob([view], { type: "audio/wav" });
}

const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

async function decode(blob) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    return audio.getChannelData(0).slice();
  } finally { ctx.close(); }
}

const convert = async blob => toWav(await decode(blob), 44100);
let appendTo = null;   // senario yang sedang disambung

const boxes = [...document.querySelectorAll(".scene")];
const tooShort = [];
const locked = new Set();   // senario yang sedang atau sudah dimuat naik

// Simpan rakaman bagi senario i (daripada mikrofon atau fail) dan hidupkan butang Main
function setAudio(i, file, note, edited) {
  const box = boxes[i], player = box.querySelector("audio");
  addTake(i, file, edited);
  recorded[i] = file;
  renderTakes(i);
  player.src = URL.createObjectURL(file); player.hidden = false;
  box.querySelector(".play").disabled = false;
  box.querySelector(".timer").textContent = note;
  // hantar automatik selepas rakaman, muat naik atau suntingan
  if (edited) autoSend(i);
  else if (box.closest(".mode-telefon")) autoSend(i);
  else edits[i].load(file).catch(() => {}).then(() => autoSend(i));
}

boxes.forEach((box, i) => {
  const button = box.querySelector(".rec"), play = box.querySelector(".play");
  const timer = box.querySelector(".timer"), player = box.querySelector("audio");

  const pause = document.createElement("button");
  pause.type = "button"; pause.className = "pause"; pause.hidden = true;
  button.after(" ", pause);
  pause.addEventListener("click", () => active && active.button === button && active.toggle());

  play.addEventListener("click", () => player.paused ? player.play() : player.pause());
  player.addEventListener("play", () => play.textContent = "❚❚ Jeda");
  ["pause", "ended"].forEach(e => player.addEventListener(e, () => play.textContent = "▶ Main"));

  button.addEventListener("click", async () => {
    if (active) { if (active.button === button) active.stop(); else timer.textContent = "Tunggu rakaman lain selesai."; return; }
    const append = appendTo === i; appendTo = null;
    active = { button, stop() {} };
    player.pause();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      active = null;
      timer.textContent = "Mikrofon tidak boleh digunakan. Benarkan akses mikrofon, atau buka pautan ini di Chrome/Safari.";
      return;
    }
    const chunks = [], rec = new MediaRecorder(stream);
    let before = 0, since = Date.now();   // masa jeda tidak dikira
    const elapsed = () => before + (rec.state === "paused" ? 0 : (Date.now() - since) / 1000);
    const tick = setInterval(() => {
      if (rec.state !== "recording") return;
      const s = elapsed();
      timer.textContent = "Merakam " + clock(s);
      if (s + (append ? edits[i].samples.length / 44100 : 0) >= MAX_SECONDS) active.stop();
    }, 250);
    let total = 0;
    active.stop = () => { if (rec.state !== "inactive") { total = elapsed(); rec.stop(); } };
    active.toggle = () => {
      if (rec.state === "recording") {
        before = elapsed(); rec.pause();
        pause.textContent = "▶ Sambung";
        timer.textContent = `Dijeda pada ${clock(before)}. Tekan Sambung untuk teruskan.`;
      } else if (rec.state === "paused") {
        since = Date.now(); rec.resume();
        pause.textContent = "⏸ Rehat";
      }
    };
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => {
      clearInterval(tick);
      if (edits[i].samples) edits[i].el.hidden = false;
      stream.getTracks().forEach(t => t.stop());
      const seconds = total;
      pause.hidden = true;
      button.textContent = "● Rakam semula";
      timer.textContent = "Memproses...";
      try {
        if (append) {
          const extra = await decode(new Blob(chunks)), old = edits[i].samples;
          const joined = new Float32Array(old.length + extra.length);
          joined.set(old); joined.set(extra, old.length);
          edits[i].remember(); edits[i].apply(joined, "Disambung.");
          return;
        }
        const wav = await convert(new Blob(chunks));
        tooShort[i] = seconds < minSeconds();
        setAudio(i, new File([wav], `scene${i + 1}.wav`, { type: "audio/wav" }),
          tooShort[i] ? `Terlalu pendek (${clock(seconds)}). Minimum 40 saat, sila rakam semula.` : `✓ Rakaman siap ${clock(seconds)}`);
      } catch (e) {
        timer.textContent = "Rakaman gagal diproses. Cuba lagi.";
      } finally { active = null; }
    };
    button.textContent = "■ Berhenti";
    player.pause(); edits[i].el.hidden = true;
    rec.start(1000);
    pause.textContent = "⏸ Rehat"; pause.hidden = false;
  });
});

["semua", "folder"].forEach(id => document.getElementById(id).addEventListener("change", async e => {
  const note = document.getElementById("semuaMsg");
  const files = [...e.target.files].filter(f => /\.(wav|mp3|m4a)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  e.target.value = "";
  if (active) { note.textContent = "Hentikan rakaman dahulu."; return; }
  if (!files.length) { note.textContent = "Tiada fail WAV, MP3 atau M4A."; return; }
  if (files.length > 4) { note.textContent = "Pilih maksimum 4 fail."; return; }
  // 4 fail: ikut susunan nama. Kurang daripada 4: isi senario yang masih kosong.
  const slots = [0, 1, 2, 3].filter(i => !locked.has(i) && (files.length === 4 || (!done.has(i) && (!recorded[i] || tooShort[i]))));
  // kenal pasti senario daripada nama fail (nama skrip atau nombor di depan)
  const sceneOf = n => {
    const k = [/kutipan/i, /pinjaman/i, /logistik/i, /runcit|dagang/i].findIndex(re => re.test(n));
    return k >= 0 ? k : /^[1-4](?!\d)/.test(n) ? Number(n[0]) - 1 : -1;
  };
  const named = files.map(f => sceneOf(f.name));
  if (named.every(i => i >= 0 && !locked.has(i)) && new Set(named).size === named.length) slots.splice(0, slots.length, ...named);
  if (files.length > slots.length) { note.textContent = "Untuk menggantikan rakaman, pilih keempat-empat fail sekali gus."; return; }
  active = { button: null, stop() {} };
  note.textContent = "Memproses fail...";
  try {
    for (let n = 0; n < files.length; n++) {
      const f = files[n], i = slots[n];
      const file = /\.(wav|mp3)$/i.test(f.name) ? f
        : new File([await convert(f)], `scene${i + 1}.wav`, { type: "audio/wav" });
      tooShort[i] = false;
      setAudio(i, file, `✓ Fail dipilih: ${f.name}`);
    }
    note.textContent = `✓ ${files.length} fail dipilih.`;
  } catch (err) {
    note.textContent = "Ada fail yang tidak boleh dibaca. Gunakan WAV, MP3 atau M4A.";
  } finally { active = null; }
}));

// Semua rakaman disimpan pada peranti talent (IndexedDB) sehingga mereka memadamnya
const takes = boxes.map(() => []);
boxes.forEach(box => { const el = document.createElement("div"); el.className = "takes"; box.append(el); });
const takeDb = new Promise(done => {
  try {
    const r = indexedDB.open("casting-ms", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("takes", { keyPath: "id" });
    r.onsuccess = () => done(r.result);
    r.onerror = () => done(null);
  } catch (e) { done(null); }
});
async function takeStore(fn) {
  const db = await takeDb;
  if (db) try { fn(db.transaction("takes", "readwrite").objectStore("takes")); } catch (e) {}
}

function addTake(i, file, edited) {
  if (takes[i].some(t => t.file === file)) return;
  let take = takes[i].find(t => t.file === recorded[i]);
  // suntingan berulang mengemas kini versi suntingan; rakaman asal tidak disentuh
  if (edited && take && take.edited) take.file = file;
  else takes[i].push(take = { id: `${Date.now()}-${Math.random()}`, scene: i, time: Date.now(), edited: !!edited, file });
  const { id, scene, time } = take;
  takeStore(s => s.put({ id, scene, time, edited: take.edited, file }));
}

function renderTakes(i) {
  const el = boxes[i].querySelector(".takes");
  el.replaceChildren();
  if (!takes[i].length) return;
  const add = (parent, tag, text) => { const n = document.createElement(tag); if (text) n.textContent = text; parent.append(n); return n; };
  add(el, "b", "Semua rakaman anda");
  takes[i].forEach((t, n) => {
    const row = add(el, "div");
    const time = new Date(t.time).toLocaleString("ms-MY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    add(row, "div", `Rakaman ${n + 1}${t.edited ? " (disunting)" : ""}, ${time}`);
    const audio = add(row, "audio");
    audio.controls = true;
    audio.src = t.url = URL.createObjectURL(t.file);
    if (t.file === recorded[i]) { add(row, "span", "✓ Rakaman yang dipilih"); return; }
    const use = add(row, "button", "Guna dan hantar ini"), del = add(row, "button", "Padam");
    use.type = del.type = "button";
    use.className = "guna";
    use.addEventListener("click", () => {
      if (active || locked.has(i)) return;
      tooShort[i] = false;
      setAudio(i, t.file, "Rakaman ini dipilih.");
    });
    del.addEventListener("click", () => {
      if (!confirm(`Padam Rakaman ${n + 1}?`)) return;
      takes[i].splice(takes[i].indexOf(t), 1);
      takeStore(s => s.delete(t.id));
      renderTakes(i);
    });
  });
}

takeDb.then(db => {
  if (!db) return;
  const req = db.transaction("takes").objectStore("takes").getAll();
  req.onsuccess = () => {
    req.result.forEach(t => { if (!takes[t.scene].some(x => x.id === t.id)) takes[t.scene].push(t); });
    takes.forEach((list, i) => { list.sort((a, b) => a.time - b.time); renderTakes(i); });
  };
});
