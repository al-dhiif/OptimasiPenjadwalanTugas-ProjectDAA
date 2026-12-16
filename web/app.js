"use strict";
/*
 * Tampilan web penjadwal tugas.
 * Perhitungan jadwal TIDAK dilakukan di sini: setiap perubahan data dikirim ke
 * POST /api/jadwal (server_gui.py), yang memanggil fungsi dari perhitungan_algoritma.py.
 * Data tugas disimpan di localStorage browser.
 */

// ===================================================================== konstanta
const KUNCI = "penjadwal-tugas-v1";
const WARNA = ["#F2B566", "#7CC49A", "#EE9A90", "#B39BE3", "#82B8E6", "#E9C552", "#E89BC5", "#8FC9C4"];
const EMOJI = ["📚", "🧪", "💻", "🎯", "🌱", "📝", "🎨", "🏃", "💼", "🎵", "🧮", "📖", "🗂️", "🎤", "🧠", "☕", "", "", "", "", "", "", "", "", ""];
const TAG_AWAL = [
  { id: "kuliah", nama: "Kuliah", ikon: "📚", c: 0 },
  { id: "praktikum", nama: "Praktikum", ikon: "🧪", c: 1 },
  { id: "proyek", nama: "Proyek", ikon: "💻", c: 2 },
  { id: "organisasi", nama: "Organisasi", ikon: "🎯", c: 3 },
  { id: "pribadi", nama: "Pribadi", ikon: "🌱", c: 4 },
];
const METODE = [
  { id: "referensi", nama: "Skor urgensi", e: "⭐", c: 0,
    ket: "Mengambil tugas berskor urgensi tertinggi yang masih muat di sisa waktu. Tenggat tidak diperiksa, jadi tugas bisa terlambat." },
  { id: "edf", nama: "EDF", e: "⏰", c: 4,
    ket: "Mendahulukan tenggat terdekat dan melewati tugas yang akan terlambat." },
  { id: "rasio", nama: "Rasio w/p", e: "⚖️", c: 1,
    ket: "Mendahulukan prioritas per jam terbesar, dan hanya menerima tugas jika semua tugas terpilih tetap selesai tepat waktu." },
];
/* emoji -> ikon PNG kartun (assets/ikon). Data tetap menyimpan emoji supaya data lama tetap terbaca. */
const IKON = { "📚": "buku", "🧪": "tabung", "💻": "laptop", "🎯": "target", "🌱": "tunas", "📝": "catatan", "🎨": "palet", "🏃": "sepatu", "💼": "tas", "🎵": "musik", "🧮": "sempoa", "📖": "buku-buka", "🗂️": "folder", "🎤": "mik", "🧠": "otak", "☕": "kopi", "⭐": "bintang", "⏰": "weker", "⚖️": "timbangan", "📌": "pin", "☰": "menu", "🔍": "cari", "🔎": "cari", "⏱️": "stopwatch", "📅": "kalender", "📊": "grafik", "📋": "papan", "🚨": "sirene", "⏳": "jam-pasir", "☑": "centang", "⚠": "peringatan", "🌤️": "cerah", "🎉": "pesta", "🏆": "piala", "🗑": "sampah", "▶": "mainkan", "": "naga-1", "": "naga-2", "": "naga-3", "": "naga-4", "": "naga-5", "": "naga-6", "": "naga-7", "": "naga-8", "": "naga-9" };
const POLA_IKON = new RegExp(Object.keys(IKON).sort((a, b) => b.length - a.length).join("|"), "gu");
const ic = (e) => IKON[e] ? `<img class="ico" src="assets/ikon/${IKON[e]}.png" alt="" draggable="false">` : esc(e);
const ikonkan = (html) => html.replace(POLA_IKON, (e) => ic(e));
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const NAV_WARNA = { tugas: 0, jadwal: 1, kalender: 4, statistik: 3 };

// ===================================================================== util
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const uid = () => Math.random().toString(36).slice(2, 10);
const salin = (o) => JSON.parse(JSON.stringify(o));

const hariIni = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dariIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const tambahHari = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const selisih = (s) => Math.round((dariIso(s) - hariIni()) / 864e5);
/* D untuk backend: tenggat akhir hari itu. Hari ini = 1 hari, besok = 2 hari, lewat = 0. */
const nilaiD = (t) => { const d = selisih(t.due); return d < 0 ? 0 : d + 1; };
function fmtTgl(s) {
  const d = selisih(s);
  if (d === 0) return "Hari ini";
  if (d === 1) return "Besok";
  if (d === -1) return "Kemarin";
  const x = dariIso(s);
  return `${x.getDate()} ${BLN[x.getMonth()]}`;
}

// ===================================================================== state
function contoh() {
  const tg = (n) => iso(tambahHari(hariIni(), n));
  return {
    tasks: [
      /* sama dengan screenshot pengujian di laporan (Tabel 2): H = 24 jam, c = 6 jam/hari */
      /* tenggat D hari dari sekarang = tanggal hari ini + (D - 1), lihat nilaiD */
      { id: uid(), nama: "Responsi Metnum", p: 4, w: 6, due: tg(1), tag: "kuliah", sub: [], done: false },
      { id: uid(), nama: "Belajar sql", p: 2, w: 3, due: tg(0), tag: "kuliah", sub: [], done: false },
      { id: uid(), nama: "Projek PBO", p: 12, w: 8, due: tg(4), tag: "proyek", sub: [], done: false },
      { id: uid(), nama: "Makalah DAA", p: 8, w: 9, due: tg(6), tag: "kuliah", sub: [], done: false },
    ],
    tags: salin(TAG_AWAL),
    H: 24, c: 6, theme: "dark", temaV: 2, metode: "rasio",
    t: 0, tTgl: iso(hariIni()),   // jam yang sudah terpakai hari ini (Fitur 2)
  };
}

/* jam terpakai dihitung per hari: kembali ke 0 saat tanggal berganti */
function cekHari(st) {
  if (typeof st.t !== "number" || st.tTgl !== iso(hariIni())) { st.t = 0; st.tTgl = iso(hariIni()); }
  return st;
}

function muat() {
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI));
    if (s && Array.isArray(s.tasks) && Array.isArray(s.tags)) {
      /* mode gelap menjadi bawaan: data lama dipindah ke gelap sekali, setelah itu pilihan pengguna dipakai */
      if (s.temaV !== 2) { s.theme = "dark"; s.temaV = 2; }
      return cekHari(s);
    }
  } catch (e) { /* data rusak: pakai contoh */ }
  return contoh();
}

