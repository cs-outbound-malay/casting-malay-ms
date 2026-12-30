// Potong bahagian rakaman yang tidak elok, undur, atau sambung rakam
const edits = boxes.map((box, i) => {
  const el = document.createElement("div");
  el.className = "editor"; el.hidden = true;
  el.innerHTML = `<p class="small">Ada bahagian tidak elok? <b>Seret jari atau tetikus</b> pada gelombang untuk memilihnya, kemudian buang.</p>
    <canvas width="600" height="80" aria-label="Gelombang rakaman"></canvas>
    <div class="timer info">Tiada bahagian dipilih</div>
    <button type="button" class="dengar" disabled>▶ Dengar pilihan</button>
    <button type="button" class="buang" disabled>✂ Buang pilihan</button>
    <button type="button" class="undur" disabled>↶ Undur</button>
    <button type="button" class="tambah">➕ Sambung rakaman</button>`;
  box.querySelector("audio").after(el);
  const q = s => el.querySelector(s);
  const canvas = q("canvas"), g = canvas.getContext("2d"), player = box.querySelector("audio");
  const state = { samples: null, history: [], from: 0, to: 0, el };
  let anchor = null, stopAt = null;

  function draw() {
    const { width: w, height: h } = canvas, s = state.samples;
    g.clearRect(0, 0, w, h);
    if (!s) return;
    g.fillStyle = "#ffd5d5";
    g.fillRect(state.from * w, 0, (state.to - state.from) * w, h);
    g.fillStyle = "#2348b8";
    const step = s.length / w;
    for (let x = 0; x < w; x++) {
      let peak = 0;
      for (let k = Math.floor(x * step); k < (x + 1) * step && k < s.length; k += 8) peak = Math.max(peak, Math.abs(s[k]));
      const height = Math.max(1, peak * h);
      g.fillRect(x, (h - height) / 2, 1, height);
    }
  }

  function refresh() {
    const seconds = state.samples ? state.samples.length / 44100 : 0;
    const picked = (state.to - state.from) * seconds >= 0.2;
    q(".dengar").disabled = q(".buang").disabled = !picked;
    q(".undur").disabled = !state.history.length;
    q(".info").textContent = picked ? `Dipilih ${clock(state.from * seconds)} – ${clock(state.to * seconds)}` : "Tiada bahagian dipilih";
    draw();
  }

  const position = e => {
    const r = canvas.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };
  canvas.addEventListener("pointerdown", e => { anchor = position(e); canvas.setPointerCapture(e.pointerId); state.from = state.to = anchor; refresh(); });
  canvas.addEventListener("pointermove", e => {
    if (anchor === null) return;
    const p = position(e);
    state.from = Math.min(anchor, p); state.to = Math.max(anchor, p); refresh();
  });
  ["pointerup", "pointercancel"].forEach(n => canvas.addEventListener(n, () => anchor = null));

  q(".dengar").addEventListener("click", () => {
    const seconds = state.samples.length / 44100;
    player.currentTime = state.from * seconds; stopAt = state.to * seconds; player.play();
  });
  player.addEventListener("timeupdate", () => { if (stopAt !== null && player.currentTime >= stopAt) { player.pause(); stopAt = null; } });
  player.addEventListener("pause", () => stopAt = null);

  // Jadikan sampel baharu sebagai rakaman semasa
  state.apply = (samples, note) => {
    const file = new File([toWav(samples, 44100)], `scene${i + 1}.wav`, { type: "audio/wav" });
    state.samples = samples; state.from = state.to = 0;
    const seconds = samples.length / 44100;
    tooShort[i] = seconds < minSeconds() || seconds > MAX_SECONDS;
    const warning = seconds < minSeconds() ? " Terlalu pendek, sambung rakaman."
      : seconds > MAX_SECONDS ? " Melebihi 5 minit, sila potong." : "";
    setAudio(i, file, `${tooShort[i] ? "" : "✓ "}${note} Panjang ${clock(seconds)}.${warning}`, true);
    refresh();
  };
  const remember = () => { state.history.push(state.samples); if (state.history.length > 5) state.history.shift(); };
  state.remember = remember;

  q(".buang").addEventListener("click", () => {
    if (active) return;
    const s = state.samples, a = Math.floor(state.from * s.length), b = Math.ceil(state.to * s.length);
    const out = new Float32Array(s.length - (b - a));
    if (!out.length) { q(".info").textContent = "Tidak boleh buang semuanya. Gunakan Rakam semula."; return; }
    out.set(s.subarray(0, a)); out.set(s.subarray(b), a);
    remember(); state.apply(out, "Bahagian dibuang.");
  });
  q(".undur").addEventListener("click", () => { if (!active && state.history.length) state.apply(state.history.pop(), "Diundur."); });
  q(".tambah").addEventListener("click", () => {
    if (active) return;
    appendTo = i; box.querySelector(".rec").click();
  });

  state.load = async file => {
    el.hidden = true; state.samples = null; state.history = [];
    const samples = await decode(file);
    if (recorded[i] !== file) return;   // sudah diganti sementara memproses
    state.samples = samples; state.from = state.to = 0; el.hidden = false;
    const seconds = samples.length / 44100;
    tooShort[i] = seconds < minSeconds();
    if (tooShort[i]) box.querySelector(".timer").textContent = `Terlalu pendek (${clock(seconds)}). Minimum 40 saat, ${box.closest(".mode-telefon") ? "pilih fail yang lebih panjang" : "tekan Sambung rakaman"}.`;
    refresh();
  };
  return state;
});
