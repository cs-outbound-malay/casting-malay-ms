// Merekam di browser dan menyimpannya sebagai WAV mono 16-bit (tanpa pengolahan suara)
const recorded = [];
let active = null;
const isRecording = () => active !== null;
const MAX_SECONDS = 300;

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

async function convert(blob) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    return toWav(audio.getChannelData(0), audio.sampleRate);
  } finally { ctx.close(); }
}

document.querySelectorAll(".scene").forEach(box => {
  const i = Number(box.dataset.scene);
  const button = box.querySelector(".rec"), timer = box.querySelector(".timer");
  const player = box.querySelector("audio"), input = box.querySelector("input[type=file]");

  const save = document.createElement("a");
  save.textContent = "Muat turun rakaman saya"; save.hidden = true;
  player.after(save);
  const show = (blob, filename) => {
    player.src = save.href = URL.createObjectURL(blob);
    save.download = filename; player.hidden = save.hidden = false;
  };

  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    if (active) { input.value = ""; timer.textContent = "Hentikan rakaman dahulu."; return; }
    delete recorded[i]; player.hidden = save.hidden = true; timer.textContent = "";
    if (/\.(wav|mp3)$/i.test(file.name)) { show(file, file.name); return; }
    active = { button: null, stop() {} };
    timer.textContent = "Menukar fail kepada WAV...";
    try {
      const wav = await convert(file);
      recorded[i] = new File([wav], `scene${i + 1}.wav`, { type: "audio/wav" });
      show(wav, `rakaman-senario-${i + 1}.wav`);
      timer.textContent = "Fail sedia dihantar.";
    } catch (e) {
      input.value = "";
      timer.textContent = "Fail ini tidak boleh dibaca. Gunakan WAV, MP3 atau M4A.";
    } finally { active = null; }
  });

  button.addEventListener("click", async () => {
    if (active) { if (active.button === button) active.stop(); else timer.textContent = "Hentikan rakaman lain dahulu."; return; }
    active = { button, stop() {} };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      active = null;
      timer.textContent = "Mikrofon tidak boleh digunakan. Benarkan akses mikrofon, atau buka pautan ini di Chrome/Safari.";
      return;
    }
    const chunks = [], rec = new MediaRecorder(stream), start = Date.now();
    const tick = setInterval(() => {
      const s = (Date.now() - start) / 1000;
      timer.textContent = "Merakam " + clock(s);
      if (s >= MAX_SECONDS) active.stop();
    }, 250);
    active.stop = () => { if (rec.state !== "inactive") rec.stop(); };
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => {
      clearInterval(tick);
      stream.getTracks().forEach(t => t.stop());
      const seconds = (Date.now() - start) / 1000;
      button.textContent = "● Rakam semula";
      timer.textContent = "Memproses...";
      try {
        if (seconds < (CONFIG.MIN_SECONDS ?? 120)) {
          timer.textContent = `Terlalu pendek (${clock(seconds)}). Minimum 2 minit.`;
          return;
        }
        const wav = await convert(new Blob(chunks));
        recorded[i] = new File([wav], `scene${i + 1}.wav`, { type: "audio/wav" });
        input.value = "";
        show(wav, `rakaman-senario-${i + 1}.wav`);
        timer.textContent = "Rakaman siap " + clock(seconds);
      } catch (e) {
        timer.textContent = "Rakaman gagal diproses. Cuba lagi atau muat naik fail.";
      } finally { active = null; }
    };
    button.textContent = "■ Berhenti";
    rec.start(1000);
  });
});