let S = muat();
const VIEWS = ["tugas", "jadwal", "kalender", "statistik"];
const U = {
  view: VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "tugas", filter: "semua", cari: "", cariBuka: false, tutupSelesai: true,
  calBulan: new Date(hariIni().getFullYear(), hariIni().getMonth(), 1), calSel: iso(hariIni()),
  hasil: null, err: null, anim: true,
};

const simpan = () => localStorage.setItem(KUNCI, JSON.stringify(S));
const tagOf = (t) => S.tags.find((x) => x.id === t.tag) || S.tags[0] || { id: "", nama: "Tanpa tag", ikon: "📌", c: 0 };
const aktif = () => S.tasks.filter((t) => !t.done);
const posisi = (id, m = S.metode) => U.hasil?.metode?.[m]?.urutan.find((x) => x.id === id);

// ===================================================================== backend
let nomorReq = 0;
async function hitung() {
  const daftar = aktif();
  const no = ++nomorReq;
  if (!daftar.length) {
    U.hasil = { skor: {}, tenggat: {}, total_w: 0, t: S.t, slack: {}, darurat: [], rekomendasi: [],
      metode: Object.fromEntries(METODE.map((m) => [m.id, { urutan: [], poin: 0, terpakai: 0, mingguan: [] }])) };
    U.err = null;
    render();
    return;
  }
  try {
    const r = await fetch("/api/jadwal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        H: S.H, c: S.c, t: S.t,
        tugas: daftar.map((t) => ({ id: t.id, nama: t.nama, p: t.p, w: t.w, D: nilaiD(t) })),
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.status);
    if (no !== nomorReq) return;
    U.hasil = j;
    U.err = null;
  } catch (e) {
    if (no !== nomorReq) return;
    U.err = e;
  }
  render();
}

function ubah() { simpan(); render(); hitung(); }

// ===================================================================== render utama
function render() {
  document.documentElement.dataset.theme = S.theme;
  $$("#nav button").forEach((b) => {
    b.className = `c${NAV_WARNA[b.dataset.view]}${b.dataset.view === U.view ? " on" : ""}`;
  });
  $("#fab").classList.toggle("hide", !["tugas", "kalender"].includes(U.view));
  const ban = $("#banner");
  ban.hidden = !U.err;
  if (U.err) {
    ban.textContent = location.protocol === "file:"
      ? "Halaman dibuka langsung dari file. Jalankan  python server_gui.py  supaya jadwal bisa dihitung."
      : `Server tidak bisa dihubungi (${U.err.message || U.err}). Pastikan  python server_gui.py  masih berjalan.`;
  }
  renderTopbar();
  renderView();
}

function renderView() {
  const v = $("#view");
  v.classList.toggle("anim", U.anim);
  v.innerHTML = { tugas: vTugas, jadwal: vJadwal, kalender: vKalender, statistik: vStatistik }[U.view]();
  const anim = U.anim;
  const terapkan = () => {
    $$("[data-w]", v).forEach((e) => { e.style.width = e.dataset.w + "%"; });
    $$("[data-h]", v).forEach((e) => { e.style.height = e.dataset.h + "%"; });
    $$("[data-p]", v).forEach((e) => { e.style.setProperty("--p", e.dataset.p); });
  };
  if (anim) requestAnimationFrame(() => requestAnimationFrame(terapkan)); else terapkan();
  if (anim) setTimeout(() => { U.anim = false; v.classList.remove("anim"); }, 700);
}

function renderTopbar() {
  const tb = $("#topbar");
  const menu = `<button class="iconbtn" data-act="tema" aria-label="Ganti mode gelap/terang" title="Ganti mode gelap/terang">${ic(S.theme === "dark" ? "☀️" : "🌙")}</button><button class="iconbtn" data-act="menu" aria-label="Pengaturan">${ic("☰")}</button>`;
  if (U.view === "tugas") {
    const tema = `<button class="iconbtn" data-act="tema" aria-label="Ganti mode gelap/terang" title="Ganti mode gelap/terang" style="margin-right:auto">${ic(S.theme === "dark" ? "☀️" : "🌙")}</button>`;
    const html = `${tema}<button class="iconbtn${U.cariBuka ? " on" : ""}" data-act="cari" aria-label="Cari">${ic("🔍")}</button>
      <button class="iconbtn" data-act="menu" aria-label="Pengaturan">${ic("☰")}</button>`
      + (U.cariBuka ? `<div class="search" style="flex-basis:100%;margin:6px 0 0">${ic("🔎")}<input id="cari" placeholder="Cari tugas atau subtugas…" value="${esc(U.cari)}"></div>` : "");
    if (tb.dataset.sig !== "tugas" + U.cariBuka + U.filter + aktif().length + S.theme) {
      tb.innerHTML = html;
      tb.dataset.sig = "tugas" + U.cariBuka + U.filter + aktif().length + S.theme;
      const inp = $("#cari");
      if (inp) inp.addEventListener("input", () => { U.cari = inp.value; renderView(); });
    }
    return;
  }
  const judul = {
    jadwal: `${ic("⏱️")} Jadwal Pengerjaan<small>${S.H} jam · ${S.c} jam/hari</small>`,
    kalender: `${ic("📅")} Kalender<small>${BULAN[U.calBulan.getMonth()]}</small>`,
    statistik: `${ic("📊")} Statistik<small>${S.tasks.length} tugas</small>`,
  }[U.view];
  tb.dataset.sig = U.view + judul;
  tb.innerHTML = `<div class="pill">${judul}</div>${menu}`;
}

