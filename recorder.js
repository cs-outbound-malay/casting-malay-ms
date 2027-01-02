// Merekam di browser dan menyimpannya sebagai WAV mono 16-bit (tanpa pengolahan suara)
const recorded = [];
let active = null;
const isRecording = () => active !== null;
const MAX_SECONDS = 300;
const minSeconds = () => 0;

// Deteksi format yang didukung MediaRecorder (iOS perlu mp4/aac)
function bestMimeType() {
  const types = ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus","audio/ogg",""];
  return types.find(t => !t || MediaRecorder.isTypeSupported(t)) || "";
}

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
  // Jangan paksa sampleRate — biarkan device pilih sendiri (fix iOS/Android)
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    return { samples: audio.getChannelData(0).slice(), rate: audio.sampleRate };
  } finally { ctx.close(); }
}

const convert = async blob => {
  const { samples, rate } = await decode(blob);
  return toWav(samples, rate);
};

let appendTo = null;   // senario yang sedang disambung

const boxes = [...document.querySelectorAll(".scene")];
const tooShort = [];
const locked = new Set();   // senario yang sedang atau sudah dimuat naik

// Simpan rakaman bagi senario i (daripada mikrofon atau fail) dan hidupkan butang Main
function setAudio(i, file, note, edited) {
  const box = boxes[i], player = box.querySelector("audio");
  recorded[i] = file;
  player.src = URL.createObjectURL(file); player.hidden = false;
  box.querySelector(".play").disabled = false;
  box.querySelector(".timer").textContent = note;
  changed(i);
  if (!edited) edits[i].load(file);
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
    if (!append && recorded[i] && !confirm("Rakam semula akan memadam rakaman senario ini. Teruskan?")) return;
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
    const chunks = [];
    const mimeType = bestMimeType();
    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    let before = 0, since = Date.now();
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
    rec.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    rec.onstop = async () => {
      clearInterval(tick);
      if (edits[i].samples) edits[i].el.hidden = false;
      stream.getTracks().forEach(t => t.stop());
      const seconds = total;
      pause.hidden = true;
      button.textContent = "● Rakam semula";
      timer.textContent = "Memproses...";
      try {
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        if (append) {
          const { samples: extra } = await decode(blob);
          const old = edits[i].samples;
          const joined = new Float32Array(old.length + extra.length);
          joined.set(old); joined.set(extra, old.length);
          edits[i].remember(); edits[i].apply(joined, "Disambung.");
          return;
        }
        const wav = await convert(blob);
        tooShort[i] = seconds < minSeconds();
        setAudio(i, new File([wav], `scene${i + 1}.wav`, { type: "audio/wav" }),
          tooShort[i] ? `Terlalu pendek (${clock(seconds)}). Minimum 1 minit, sila rakam semula.` : `✓ Rakaman siap ${clock(seconds)}`);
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
