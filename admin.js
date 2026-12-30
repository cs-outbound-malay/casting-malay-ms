const $ = id => document.getElementById(id);
const SCENES = ["Collection", "Loan", "Logistics", "Retail"];
let password = "", data = [];

async function load() {
  $("msg").textContent = "Memuat...";
  try {
    const res = await fetch(CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ action: "list", password }) });
    const out = await res.json();
    if (!out.ok) throw new Error(out.error);
    data = out.rows;
    $("login").hidden = true; $("panel").hidden = false; $("msg").textContent = "";
    render();
  } catch (err) { $("msg").textContent = "Gagal: " + err.message; }
}

// Semua isi dimasukkan sebagai teks (bukan HTML) agar aman dari script titipan
function cell(tr, lines) {
  const td = tr.insertCell();
  lines.forEach(t => { const d = document.createElement("div"); d.textContent = t; td.append(d); });
  return td;
}

function render() {
  const q = $("cari").value.toLowerCase();
  const list = data.filter(r =>
    (!$("status").value || r.status === $("status").value) &&
    [r.nama, r.email, r.daerah, r.native].join(" ").toLowerCase().includes(q));
  $("jumlah").textContent = `${list.length} dari ${data.length} pendaftar`;
  $("rows").replaceChildren();
  list.forEach(r => {
    const tr = $("rows").insertRow();
    cell(tr, [r.waktu, r.status]);
    cell(tr, [r.nama, `${r.gender}, ${r.usia} th`]);
    cell(tr, [r.email, r.whatsapp, r.instagram]);
    cell(tr, [r.bahasa, "Asli: " + r.native, "Daerah: " + r.daerah, "Aksen: " + r.aksen]);
    cell(tr, [r.nda ? "Setuju " + r.nda : "-"]);
    cell(tr, [r.pengalaman]);
    cell(tr, [r.rate]);
    const td = tr.insertCell();
    r.files.forEach((url, i) => {
      if (!url.startsWith("https://")) return;
      const a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "▶ " + SCENES[i];
      td.append(a);
    });
  });
}

$("login").addEventListener("submit", e => { e.preventDefault(); password = $("pw").value; load(); });
$("muat").addEventListener("click", load);
["cari", "status"].forEach(id => $(id).addEventListener("input", render));