// ===================================================================== potongan UI
function kartuTugas(t, i, opsi = {}) {
  const tg = tagOf(t);
  const skor = U.hasil?.skor?.[t.id];
  const pos = posisi(t.id);
  const d = selisih(t.due);
  let status = "";
  if (!t.done && U.hasil && !opsi.tanpaStatus) {
    status = pos
      ? (pos.tepat ? `<span class="chip ok">✓ Jam ${pos.mulai}–${pos.selesai}</span>`
                   : `<span class="chip late">${ic("⚠")} Terlambat</span>`)
      : `<span class="chip warn">Tidak terjadwal</span>`;
  }
  const prio = t.w >= 8 ? "hi" : t.w >= 5 ? "mid" : "lo";
  const subSelesai = t.sub.filter((s) => s.ok).length;
  const subs = t.sub.length && !opsi.ringkas ? `
    <div class="subs">${t.sub.map((s, k) => `
      <div class="sub${s.ok ? " ok" : ""}" data-act="sub" data-i="${k}"><span class="mini">✓</span><span>${esc(s.t)}</span></div>`).join("")}
    </div>
    <div class="subbar"><i style="width:${(subSelesai / t.sub.length) * 100}%"></i></div>` : "";
  return `
  <div class="task c${tg.c}${t.done ? " done" : ""}" data-id="${t.id}" style="--i:${i}">
    <button class="check" data-act="toggle" aria-label="Tandai selesai">✓</button>
    <div class="card" data-act="edit">
      <div class="row">
        <span class="avatar">${ic(tg.ikon)}</span>
        <div class="body">
          <div class="title">${esc(t.nama)}</div>
          <div class="chips">
            ${!t.done && U.hasil?.darurat?.includes(t.id) ? `<span class="chip late darurat">${ic("🚨")} Darurat</span>` : ""}
            <span class="chip">${esc(tg.nama)}</span>
            <span class="chip${!t.done && d < 0 ? " late" : ""}">${ic("📅")} ${fmtTgl(t.due)}</span>
            <span class="chip">${ic("⏳")} ${t.p} jam</span>
            ${t.sub.length ? `<span class="chip muted">${ic("☑")} ${subSelesai}/${t.sub.length}</span>` : ""}
            ${skor !== undefined && !t.done ? `<span class="chip muted">skor ${skor.toFixed(2)}</span>` : ""}
            ${status}
          </div>
        </div>
        <span class="prio ${prio}" title="Prioritas ${t.w}">P${t.w}</span>
      </div>${subs}
    </div>
  </div>`;
}

const seksi = (judul, n, extra = "", ket = "") =>
  `<div class="sec${extra}"><span class="t">${judul}</span>${ket ? `<span class="ket">${ket}</span>` : ""}<span class="n">${n}</span></div>`;
const kosong = (ikon, teks) => `<div class="empty"><span class="big">${ic(ikon)}</span>${teks}</div>`;
/* naga kecil yang duduk di tepi kartu di bawahnya; tingginya 0 supaya tidak menggeser isi */
const peek = (n) => `<div class="peek" aria-hidden="true"><img src="assets/ikon/${n}.png" alt="" draggable="false"></div>`;
/* naga yang ditempel di posisi tertentu pada panel (panel perlu kelas intip-host) */
const nagaPos = (n, pos, dahan = "") => (dahan ? `<span class="dahan" aria-hidden="true" style="${dahan}"></span>` : "")
  + `<span class="naga-pos" aria-hidden="true" style="${pos}"><img src="assets/ikon/${n}.png" alt="" draggable="false"></span>`;

// ===================================================================== view: Tugas
function vTugas() {
  const semuaAktif = aktif();
  const tg = S.tags.find((x) => x.id === U.filter);
  const label = tg ? `${ic(tg.ikon)} ${esc(tg.nama)}` : `${ic("🗂️")} Semua Tugas`;
  const pill = `<button class="pill" data-act="filter" data-tag="semua">${label}<small>${semuaAktif.length} aktif</small></button>`;
  const bub = (id, ikon, nama, n, c) => `
    <button class="tagc${U.filter === id ? " on" : ""}${c !== undefined ? " c" + c : ""}" data-act="filter" data-tag="${id}">
      <span class="bub">${ic(ikon)}<b>${n}</b></span>${esc(nama)}</button>`;
  let html = `<div class="tags">
    ${bub("semua", "🗂️", "Semua", semuaAktif.length)}
    ${S.tags.map((g) => bub(g.id, g.ikon, g.nama, semuaAktif.filter((t) => t.tag === g.id).length, g.c)).join("")}
    <button class="tagc add" data-act="tagbaru"><span class="bub">＋</span>Tag</button>
  </div>
  <div class="maskot"><img class="naga2" src="assets/ikon/naga-5.png" alt="" draggable="false">${pill}<img src="assets/ikon/naga-2.png" alt="" draggable="false"></div>`;

  const q = U.cari.trim().toLowerCase();
  if (U.filter === "semua" && !q && semuaAktif.length) html += panelRekomendasi();
  const cocok = (t) => (U.filter === "semua" || t.tag === U.filter)
    && (!q || t.nama.toLowerCase().includes(q) || t.sub.some((s) => s.t.toLowerCase().includes(q)));
  const urut = (a, b) => (U.hasil?.skor?.[b.id] ?? 0) - (U.hasil?.skor?.[a.id] ?? 0) || a.due.localeCompare(b.due);
  const daftar = semuaAktif.filter(cocok).sort(urut);
  /* Kelompok tenggat: Lewat, Hari ini, lalu 3, 5, 7, 9, ... hari ke depan.
     Kelompok "N hari" berisi tugas dengan sisa hari (N-1)..N (untuk 3: besok s.d. 3 hari). */
  const batasAtas = (d) => (d <= 3 ? 3 : d % 2 ? d : d + 1);
  const grup = new Map();
  for (const t of daftar) {
    const d = selisih(t.due);
    const k = d < 0 ? -1 : d === 0 ? 0 : batasAtas(d);
    if (!grup.has(k)) grup.set(k, []);
    grup.get(k).push(t);
  }
  const rentang = (n) => {
    const dari = iso(tambahHari(hariIni(), n === 3 ? 1 : n - 1));
    return `${fmtTgl(dari)} – ${fmtTgl(iso(tambahHari(hariIni(), n)))}`;
  };
  let i = 0;
  for (const k of [...grup.keys()].sort((a, b) => a - b)) {
    const isi = grup.get(k);
    const judul = k === -1 ? "Lewat tenggat" : k === 0 ? "Hari ini" : `${k} hari ke depan`;
    html += seksi(judul, isi.length, "", k > 0 ? rentang(k) : "") + isi.map((t) => kartuTugas(t, i++)).join("");
  }
  if (!daftar.length) {
    html += q ? kosong("🔍", "Tidak ada tugas yang cocok.")
              : kosong("🌤️", "Belum ada tugas di sini.<br>Tekan tombol pensil untuk menambah.");
  }
  const selesai = S.tasks.filter((t) => t.done && cocok(t));
  if (selesai.length) {
    html += seksi("Selesai", selesai.length, ` tog${U.tutupSelesai ? " tutup" : ""}" data-act="togselesai`);
    if (!U.tutupSelesai) html += selesai.map((t) => kartuTugas(t, i++)).join("");
  }
  return html;
}

