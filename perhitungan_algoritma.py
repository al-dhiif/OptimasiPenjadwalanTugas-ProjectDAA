"""
Perhitungan algoritma penjadwalan tugas mahasiswa (dipakai terminal dan tampilan web)

Mengikuti pendekatan Gamadrian (2025):
  1. Hitung skor urgensi tiap tugas: skor = prioritas + 10 / (tenggat_hari + 1)
  2. Selama masih ada waktu, cari (pencarian linear) tugas berskor tertinggi
     yang durasinya masih muat dalam sisa waktu, lalu jadwalkan.

Sebagai pembanding, program juga menjalankan Greedy EDF dan Greedy rasio
(w/p dengan pemeriksaan tenggat) dari laporan.

Fitur tambahan (README_Fitur_2_dan_4.md):
  Fitur 2 (Greedy)             : rekomendasi tugas berikutnya + mode tugas darurat
  Fitur 4 (Divide and Conquer) : ringkasan jadwal per minggu

Jalankan:  python perhitungan_algoritma.py
"""

from __future__ import annotations

import bisect


# ---------------------------------------------------------------------------
# Input dari terminal
# ---------------------------------------------------------------------------

def input_int(prompt: str, minimum: int | None = None, maksimum: int | None = None) -> int:
    while True:
        teks = input(prompt).strip()
        try:
            nilai = int(teks)
        except ValueError:
            print("  Masukkan bilangan bulat.")
            continue
        if minimum is not None and nilai < minimum:
            print(f"  Nilai minimal {minimum}.")
        elif maksimum is not None and nilai > maksimum:
            print(f"  Nilai maksimal {maksimum}.")
        else:
            return nilai


def input_tugas() -> tuple[list[dict], int, int]:
    print("=" * 60)
    print("  PENJADWALAN TUGAS MAHASISWA - ALGORITMA GREEDY")
    print("=" * 60)
    n = input_int("Jumlah tugas                    : ", 1)
    H = input_int("Total waktu tersedia (jam)      : ", 1)
    c = input_int("Jam belajar per hari            : ", 1, 24)

    tugas = []
    for i in range(1, n + 1):
        print(f"\nTugas ke-{i}")
        nama = input("  Nama tugas                  : ").strip() or f"Tugas {i}"
        p = input_int("  Durasi pengerjaan (jam)     : ", 1)
        w = input_int("  Prioritas (1-10)            : ", 1, 10)
        D = input_int("  Tenggat (hari dari sekarang): ", 0)
        tugas.append({"nama": nama, "p": p, "w": w, "D": D})
    return tugas, H, c


# ---------------------------------------------------------------------------
# Perhitungan
# ---------------------------------------------------------------------------

def skor_urgensi(t: dict) -> float:
    return t["w"] + 10 / (t["D"] + 1)


def tenggat_jam(t: dict, H: int, c: int) -> int:
    """Tenggat efektif dalam jam kerja: min(D * c, H)."""
    return min(t["D"] * c, H)


def greedy_referensi(tugas: list[dict], H: int) -> list[dict]:
    """Pencarian linear berulang: ambil skor tertinggi yang masih muat. O(n^2)."""
    sisa_tugas = list(tugas)
    sisa_waktu = H
    jadwal = []
    while True:
        terbaik = None
        for t in sisa_tugas:                     # cari kandidat terbaik
            if t["p"] <= sisa_waktu and (terbaik is None or skor_urgensi(t) > skor_urgensi(terbaik)):
                terbaik = t
        if terbaik is None:                      # tidak ada yang muat lagi
            break
        jadwal.append(terbaik)
        sisa_tugas.remove(terbaik)
        sisa_waktu -= terbaik["p"]
    return jadwal


def greedy_edf(tugas: list[dict], H: int, c: int) -> list[dict]:
    jadwal, waktu = [], 0
    for t in sorted(tugas, key=lambda t: (tenggat_jam(t, H, c), t["p"])):
        if waktu + t["p"] <= tenggat_jam(t, H, c):
            jadwal.append(t)
            waktu += t["p"]
    return jadwal


def greedy_rasio(tugas: list[dict], H: int, c: int) -> list[dict]:
    S: list[dict] = []
    for t in sorted(tugas, key=lambda t: -t["w"] / t["p"]):
        calon = sorted(S + [t], key=lambda x: tenggat_jam(x, H, c))
        waktu, layak = 0, True
        for x in calon:
            waktu += x["p"]
            if waktu > tenggat_jam(x, H, c):
                layak = False
                break
        if layak:
            S = calon
    return S


# ---------------------------------------------------------------------------
# Fitur 2 (Greedy): rekomendasi tugas berikutnya dan mode tugas darurat
# ---------------------------------------------------------------------------

def slack(x: dict, t: int, H: int, c: int) -> int:
    """Sisa waktu tugas x jika dikerjakan mulai jam ke-t: tenggat_jam - t - p."""
    return tenggat_jam(x, H, c) - t - x["p"]


