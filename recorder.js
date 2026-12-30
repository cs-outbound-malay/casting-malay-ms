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

document.querySelectorAll(".scene").forEach(box => {
  const i = Number(box.dataset.scene);
  const button = box.querySelector(".rec"), timer = box.querySelector(".timer");
  const player = box.querySelector("audio"), input = box.querySelector("input[type=file]");

  input.addEventListener("change", () => {
    if (!input.files[0]) return;
    delete recorded[i]; player.hidden = true; timer.textContent = "";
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
        const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
        const audio = await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer());
        ctx.close();
        const wav = toWav(audio.getChannelData(0), audio.sampleRate);
        recorded[i] = new File([wav], `scene${i + 1}.wav`, { type: "audio/wav" });
        input.value = "";
        player.src = URL.createObjectURL(wav); player.hidden = false;
        timer.textContent = "Rakaman siap " + clock(seconds);
      } catch (e) {
        timer.textContent = "Rakaman gagal diproses. Cuba lagi atau muat naik fail.";
      } finally { active = null; }
    };
    button.textContent = "■ Berhenti";
    rec.start(1000);
  });
});