/* Fitur 2: rekomendasi tugas berikutnya + mode darurat (dihitung di backend) */
function panelRekomendasi() {
  if (!U.hasil) return "";
  const daftar = U.hasil.rekomendasi || [];
  const jam = `<div class="rek-jam">${ic("⏱️")} Jam terpakai hari ini: <b>${S.t}</b> dari ${S.H} jam
    <button class="lnk" data-act="menu">Atur</button></div>`;
  if (!daftar.length) {
    return `<div class="panel rek kosong-rek">
      <div class="rek-label">Kerjakan sekarang</div>
      <p class="sub2" style="margin:4px 0 10px">
      Tidak ada tugas yang masih bisa selesai tepat waktu pada jam ke-${S.t}.
      Coba kurangi jam terpakai, tambah waktu tersedia, atau geser tenggat.</p>${jam}</div>`;
  }
  const [r, ...lanjut] = daftar;
  const t = S.tasks.find((x) => x.id === r.id);
  if (!t) return "";
  const tg = tagOf(t);
  const nama = (id) => esc(S.tasks.find((x) => x.id === id)?.nama ?? "");
  return `<div class="panel rek c${tg.c}${r.darurat ? " is-darurat" : ""}" data-id="${t.id}">
    <div class="rek-label">${r.darurat ? `${ic("🚨")} 
    Darurat · kerjakan sekarang` : `${ic("▶")} Kerjakan sekarang`}</div>
    <div class="row" style="margin-top:8px">
      <span class="avatar">${ic(tg.ikon)}</span>
      <div class="body"><div class="title">${esc(t.nama)}</div>
        <div class="chips">
          <span class="chip">${ic("⏳")} ${t.p} jam</span>
          <span class="chip">batas jam ${U.hasil.tenggat[t.id]}</span>
          <span class="chip ${r.darurat ? "late" : "ok"}">sisa waktu ${r.slack} jam</span>
        </div></div>
      <span class="prio ${t.w >= 8 ? "hi" : t.w >= 5 ? "mid" : "lo"}">P${t.w}</span>
    </div>
    <button class="btn pri rek-btn" data-act="rekselesai">✓ Selesai (+${t.p} jam)</button>
    ${lanjut.length ? `<div class="rek-next"><span>Setelah itu</span>${lanjut.map((x) =>
      `<b class="${x.darurat ? "d" : ""}">${nama(x.id)}</b>`).join("<i>→</i>")}</div>` : ""}
    ${jam}
  </div>`;
}

// ===================================================================== view: Jadwal
function vJadwal() {
  if (!U.hasil) return kosong("⏳", U.err ? "Jadwal belum bisa dihitung." : "Menghitung jadwal…");
  const hs = U.hasil.metode;
  const terbaik = Math.max(...METODE.map((m) => hs[m.id].poin));
  const m = METODE.find((x) => x.id === S.metode);
  const h = hs[S.metode];
  const total = U.hasil.total_w;
  const persen = total ? Math.round((h.poin / total) * 100) : 0;
  const telat = h.urutan.filter((x) => !x.tepat).length;

  let html = `<div class="seg">${METODE.map((x) => `
    <button class="c${x.c}${x.id === S.metode ? " on" : ""}" data-act="metode" data-m="${x.id}">
      <span class="e">${ic(x.e)}</span><b>${hs[x.id].poin}</b><small>${x.nama}</small>
      <span class="best">${hs[x.id].poin === terbaik && terbaik > 0 ? "TERBAIK" : ""}</span>
    </button>`).join("")}</div>`;

  html += `<div class="panel c${m.c} intip-host">    <div class="ringwrap">
      <div class="ring" data-p="${persen}"><div>${persen}%<small>prioritas</small></div></div>
      <div class="kv">
        <div><span>Prioritas tepat waktu</span><b>${h.poin} / ${total}</b></div>
        <div><span>Waktu terpakai</span><b>${h.terpakai} / ${S.H} jam</b></div>
        <div><span>Tugas terjadwal</span><b>${h.urutan.length} / ${aktif().length}</b></div>
        <div><span>Terlambat</span><b style="color:${telat ? "var(--late)" : "inherit"}">${telat}</b></div>
        <img class="intip-k" src="assets/ikon/naga-statistik.gif" alt="" draggable="false">
      </div>
    </div>
    <p class="sub2" style="margin:12px 0 0">${ic(m.e)} ${m.ket}</p>
  </div>`;

  if (!aktif().length) return html + kosong("🎉", "Semua tugas sudah selesai.");

  html += seksi("Urutan pengerjaan", h.urutan.length);
  html += peek("naga-7");
  html += `<div class="tl">${h.urutan.map((x, i) => {
    const t = S.tasks.find((y) => y.id === x.id);
    if (!t) return "";
    const tg = tagOf(t);
    const hari = iso(tambahHari(hariIni(), Math.floor(x.mulai / S.c)));
    return `<div class="tli c${tg.c}${x.tepat ? "" : " late"}" data-id="${t.id}" style="--i:${i}">
      <div class="jam"><b>${fmtTgl(hari)}</b>jam ${x.mulai}–${x.selesai}</div>
      <span class="dot"></span>
      <div class="card" data-act="edit"><div class="row">
        <span class="avatar">${ic(tg.ikon)}</span>
        <div class="body"><div class="title">${esc(t.nama)}</div>
          <div class="chips">
            <span class="chip">${ic("⏳")} ${t.p} jam</span>
            <span class="chip">batas jam ${x.batas}</span>
            ${x.tepat ? `<span class="chip ok">✓ Tepat waktu</span>` : `<span class="chip late">${ic("⚠")} Terlambat</span>`}
          </div></div>
        <span class="prio ${t.w >= 8 ? "hi" : t.w >= 5 ? "mid" : "lo"}">P${t.w}</span>
      </div></div></div>`;
  }).join("")}</div>`;

  const ids = new Set(h.urutan.map((x) => x.id));
  const sisa = aktif().filter((t) => !ids.has(t.id));
  if (sisa.length) {
    html += seksi("Tidak terjadwal", sisa.length);
    html += sisa.map((t, i) => kartuTugas(t, i, { tanpaStatus: true, ringkas: true })).join("");
  }
  return html + panelMingguan(h);
}

