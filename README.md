<div align="center">
  <h1 align="center"> Optimasi Penjadwalan Tugas Mahasiswa </br> Greedy & Divide and Conquer</h1>

Aplikasi penyusun jadwal tugas kuliah berbasis algoritma Greedy
> Membandingkan tiga strategi *greedy* untuk memaksimalkan total prioritas tugas yang selesai tepat waktu, lewat web dan terminal.

</div>

---

## Daftar Isi

- [Deskripsi Proyek](#deskripsi-proyek)
- [Landasan Algoritma](#landasan-algoritma)
- [Tampilan Aplikasi](#tampilan-aplikasi)
- [Struktur Proyek](#struktur-proyek)
- [Instalasi](#instalasi)
- [Cara Penggunaan](#cara-penggunaan)
- [Hasil Pengujian](#hasil-pengujian)
- [Contoh Keluaran Terminal](#contoh-keluaran-terminal)
- [Detail Teknis](#detail-teknis)
- [Dokumentasi API](#dokumentasi-api)
- [Keterbatasan](#keterbatasan)
- [Referensi](#referensi)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Lisensi](#-lisensi)

---

## Deskripsi Proyek

Mahasiswa sering menghadapi beberapa tugas dengan durasi, prioritas, dan tenggat berbeda dalam waktu yang terbatas. Proyek ini memodelkannya sebagai **penjadwalan satu mesin dengan tenggat** dan menyelesaikannya dengan pendekatan *greedy*, tanpa pustaka tambahan.

Program memungkinkan pengguna untuk:
- Menyusun jadwal dengan **tiga strategi greedy** dan membandingkan hasilnya
- Mendapat **rekomendasi tugas berikutnya** beserta peringatan tugas darurat
- Melihat **ringkasan jadwal per minggu** yang dihitung dengan *divide and conquer*
- Mengelola tugas lewat **antarmuka web** (tag, subtugas, kalender, statistik) atau **terminal**

---

## Landasan Algoritma

| Konsep | Penjelasan |
|--------|-----------|
| **Tenggat Efektif** | `min(D × c, H)`: tenggat dalam jam kerja, dibatasi waktu tersedia |
| **Skor Urgensi** | `w + 10/(D+1)`: makin penting dan makin dekat, makin tinggi |
| **Greedy Referensi** | Pilih skor urgensi tertinggi yang muat di `H`, tanpa cek tenggat, O(n²) |
| **Greedy EDF** | Pilih tenggat terdekat, lewati yang akan terlambat, O(n log n) |
| **Greedy Rasio** | Pilih `w/p` terbesar selama jadwal tetap layak, O(n² log n) |
| **Slack** | Sisa waktu longgar sebelum sebuah tugas pasti terlambat |
| **Divide and Conquer** | Membagi rentang minggu menjadi dua untuk membuat ringkasan, O(n + M) |

### Persamaan Inti

```
maksimalkan  Σ w · [selesai ≤ min(D × c, H)]

slack = min(D × c, H) − t − p
```

Dimana:
- **p** = durasi tugas (jam)
- **w** = prioritas tugas (1–10)
- **D** = tenggat (hari dari sekarang)
- **c** = jam belajar per hari
- **H** = total waktu tersedia (jam)
- **t** = jam yang sudah terpakai
- **n** = banyak tugas, **M** = banyak minggu

> Ketiga strategi **tidak menjamin hasil optimal**.

---

## Tampilan Aplikasi

### Mode Terang

<div align="center">

<table>
  <tr>
    <td align="center" width="33%">
      <b>Tugas</b><br/><sub>Rekomendasi dan daftar tugas</sub><br/><br/>
      <img src="Screenshots/light_tugas.png" alt="Tugas (mode terang)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Jadwal</b><br/><sub>Perbandingan strategi</sub><br/><br/>
      <img src="Screenshots/light_jadwal.png" alt="Jadwal (mode terang)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Ringkasan Mingguan</b><br/><sub>Jam dan prioritas per minggu</sub><br/><br/>
      <img src="Screenshots/light_ringkasan.png" alt="Ringkasan Mingguan (mode terang)" width="100"/>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <b>Kalender</b><br/><sub>Tenggat dan hari pengerjaan</sub><br/><br/>
      <img src="Screenshots/light_kalender.png" alt="Kalender (mode terang)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Statistik</b><br/><sub>Progres dan beban tugas</sub><br/><br/>
      <img src="Screenshots/light_statistik.png" alt="Statistik (mode terang)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Formulir Tugas</b><br/><sub>Tambah atau ubah tugas</sub><br/><br/>
      <img src="Screenshots/light_form.png" alt="Formulir Tugas (mode terang)" width="100"/>
    </td>
  </tr>
</table>

</div>

### Mode Gelap

<div align="center">

<table>
  <tr>
    <td align="center" width="33%">
      <b>Tugas</b><br/><sub>Rekomendasi dan daftar tugas</sub><br/><br/>
      <img src="Screenshots/dark_tugas.png" alt="Tugas (mode gelap)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Jadwal</b><br/><sub>Perbandingan strategi</sub><br/><br/>
      <img src="Screenshots/dark_jadwal.png" alt="Jadwal (mode gelap)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Ringkasan Mingguan</b><br/><sub>Jam dan prioritas per minggu</sub><br/><br/>
      <img src="Screenshots/dark_ringkasan.png" alt="Ringkasan Mingguan (mode gelap)" width="100"/>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <b>Kalender</b><br/><sub>Tenggat dan hari pengerjaan</sub><br/><br/>
      <img src="Screenshots/dark_kalender.png" alt="Kalender (mode gelap)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Statistik</b><br/><sub>Progres dan beban tugas</sub><br/><br/>
      <img src="Screenshots/dark_statistik.png" alt="Statistik (mode gelap)" width="100"/>
    </td>
    <td align="center" width="33%">
      <b>Formulir Tugas</b><br/><sub>Tambah atau ubah tugas</sub><br/><br/>
      <img src="Screenshots/dark_form.png" alt="Formulir Tugas (mode gelap)" width="100"/>
    </td>
  </tr>
</table>

</div>

---

## Struktur Proyek

```
Optimasi-Penjadwalan-Tugas-Mahasiswa/
│
├── perhitungan_algoritma.py   # Semua algoritma & program terminal
├── server_gui.py              # Server web & endpoint /api/jadwal
│
├── web/                       # Antarmuka web
│   ├── index.html             # Kerangka halaman
│   ├── style.css              # Tampilan mode gelap & terang
│   ├── app.js                 # Interaksi & penyimpanan data
│   └── assets/ikon/           # Ikon & maskot
│
├── screenshot/                # Gambar dokumentasi
│
└── README.md
```

---

## Instalasi

### Dependencies

- Python 3 (diuji dengan 3.12)
- Browser


### Unduh Proyek

```bash
git clone https://github.com/al-dhiif/Optimasi-Penjadwalan-Tugas-Mahasiswa.git
cd Optimasi-Penjadwalan-Tugas-Mahasiswa
```

---

## Cara Penggunaan

### 1. Jalankan Aplikasi

Antarmuka web (browser terbuka otomatis di `http://127.0.0.1:8765/`):

```bash
python server_gui.py
```

Tanpa membuka browser atau dengan port lain:

```bash
python server_gui.py --no-browser --port 8766
```

Program terminal:

```bash
python perhitungan_algoritma.py
```

### 2. Alur Penggunaan Web

```
1. Klik [☰ Pengaturan]     →  Atur waktu tersedia (H) & jam belajar per hari (c)

2. Klik [tombol pensil]    →  Tambah tugas
   └─ Nama, tag, prioritas, durasi, tenggat, subtugas

3. Buka tab [Tugas]        →  Lihat tugas yang disarankan
   └─ Klik [Selesai]       →  Rekomendasi berikutnya dihitung

4. Buka tab [Jadwal]       →  Bandingkan ketiga strategi

5. Buka tab [Kalender] / [Statistik]
   └─ Pembagian waktu & progres
```

### 3. Alur Penggunaan Terminal

```
1. Masukkan jumlah tugas, H, dan c
2. Masukkan nama, durasi, prioritas, dan tenggat tiap tugas
3. Program menampilkan jadwal ketiga strategi & perbandingannya
4. Pilih menu:
   ├─ 1  →  Ringkasan jadwal per minggu
   ├─ 2  →  Rekomendasi tugas berikutnya
   └─ 0  →  Selesai
```

> Di web, tenggat dipilih sebagai tanggal: hari ini dihitung `D = 1`, besok `D = 2`, dan yang sudah lewat `D = 0`. Data tugas disimpan di `localStorage` browser.

---

## Hasil Pengujian

Nilai berupa total prioritas tugas yang selesai tepat waktu.

| Kasus | Greedy referensi | EDF | Rasio | Optimal* | Total prioritas |
|---|:---:|:---:|:---:|:---:|:---:|
| 1. Empat tugas (H = 24, c = 6) | 17 | 18 | 18 | 23 | 26 |
| 2. Tiga tugas (H = 10, c = 5) | 10 | 6 | 6 | 10 | 23 |
| 3. Delapan tugas, dua minggu (H = 60, c = 5) | 27 | 49 | 49 | 50 | 53 |

\*Diperoleh dengan memeriksa semua himpunan tugas secara terpisah; program tidak menyertakan algoritma eksak.

<details>
<summary><b>Data tiap kasus</b> (durasi, prioritas, tenggat dalam hari)</summary>

- **Kasus 1:** Responsi Metnum (4, 6, 2), Belajar sql (2, 3, 1), Projek PBO (12, 8, 5), Makalah DAA (8, 9, 7)
- **Kasus 2:** A (10, 10, 2), B (6, 7, 2), C (5, 6, 2)
- **Kasus 3:** Belajar Matdis (3, 6, 1), Laporan Praktikum SO (6, 7, 2), Belajar sql (4, 3, 3), UTS PBO (10, 10, 5), Persiapan PKM (8, 4, 6), Presentasi Metnum (5, 6, 8), Responsi Metnum (15, 9, 10), Laporan PBO (12, 8, 12)

</details>

---

## Contoh Keluaran Terminal

Keluaran untuk data kasus 1 (`H = 24`, `c = 6`).

<details>
<summary><b>Perbandingan ketiga strategi</b></summary>

```text
JADWAL GREEDY REFERENSI (SKOR URGENSI)
No  Nama                    Mulai  Selesai  Batas  Status
1   Makalah DAA                0j       8j    24j  Tepat waktu
2   Projek PBO                 8j      20j    24j  Tepat waktu
3   Responsi Metnum           20j      24j    12j  TERLAMBAT

JADWAL GREEDY RASIO (PRIORITAS/DURASI)
No  Nama                    Mulai  Selesai  Batas  Status
1   Belajar sql                0j       2j     6j  Tepat waktu
2   Responsi Metnum            2j       6j    12j  Tepat waktu
3   Makalah DAA                6j      14j    24j  Tepat waktu

PERBANDINGAN
Greedy referensi (skor urgensi)    :  17 poin
Greedy EDF                         :  18 poin  <- terbaik
Greedy rasio (w/p + cek tenggat)   :  18 poin  <- terbaik
```

</details>

<details>
<summary><b>Rekomendasi tugas berikutnya</b></summary>

```text
Jam ke-0: kerjakan Belajar sql  [DARURAT]
  Durasi 2 jam, prioritas 3, batas jam ke-6, sisa waktu (slack) 4 jam
Jam ke-2: kerjakan Responsi Metnum  [DARURAT]
  Durasi 4 jam, prioritas 6, batas jam ke-12, sisa waktu (slack) 6 jam
Jam ke-6: kerjakan Projek PBO  [DARURAT]
  Durasi 12 jam, prioritas 8, batas jam ke-24, sisa waktu (slack) 6 jam
Jam ke-18: tidak ada tugas yang masih bisa selesai tepat waktu.
```

</details>

<details>
<summary><b>Ringkasan jadwal per minggu</b></summary>

```text
RINGKASAN PER MINGGU - Greedy rasio (w/p + cek tenggat)
Minggu    Jumlah tugas  Total jam  Total prioritas
1                    3         14               18
Total                3         14               18
(1 minggu = 7 x 6 = 42 jam kerja; tugas dihitung di minggu jam mulainya)
```

</details>

---

## Detail Teknis

### `perhitungan_algoritma.py` -> Inti Perhitungan

| Fungsi | Kegunaan |
|--------|----------|
| `skor_urgensi()` | Menghitung skor urgensi |
| `tenggat_jam()` | Menghitung tenggat efektif |
| `greedy_referensi()` | Jadwal menurut skor urgensi |
| `greedy_edf()` | Jadwal menurut tenggat terdekat |
| `greedy_rasio()` | Jadwal menurut rasio `w/p` dengan cek tenggat |
| `rekomendasi_berikutnya()` | Memilih satu tugas berikutnya |
| `urutan_rekomendasi()` | Mengulang rekomendasi sampai tidak ada tugas layak |
| `ringkas_per_minggu()` | Ringkasan per minggu (*divide and conquer*) |

**Alur Rekomendasi:**
```
Tugas belum selesai → Saring yang slack ≥ 0
                    → Ada yang darurat (slack ≤ c)?
                        ├─ Ya    → slack terkecil (seri: w/p terbesar)
                        └─ Tidak → w/p terbesar
```

**Alur Ringkasan per Minggu:**
```
RINGKAS(a, b)
  ├─ a = b    → jumlahkan tugas, jam, prioritas minggu a
  └─ selainnya → RINGKAS(a, tengah) + RINGKAS(tengah + 1, b)
```

### `server_gui.py` -> Server Web

- Menyajikan folder `web/` dan menerima `POST /api/jadwal`
- Tidak menghitung algoritma sendiri, hanya memanggil fungsi dari `perhitungan_algoritma.py`
- Menolak data tidak valid dengan status `400`

### `web/app.js` -> Antarmuka

- Mengirim data tugas ke server setiap kali ada perubahan
- Empat tab: Tugas, Jadwal, Kalender, Statistik
- Mode gelap dan terang

---

## Dokumentasi API

`server_gui.py` menyediakan satu endpoint, `POST /api/jadwal`.

Contoh permintaan:

```json
{
  "H": 24,
  "c": 6,
  "t": 0,
  "tugas": [
    { "id": "1", "nama": "Belajar sql", "p": 2, "w": 3, "D": 1 }
  ]
}
```

`t` adalah jam yang sudah terpakai (boleh dikosongkan, bawaan 0).

| Bidang jawaban | Isi |
|---|---|
| `metode` | Urutan, poin, waktu terpakai, dan ringkasan mingguan untuk `referensi`, `edf`, `rasio` |
| `rekomendasi` | Urutan tugas yang disarankan mulai jam ke-`t` |
| `darurat` | Daftar id tugas darurat |
| `slack`, `skor`, `tenggat` | Nilai untuk setiap id tugas |
| `total_w` | Total prioritas semua tugas |

Data yang tidak valid dijawab dengan status `400` dan bidang `error`.

---

## Keterbatasan

- Pengujian hanya memakai kasus kecil dan fiktif; waktu eksekusi tidak diukur.
- Ambang darurat ditetapkan satu hari kerja tanpa menguji nilai lain.
- Kolom prioritas pada ringkasan per minggu ikut menghitung tugas yang terlambat.
- Model belum mencakup tugas yang dapat dicicil atau yang muncul di tengah periode.
- Antarmuka belum diuji dengan pengguna.

---

## Referensi

- Gamadrian, M.A. (2025). *Optimalisasi Kinerja Akademik Mahasiswa Menggunakan Pendekatan Algoritma Greedy untuk Penjadwalan Tugas*. Makalah IF2211 Strategi Algoritma, Institut Teknologi Bandung.
- Pinedo, M.L. (2016). *Scheduling: Theory, Algorithms, and Systems* (edisi ke-5). Springer.
- Cormen, T.H., Leiserson, C.E., Rivest, R.L., dan Stein, C. (2022). *Introduction to Algorithms* (edisi ke-4). MIT Press.
- Kleinberg, J. dan Tardos, É. (2006). *Algorithm Design*. Pearson Addison-Wesley.

---
<div align="center">
  
## Teknologi yang Digunakan

![Python](https://img.shields.io/badge/Python-3-blue?style=flat-square&logo=python)
![HTML5](https://img.shields.io/badge/HTML5-Struktur-orange?style=flat-square&logo=html5)
![CSS3](https://img.shields.io/badge/CSS3-Tampilan-purple?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-Interaksi-yellow?style=flat-square&logo=javascript)
![Greedy](https://img.shields.io/badge/Algoritma-Greedy-green?style=flat-square)
![DnC](https://img.shields.io/badge/Algoritma-Divide%20and%20Conquer-red?style=flat-square)

</div>

---

## 📄 Lisensi

<p align="center">
Proyek ini dikembangkan untuk keperluan mata kuliah </br> Desain & Analisis Algoritma | Informatika, Universitas Sebelas Maret
</br>
ALYAA NADHIIFAH </br>
GITA FLORENSIA ADI </br>
PHOEBE THEODORE BEATRICE </br>
RESPANANDA AYUNING TYAS </br>
</p>

---

<p align="center">
  <i>Optimasi Penjadwalan Tugas Mahasiswa © 2026 — Powered by Greedy & Divide and Conquer</i>
</p>