def rekomendasi_berikutnya(tugas: list[dict], selesai: set, t: int, H: int, c: int,
                           ambang: int | None = None) -> tuple[dict | None, bool]:
    """Kembalikan (tugas yang disarankan, apakah darurat). O(n).

    - Tugas layak  : belum selesai dan slack >= 0.
    - Tugas darurat: layak dan slack <= ambang (default c = satu hari kerja).
    Darurat dipilih dengan slack terkecil (seri: w/p terbesar); jika tidak ada
    yang darurat, dipilih tugas layak dengan w/p terbesar seperti greedy_rasio.
    `selesai` berisi id() tugas yang sudah selesai.
    """
    ambang = c if ambang is None else ambang
    layak = [x for x in tugas if id(x) not in selesai and slack(x, t, H, c) >= 0]
    if not layak:
        return None, False
    darurat = [x for x in layak if slack(x, t, H, c) <= ambang]
    if darurat:
        return min(darurat, key=lambda x: (slack(x, t, H, c), -x["w"] / x["p"])), True
    return max(layak, key=lambda x: x["w"] / x["p"]), False


def daftar_darurat(tugas: list[dict], selesai: set, t: int, H: int, c: int,
                   ambang: int | None = None) -> list[dict]:
    """Semua tugas darurat pada jam ke-t: belum selesai dan 0 <= slack <= ambang."""
    ambang = c if ambang is None else ambang
    return [x for x in tugas if id(x) not in selesai and 0 <= slack(x, t, H, c) <= ambang]


def urutan_rekomendasi(tugas: list[dict], selesai: set, t: int, H: int, c: int,
                       ambang: int | None = None) -> list[tuple[dict, bool, int, int]]:
    """Ulangi rekomendasi_berikutnya seperti menu terminal: setiap tugas yang
    disarankan dianggap selesai dan t naik sebesar p. Kembalikan daftar
    (tugas, darurat, jam mulai, slack) sampai tidak ada tugas layak lagi."""
    selesai = set(selesai)
    hasil = []
    while True:
        rek, darurat = rekomendasi_berikutnya(tugas, selesai, t, H, c, ambang)
        if rek is None:
            return hasil
        hasil.append((rek, darurat, t, slack(rek, t, H, c)))
        selesai.add(id(rek))
        t += rek["p"]


# ---------------------------------------------------------------------------
# Fitur 4 (Divide and Conquer): ringkasan jadwal per minggu
# ---------------------------------------------------------------------------