/* Fitur 4: ringkasan jadwal per minggu (divide and conquer di backend) */
function panelMingguan(h) {
  const baris = h.mingguan || [];
  if (!baris.length) return "";
  const tgl = (k) => fmtTgl(iso(tambahHari(hariIni(), k)));
  const maksJam = Math.max(...baris.map((b) => b.jam), 1);
  const tot = (k) => baris.reduce((a, b) => a + b[k], 0);
  const adaTelat = h.urutan.some((x) => !x.tepat);
  return `<div class="panel mingguan"><h3>Ringkasan per minggu</h3>
    <div class="mg-head"><span>Minggu</span><span>Tugas</span><span>Jam</span><span>Prioritas</span></div>
    ${baris.map((b) => `<div class="mg-row">
      <span><b>Minggu ${b.minggu}</b>
      <small>${tgl((b.minggu - 1) * 7)} – ${tgl(b.minggu * 7 - 1)}</small></span>
      <span>${b.jumlah}</span>
      <span>${b.jam}<i class="mg-bar"><i data-w="${(b.jam / maksJam) * 100}"></i></i></span>
      <span>${b.prioritas}</span></div>`).join("")}
    <div class="mg-row mg-total"><span><b>Total</b></span><span>${tot("jumlah")}</span>
    <span>${tot("jam")}</span><span>${tot("prioritas")}</span></div>
    <p class="sub2" style="margin:10px 0 0">1 minggu = 7 × ${S.c} = ${7 * S.c} 
    jam kerja. Tugas dihitung di minggu tempat jam mulainya berada.
    ${adaTelat ? "Kolom prioritas menjumlahkan semua tugas terjadwal, termasuk yang terlambat." : ""}</p>
  </div>`;
}

// ===================================================================== view: Kalender
function rencanaHarian() {
  /* jam kerja ke-h jatuh di hari ke floor(h / c) sejak hari ini */
  const peta = {};
  const h = U.hasil?.metode?.[S.metode];
  if (!h) return peta;
  for (const x of h.urutan) {
    for (let j = x.mulai; j < x.selesai; j++) {
      const k = iso(tambahHari(hariIni(), Math.floor(j / S.c)));
      (peta[k] ??= {});
      peta[k][x.id] = (peta[k][x.id] || 0) + 1;
    }
  }
  return peta;
}

function vKalender() {
  const b = U.calBulan;
  const awal = tambahHari(b, -((b.getDay() + 6) % 7));
  const kerja = rencanaHarian();
  const tenggat = {};
  aktif().forEach((t) => { (tenggat[t.due] ??= []).push(t); });
  const hi = iso(hariIni());

  let sel = "";
  for (let k = 0; k < 42; k++) {
    const d = tambahHari(awal, k);
    const s = iso(d);
    const titik = (tenggat[s] || []).slice(0, 4).map((t) => `<i class="c${tagOf(t).c}"></i>`).join("");
    sel += `<button class="d${d.getMonth() !== b.getMonth() ? " out" : ""}${s === hi ? " today" : ""}${s === U.calSel ? " sel" : ""}"
      data-act="hari" data-d="${s}">${d.getDate()}<span class="dots">${titik}</span>${kerja[s] ? `<span class="work"></span>` : ""}</button>`;
  }
  const m = METODE.find((x) => x.id === S.metode);
  let html = `<div class="panel">
    <div class="calhead">
      <button class="iconbtn" data-act="bulan" data-n="-1" aria-label="Bulan sebelumnya">‹</button>
      <b>${BULAN[b.getMonth()]} ${b.getFullYear()}</b>
      <button class="iconbtn" data-act="bulan" data-n="1" aria-label="Bulan berikutnya">›</button>
    </div>
    <div class="cal">${HARI.map((x) => `<div class="wd">${x}</div>`).join("")}${sel}</div>
    <div class="calkey"><span><i></i>Tenggat</span><span><i class="w"></i>Dikerjakan (${m.nama})</span>
      <button class="lnk" style="margin-left:auto" data-act="kehariini">Hari ini</button></div>
  </div>`;

  const tSel = tenggat[U.calSel] || [];
  const kSel = Object.entries(kerja[U.calSel] || {});
  html += seksi(`Tenggat ${fmtTgl(U.calSel)}`, tSel.length);
  html += peek("naga-4");
  html += tSel.length ? tSel.map((t, i) => kartuTugas(t, i, { ringkas: true })).join("")
                      : `<p class="sub2" style="margin:0 4px 8px">Tidak ada tenggat.</p>`;
  html += seksi(`Dikerjakan ${fmtTgl(U.calSel)}`, kSel.length);
  html += kSel.length ? kSel.map(([id, jam], i) => {
    const t = S.tasks.find((x) => x.id === id);
    if (!t) return "";
    const tg = tagOf(t);
    return `<div class="task c${tg.c}" data-id="${id}" style="--i:${i}">
      <div class="card" data-act="edit"><div class="row"><span class="avatar">${ic(tg.ikon)}</span>
      <div class="body"><div class="title">${esc(t.nama)}</div>
      <div class="chips"><span class="chip ok">${jam} jam hari itu</span><span class="chip">total ${t.p} jam</span></div></div></div></div></div>`;
  }).join("") : `<p class="sub2" style="margin:0 4px 8px">Tidak ada pekerjaan terjadwal.</p>`;
  return html;
}

