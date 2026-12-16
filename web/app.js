


































































































































































































































































































































































































































































































































































































































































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