def ringkas_per_minggu(jadwal: list[dict], H: int, c: int) -> list[tuple[int, int, int, int]]:
    """Ringkas jadwal (urut waktu) menjadi baris (minggu, jumlah tugas, total jam,
    total prioritas). Minggu ke-k = jam [(k-1)*7c, k*7c); tugas masuk ke minggu
    tempat jam mulainya berada. Rentang minggu dibagi dua secara rekursif. O(n + M).
    """
    jam_minggu = 7 * c
    M = -(-H // jam_minggu)          # ceil(H / 7c)
    item, waktu = [], 0
    for x in jadwal:
        item.append((waktu // jam_minggu + 1, x["p"], x["w"]))
        waktu += x["p"]
    kunci = [m for m, _, _ in item]

    def rec(a: int, b: int) -> list[tuple[int, int, int, int]]:
        if a == b:
            lo = bisect.bisect_left(kunci, a)
            hi = bisect.bisect_right(kunci, a)
            bagian = item[lo:hi]
            return [(a, len(bagian), sum(p for _, p, _ in bagian), sum(w for _, _, w in bagian))]
        m = (a + b) // 2
        return rec(a, m) + rec(m + 1, b)

    return rec(1, M) if M >= 1 else []


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def tampil_data(tugas: list[dict], H: int, c: int) -> None:
    print("\n" + "=" * 60)
    print("  DATA TUGAS")
    print("=" * 60)
    print(f"{'No':<3} {'Nama':<22} {'Durasi':>6} {'Prior':>5} {'Tenggat':>8} {'Skor':>7}")
    print("-" * 60)
    for i, t in enumerate(sorted(tugas, key=lambda t: -skor_urgensi(t)), 1):
        print(f"{i:<3} {t['nama'][:22]:<22} {t['p']:>5}j {t['w']:>5} "
              f"{t['D']:>4} hari {skor_urgensi(t):>7.2f}")


def tampil_jadwal(judul: str, jadwal: list[dict], tugas: list[dict], H: int, c: int) -> int:
    print("\n" + "=" * 60)
    print(f"  {judul}")
    print("=" * 60)
    print(f"{'No':<3} {'Nama':<22} {'Mulai':>6} {'Selesai':>8} {'Batas':>6}  Status")
    print("-" * 60)
    waktu, total = 0, 0
    for i, t in enumerate(jadwal, 1):
        mulai, waktu = waktu, waktu + t["p"]
        batas = tenggat_jam(t, H, c)
        tepat = waktu <= batas
        if tepat:
            total += t["w"]
        print(f"{i:<3} {t['nama'][:22]:<22} {mulai:>5}j {waktu:>7}j {batas:>5}j  "
              f"{'Tepat waktu' if tepat else 'TERLAMBAT'}")
    terjadwal = {id(t) for t in jadwal}
    tidak = [t["nama"] for t in tugas if id(t) not in terjadwal]
    print("-" * 60)
    print(f"Waktu terpakai           : {waktu} dari {H} jam")
    print(f"Tugas tidak dijadwalkan  : {', '.join(tidak) if tidak else '-'}")
    print(f"Total prioritas tepat waktu: {total} dari {sum(t['w'] for t in tugas)}")
    return total


def tampil_ringkasan(judul: str, jadwal: list[dict], H: int, c: int) -> None:
    print("\n" + "=" * 60)
    print(f"  RINGKASAN PER MINGGU - {judul}")
    print("=" * 60)
    print(f"{'Minggu':<8} {'Jumlah tugas':>13} {'Total jam':>10} {'Total prioritas':>16}")
    print("-" * 60)
    baris = ringkas_per_minggu(jadwal, H, c)
    for m, n, jam, w in baris:
        print(f"{m:<8} {n:>13} {jam:>10} {w:>16}")
    print("-" * 60)
    print(f"{'Total':<8} {sum(b[1] for b in baris):>13} {sum(b[2] for b in baris):>10} "
          f"{sum(b[3] for b in baris):>16}")
    print(f"(1 minggu = 7 x {c} = {7 * c} jam kerja; tugas dihitung di minggu jam mulainya)")


def menu_rekomendasi(tugas: list[dict], H: int, c: int) -> None:
    print("\n" + "=" * 60)
    print("  REKOMENDASI TUGAS BERIKUTNYA")
    print("=" * 60)
    t = input_int("Jam yang sudah terpakai (0 jika baru mulai): ", 0)
    for i, x in enumerate(tugas, 1):
        print(f"  {i}. {x['nama']}")
    teks = input("Nomor tugas yang sudah selesai (pisahkan koma, kosongkan jika belum): ")
    selesai = set()
    for bagian in teks.replace(" ", "").split(","):
        if bagian.isdigit() and 1 <= int(bagian) <= len(tugas):
            selesai.add(id(tugas[int(bagian) - 1]))

    while True:
        rek, darurat = rekomendasi_berikutnya(tugas, selesai, t, H, c)
        if rek is None:
            print(f"\nJam ke-{t}: tidak ada tugas yang masih bisa selesai tepat waktu.")
            return
        sisa = slack(rek, t, H, c)
        print(f"\nJam ke-{t}: kerjakan {rek['nama']}{'  [DARURAT]' if darurat else ''}")
        print(f"  Durasi {rek['p']} jam, prioritas {rek['w']}, batas jam ke-{tenggat_jam(rek, H, c)}, "
              f"sisa waktu (slack) {sisa} jam")
        jawab = input("Tandai selesai dan lanjut ke rekomendasi berikutnya? (y/n): ").strip().lower()
        if jawab != "y":
            return
        selesai.add(id(rek))
        t += rek["p"]


def main() -> None:
    tugas, H, c = input_tugas()
    tampil_data(tugas, H, c)

    jadwal = {
        "Greedy referensi (skor urgensi)": greedy_referensi(tugas, H),
        "Greedy EDF": greedy_edf(tugas, H, c),
        "Greedy rasio (w/p + cek tenggat)": greedy_rasio(tugas, H, c),
    }
    judul = {
        "Greedy referensi (skor urgensi)": "JADWAL GREEDY REFERENSI (SKOR URGENSI)",
        "Greedy EDF": "JADWAL GREEDY EDF (TENGGAT TERDEKAT)",
        "Greedy rasio (w/p + cek tenggat)": "JADWAL GREEDY RASIO (PRIORITAS/DURASI)",
    }
    hasil = {nama: tampil_jadwal(judul[nama], j, tugas, H, c) for nama, j in jadwal.items()}

    print("\n" + "=" * 60)
    print("  PERBANDINGAN")
    print("=" * 60)
    terbaik = max(hasil.values())
    for nama, nilai in hasil.items():
        print(f"{nama:<35}: {nilai:>3} poin{'  <- terbaik' if nilai == terbaik else ''}")

    nama_metode = list(jadwal)
    while True:
        print("\n" + "=" * 60)
        print("  MENU")
        print("=" * 60)
        print("1. Ringkasan jadwal per minggu")
        print("2. Rekomendasi tugas berikutnya (mode darurat)")
        print("0. Selesai")
        pilih = input_int("Pilihan: ", 0, 2)
        if pilih == 0:
            return
        if pilih == 1:
            for i, nama in enumerate(nama_metode, 1):
                print(f"  {i}. {nama}")
            k = input_int("Ringkas jadwal metode nomor: ", 1, len(nama_metode))
            nama = nama_metode[k - 1]
            tampil_ringkasan(nama, jadwal[nama], H, c)
        else:
            menu_rekomendasi(tugas, H, c)


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nDibatalkan.")