// ===================================================================== view: Statistik
function vStatistik() {
  const semua = S.tasks.length;
  const selesai = S.tasks.filter((t) => t.done).length;
  const persen = semua ? Math.round((selesai / semua) * 100) : 0;
  const subTot = S.tasks.reduce((a, t) => a + t.sub.length, 0);
  const subOk = S.tasks.reduce((a, t) => a + t.sub.filter((s) => s.ok).length, 0);
  const beban = aktif().reduce((a, t) => a + t.p, 0);

  let html = `<div class="panel c1"><h3>Progres tugas</h3>
    <div class="ringwrap">
      <div class="ring" data-p="${persen}"><div>${persen}%<small>selesai</small></div></div>
      <div class="kv">
        <div><span>Total tugas</span><b>${semua}</b></div>
        <div><span>Selesai</span><b>${selesai}</b></div>
        <div><span>Belum selesai</span><b>${semua - selesai}</b></div>
        <div><span>Subtugas selesai</span><b>${subOk} / ${subTot}</b></div>
      </div></div></div>`;

  const skala = Math.max(beban, S.H, 1);
  html += `<div class="panel"><h3>Beban vs waktu tersedia</h3><div class="bars">
    <div class="bar c2"><div class="lbl">Beban tugas aktif<span>${beban} jam</span></div>
      <div class="trk"><i data-w="${(beban / skala) * 100}"></i></div></div>
    <div class="bar c4"><div class="lbl">Waktu tersedia (H)<span>${S.H} jam</span></div>
      <div class="trk"><i data-w="${(S.H / skala) * 100}"></i></div></div>
    </div><p class="sub2" style="margin:12px 0 0">${beban > S.H
      ? `Beban melebihi waktu tersedia ${beban - S.H} jam, jadi sebagian tugas tidak akan terjadwal.`
      : "Waktu tersedia cukup untuk semua tugas aktif (tenggat tetap bisa membatasi)."}</p></div>`;

  const perTag = S.tags.map((g) => ({ g, n: S.tasks.filter((t) => t.tag === g.id).length })).filter((x) => x.n);
  let sudut = 0;
  const seg = perTag.map(({ g, n }) => {
    const a = sudut; sudut += (n / Math.max(semua, 1)) * 360;
    return `${WARNA[g.c]} ${a}deg ${sudut}deg`;
  });
  html += `<div class="panel"><h3>Tugas per tag</h3><div class="ringwrap">
    <div class="donut" style="background:${seg.length ? `conic-gradient(${seg.join(",")})` : "var(--surface)"}"><div>${semua}<small>tugas</small></div></div>
    <div class="legend">${perTag.map(({ g, n }) => `<div class="c${g.c}"><i></i>${ic(g.ikon)} ${esc(g.nama)}<span>${n}</span></div>`).join("") || `<span class="sub2">Belum ada data.</span>`}</div>
  </div></div>`;

  if (U.hasil) {
    const tot = Math.max(U.hasil.total_w, 1);
    const terbaik = Math.max(...METODE.map((m) => U.hasil.metode[m.id].poin));
    html += `<div class="panel"><h3>Perbandingan metode greedy</h3><div class="bars">${METODE.map((m) => {
      const p = U.hasil.metode[m.id].poin;
      return `<div class="bar c${m.c}"><div class="lbl"><div>${ic(m.e)} ${m.nama}${p === terbaik && p > 0 ? ` ${ic("🏆")}` : ""}</div><span>${p} / ${U.hasil.total_w} poin</span></div>
        <div class="trk"><i data-w="${(p / tot) * 100}"></i></div></div>`;
    }).join("")}</div></div>`;
  }

  const hari = [...Array(7)].map((_, k) => {
    const s = iso(tambahHari(hariIni(), k));
    return { s, jam: aktif().filter((t) => t.due === s).reduce((a, t) => a + t.p, 0) };
  });
  const maks = Math.max(...hari.map((x) => x.jam), 1);
  html += `<div class="panel c3"><h3>Jam tugas menurut tenggat (7 hari)</h3><div class="cols">${hari.map((x, k) => `
    <div class="col${k === 0 ? " today" : ""}">${x.jam || ""}<i data-h="${(x.jam / maks) * 82}"></i>${k === 0 ? "Ini" : HARI[(dariIso(x.s).getDay() + 6) % 7]}</div>`).join("")}
  </div></div>`;
  return html;
}

// ===================================================================== sheet
function bukaSheet(html, setup) {
  const sh = $("#sheet");
  sh.innerHTML = `<div class="grip"></div>${html}`;
  sh.scrollTop = 0;
  sh.className = "sheet on";
  $("#scrim").classList.add("on");
  sh.onclick = null;
  setup?.(sh);
}
function tutupSheet() {
  $("#sheet").classList.remove("on");
  $("#scrim").classList.remove("on");
}

const stepper = (id, nilai, min, max) => `
  <div class="step"><button data-s="kurang" data-f="${id}">−</button>
  <input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${nilai}">
  <button data-s="tambah" data-f="${id}">+</button></div>`;

/* satu pendengar untuk semua tombol − / + di sheet */
$("#sheet").addEventListener("click", (e) => {
  const b = e.target.closest("[data-s='kurang'],[data-s='tambah']");
  if (!b) return;
  const inp = $("#" + b.dataset.f, $("#sheet"));
  const v = (parseInt(inp.value, 10) || 0) + (b.dataset.s === "tambah" ? 1 : -1);
  inp.value = Math.min(+inp.max, Math.max(+inp.min, v));
  inp.dispatchEvent(new Event("input"));
});

/* ---------- editor tugas ---------- */
function editor(t, dueAwal) {
  const baru = !t;
  const dr = t ? salin(t) : {
    id: uid(), nama: "", p: 2, w: 5, done: false, sub: [],
    due: dueAwal || iso(tambahHari(hariIni(), 1)),
    tag: U.filter !== "semua" ? U.filter : S.tags[0]?.id,
  };
  const tg = () => tagOf(dr);

  const html = `
    <h2>${baru ? "Tugas baru" : "Edit tugas"}</h2>
    <div class="f"><label>Nama tugas</label><input class="in" id="f-nama" maxlength="80" placeholder="mis. Laporan praktikum" value="${esc(dr.nama)}"></div>
    <div class="f"><label>Tag</label><div class="tagpick" id="f-tag"></div></div>
    <div class="f"><label>Prioritas</label><div class="range"><input type="range" id="f-w" min="1" max="10" value="${dr.w}"><b id="f-wv">${dr.w}</b></div></div>
    <div class="grid2">
      <div class="f"><label>Durasi (jam)</label>${stepper("f-p", dr.p, 1, 200)}</div>
      <div class="f"><label>Tenggat</label><input class="in" type="date" id="f-due" value="${dr.due}"></div>
    </div>
    <div class="quick" style="margin:-6px 0 6px">
      <button data-s="q" data-n="0">Hari ini</button><button data-s="q" data-n="1">Besok</button>
      <button data-s="q" data-n="3">+3 hari</button><button data-s="q" data-n="7">+7 hari</button>
    </div>
    <p class="sub2" id="f-info" style="margin:4px 2px 14px"></p>
    <div class="f"><label>Subtugas</label><div class="subed" id="f-sub"></div>
      <div class="quick"><button data-s="subtambah">＋ Subtugas</button></div></div>
    <div class="acts">
      ${baru ? "" : `<button class="btn del" data-s="hapus" aria-label="Hapus">${ic("🗑")}</button>`}
      <button class="btn sec2" data-s="batal">Batal</button>
      <button class="btn pri" data-s="simpan">${baru ? "Tambah" : "Simpan"}</button>
    </div>`;

  bukaSheet(html, (sh) => {
    const gambarTag = () => {
      $("#f-tag", sh).innerHTML = S.tags.map((g) => `
        <button class="c${g.c}${g.id === dr.tag ? " on" : ""}" data-s="tag" data-tag="${g.id}"><i>${ic(g.ikon)}</i>${esc(g.nama)}</button>`).join("");
      sh.className = `sheet on c${tg().c}`;
    };
    const gambarSub = () => {
      $("#f-sub", sh).innerHTML = dr.sub.map((s, k) => `
        <div class="r"><input class="in" data-k="${k}" value="${esc(s.t)}" placeholder="Subtugas ${k + 1}"><button data-s="subhapus" data-k="${k}">✕</button></div>`).join("");
      $$("#f-sub input", sh).forEach((inp) => inp.addEventListener("input", () => { dr.sub[+inp.dataset.k].t = inp.value; }));
    };
    const info = () => {
      const D = nilaiD(dr);
      const batas = Math.min(D * S.c, S.H);
      $("#f-info", sh).textContent = selisih(dr.due) < 0
        ? "Tenggat sudah lewat: tugas ini tidak bisa selesai tepat waktu."
        : `Tenggat ${D} hari → batas jam kerja ke-${batas} (min(D × ${S.c}, ${S.H})).`;
    };
    gambarTag(); gambarSub(); info();

    $("#f-w", sh).addEventListener("input", (e) => { $("#f-wv", sh).textContent = e.target.value; });
    $("#f-due", sh).addEventListener("input", (e) => { if (e.target.value) { dr.due = e.target.value; info(); } });

sh.onclick = (e) => {
      const b = e.target.closest("[data-s]");
      if (!b) return;
      const s = b.dataset.s;
      if (s === "tag") { dr.tag = b.dataset.tag; gambarTag(); }
      else if (s === "q") { dr.due = iso(tambahHari(hariIni(), +b.dataset.n)); $("#f-due", sh).value = dr.due; info(); }
      else if (s === "subtambah") { dr.sub.push({ t: "", ok: false }); gambarSub(); $$("#f-sub input", sh).at(-1).focus(); }
      else if (s === "subhapus") { dr.sub.splice(+b.dataset.k, 1); gambarSub(); }
      else if (s === "batal") tutupSheet();
      else if (s === "hapus") { tutupSheet(); hapusTugas(t); }
      else if (s === "simpan") simpanEditor();
    };
    $("#f-nama", sh).addEventListener("keydown", (e) => { if (e.key === "Enter") simpanEditor(); });

    function simpanEditor() {
      const nama = $("#f-nama", sh).value.trim();
      const p = parseInt($("#f-p", sh).value, 10);
      let ok = true;
      $("#f-nama", sh).classList.toggle("err", !nama);
      $("#f-p", sh).closest(".step").classList.toggle("err", !(p >= 1 && p <= 200));
      if (!nama || !(p >= 1 && p <= 200)) ok = false;
      if (!ok) return;
      Object.assign(dr, { nama, p, w: parseInt($("#f-w", sh).value, 10),
        sub: dr.sub.map((x) => ({ t: x.t.trim(), ok: x.ok })).filter((x) => x.t) });
      if (baru) S.tasks.push(dr);
      else Object.assign(S.tasks.find((x) => x.id === dr.id), dr);
      tutupSheet();
      ubah();
      toast(baru ? "Tugas ditambahkan" : "Perubahan disimpan");
    }
    if (baru) setTimeout(() => $("#f-nama", sh).focus(), 350);
  });
}

/* ---------- pengaturan ---------- */
function pengaturan() {
  const html = `
    <h2>Pengaturan</h2>
    <div class="grid2">
      <div class="f"><label>Total waktu tersedia (jam)</label>${stepper("s-H", S.H, 1, 500)}</div>
      <div class="f"><label>Jam belajar per hari</label>${stepper("s-c", S.c, 1, 24)}</div>
    </div>
    <div class="f"><label>Jam sudah terpakai hari ini (untuk rekomendasi)</label>${stepper("s-t", S.t, 0, 500)}</div>
    <div class="opt"><div>Mode gelap<small>Lebih nyaman untuk mata di malam hari</small></div>
      <button class="sw${S.theme === "dark" ? " on" : ""}" data-s="tema" aria-label="Mode gelap"></button></div>
    <div class="opt"><div>Tag<small>${S.tags.length} tag</small></div><button class="lnk" data-s="tagbaru">＋ Tag baru</button></div>
    <div id="s-tags"></div>
    <div class="opt"><div>Hapus tugas selesai<small>${S.tasks.filter((t) => t.done).length} tugas</small></div>
      <button class="lnk red" data-s="bersih">Hapus</button></div>
    <div class="opt"><div>Muat contoh dari jurnal<small>Mengganti semua tugas dengan 4 tugas contoh</small></div>
      <button class="lnk" data-s="contoh">Muat</button></div>
    <div class="acts"><button class="btn pri" data-s="tutup">Selesai</button></div>`;

  bukaSheet(html, (sh) => {
    const gambarTag = () => {
      $("#s-tags", sh).innerHTML = S.tags.map((g) => {
        const n = S.tasks.filter((t) => t.tag === g.id).length;
        return `<div class="opt c${g.c}" style="padding:8px 0"><div style="display:flex;gap:10px;align-items:center">
          <span class="avatar" style="width:34px;height:34px;font-size:16px">${ic(g.ikon)}</span>
          <div>${esc(g.nama)}<small>${n} tugas</small></div></div>
          ${S.tags.length > 1 ? `<button class="lnk red" data-s="taghapus" data-tag="${g.id}">✕</button>` : ""}</div>`;
      }).join("");
    };
    gambarTag();
    const ambil = () => {
      const H = parseInt($("#s-H", sh).value, 10);
      const c = parseInt($("#s-c", sh).value, 10);
      if (H >= 1 && c >= 1 && c <= 24 && (H !== S.H || c !== S.c)) { S.H = H; S.c = c; ubah(); }
    };
    $("#s-H", sh).addEventListener("input", ambil);
    $("#s-c", sh).addEventListener("input", ambil);
    $("#s-t", sh).addEventListener("input", () => {
      const t = parseInt($("#s-t", sh).value, 10);
      if (t >= 0 && t !== S.t) { S.t = t; ubah(); }
    });

    sh.onclick = (e) => {
      const b = e.target.closest("[data-s]");
      if (!b) return;
      const s = b.dataset.s;
      if (s === "tema") { S.theme = S.theme === "dark" ? "light" : "dark"; b.classList.toggle("on"); ubah(); }
      else if (s === "tagbaru") editorTag(true);
      else if (s === "taghapus") {
        const g = S.tags.find((x) => x.id === b.dataset.tag);
        const lain = S.tags.find((x) => x.id !== g.id);
        const n = S.tasks.filter((t) => t.tag === g.id).length;
        if (n && !confirm(`${n} tugas bertag "${g.nama}" akan dipindah ke "${lain.nama}". Lanjutkan?`)) return;
        S.tasks.forEach((t) => { if (t.tag === g.id) t.tag = lain.id; });
        S.tags = S.tags.filter((x) => x.id !== g.id);
        if (U.filter === g.id) U.filter = "semua";
        gambarTag(); ubah();
      } else if (s === "bersih") {
        const lama = salin(S.tasks);
        const n = S.tasks.filter((t) => t.done).length;
        if (!n) return;
        S.tasks = S.tasks.filter((t) => !t.done);
        tutupSheet(); ubah();
        toast(`${n} tugas selesai dihapus`, () => { S.tasks = lama; ubah(); });
      } else if (s === "contoh") {
        if (!confirm("Ganti semua tugas dengan contoh dari jurnal?")) return;
        const lama = salin(S);
        const c = contoh();
        Object.assign(S, { tasks: c.tasks, H: c.H, c: c.c });
        S.tags = S.tags.length ? S.tags : c.tags;
        for (const g of TAG_AWAL) if (!S.tags.some((x) => x.id === g.id)) S.tags.push(salin(g));
        tutupSheet(); ubah();
        toast("Contoh dimuat", () => { S = lama; ubah(); });
      } else if (s === "tutup") tutupSheet();
    };
  });
}

/* ---------- tag baru ---------- */
function editorTag(dariPengaturan) {
  const dr = { nama: "", ikon: EMOJI[S.tags.length % EMOJI.length], c: S.tags.length % WARNA.length };
  const html = `
    <h2>Tag baru</h2>
    <div class="f"><label>Nama tag</label><input class="in" id="t-nama" maxlength="20" placeholder="mis. Magang"></div>
    <div class="f"><label>Ikon</label><div class="emojis" id="t-ikon"></div></div>
    <div class="f"><label>Warna</label><div class="swatch" id="t-warna"></div></div>
    <div class="acts"><button class="btn sec2" data-s="batal">Batal</button><button class="btn pri" data-s="simpan">Buat tag</button></div>`;
  bukaSheet(html, (sh) => {
    const gambar = () => {
      $("#t-ikon", sh).innerHTML = EMOJI.map((e) => `<button class="${e === dr.ikon ? "on" : ""}" data-s="ikon" data-e="${e}">${ic(e)}</button>`).join("");
      $("#t-warna", sh).innerHTML = WARNA.map((_, k) => `<button class="c${k}${k === dr.c ? " on" : ""}" data-s="warna" data-c="${k}"></button>`).join("");
    };
    gambar();
    setTimeout(() => $("#t-nama", sh).focus(), 350);
    sh.onclick = (e) => {
      const b = e.target.closest("[data-s]");
      if (!b) return;
      const s = b.dataset.s;
      if (s === "ikon") { dr.ikon = b.dataset.e; gambar(); }
      else if (s === "warna") { dr.c = +b.dataset.c; gambar(); }
      else if (s === "batal") dariPengaturan ? pengaturan() : tutupSheet();
      else if (s === "simpan") {
        const nama = $("#t-nama", sh).value.trim();
        if (!nama) { $("#t-nama", sh).classList.add("err"); return; }
        const g = { id: uid(), nama, ikon: dr.ikon, c: dr.c };
        S.tags.push(g);
        ubah();
        if (dariPengaturan) pengaturan();
        else { U.filter = g.id; tutupSheet(); render(); }
        toast(`Tag "${nama}" dibuat`);
      }
    };
  });
}

// ===================================================================== aksi
function hapusTugas(t) {
  const k = S.tasks.indexOf(t);
  if (k < 0) return;
  S.tasks.splice(k, 1);
  ubah();
  toast("Tugas dihapus", () => { S.tasks.splice(k, 0, t); ubah(); });
}

let timerToast;
function toast(pesan, urungkan) {
  const el = $("#toast");
  el.innerHTML = `<span>${ikonkan(esc(pesan))}</span>${urungkan ? `<button id="undo">Urungkan</button>` : ""}`;
  el.classList.add("on");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => el.classList.remove("on"), 3800);
  if (urungkan) $("#undo").onclick = () => { el.classList.remove("on"); urungkan(); };
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#sheet")) return;
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const id = el.closest("[data-id]")?.dataset.id;
  const t = S.tasks.find((x) => x.id === id);
  switch (el.dataset.act) {
    case "toggle":
      if (!t) return;
      if (!t.done) {
        el.classList.add("pop");
        setTimeout(() => {
          t.done = true; ubah();
          toast("Tugas selesai", () => { t.done = false; ubah(); });
        }, 280);
      } else { t.done = false; ubah(); }
      break;
    case "sub":
      if (t) { const s = t.sub[+el.dataset.i]; s.ok = !s.ok; simpan(); renderView(); }
      break;
    case "edit": if (t) editor(t); break;
    case "rekselesai": {
      if (!t) return;
      const tLama = S.t;
      t.done = true;
      S.t += t.p;
      ubah();
      toast(`${t.nama} selesai · jam ke-${S.t}`, () => { t.done = false; S.t = tLama; ubah(); });
      break;
    }
    case "filter": U.filter = el.dataset.tag; U.anim = true; render(); break;
    case "tagbaru": editorTag(false); break;
    case "cari":
      U.cariBuka = !U.cariBuka; if (!U.cariBuka) U.cari = "";
      render(); if (U.cariBuka) $("#cari")?.focus();
      break;
    case "menu": pengaturan(); break;
    case "tema": S.theme = S.theme === "dark" ? "light" : "dark"; ubah(); break;
    case "togselesai": U.tutupSelesai = !U.tutupSelesai; U.anim = true; renderView(); break;
    case "metode": S.metode = el.dataset.m; simpan(); U.anim = true; render(); break;
    case "bulan":
      U.calBulan = new Date(U.calBulan.getFullYear(), U.calBulan.getMonth() + +el.dataset.n, 1);
      render(); break;
    case "hari": {
      U.calSel = el.dataset.d;
      const d = dariIso(U.calSel);
      if (d.getMonth() !== U.calBulan.getMonth()) U.calBulan = new Date(d.getFullYear(), d.getMonth(), 1);
      render(); break;
    }
    case "kehariini":
      U.calSel = iso(hariIni());
      U.calBulan = new Date(hariIni().getFullYear(), hariIni().getMonth(), 1);
      render(); break;
  }
});

$("#nav").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-view]");
  if (!b || b.dataset.view === U.view) return;
  U.view = b.dataset.view;
  history.replaceState(null, "", "#" + U.view);
  U.anim = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
});
$("#fab").addEventListener("click", () => editor(null, U.view === "kalender" ? U.calSel : undefined));
$("#scrim").addEventListener("click", tutupSheet);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") tutupSheet();
  if (e.key === "n" && !e.target.closest("input") && !$("#sheet").classList.contains("on") && U.view === "tugas") {
    e.preventDefault(); editor(null);
  }
});
/* tanggal berganti saat aplikasi terbuka semalaman */
let hariTerakhir = iso(hariIni());
setInterval(() => {
  if (iso(hariIni()) !== hariTerakhir) { hariTerakhir = iso(hariIni()); cekHari(S); ubah(); }
}, 60000);

render();
hitung();
