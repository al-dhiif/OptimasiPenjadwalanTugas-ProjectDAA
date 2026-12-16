"""
Server kecil untuk tampilan web (folder web/).

- Menyajikan web/index.html, style.css, app.js
- POST /api/jadwal : menghitung semuanya dengan fungsi dari perhitungan_algoritma.py
  (greedy_referensi, greedy_edf, greedy_rasio, skor_urgensi, tenggat_jam,
  slack, daftar_darurat, urutan_rekomendasi, ringkas_per_minggu). Server ini tidak menghitung
  algoritma sendiri; ia hanya memanggil fungsi tersebut dan mengubah hasilnya ke JSON.

Jalankan:  python server_gui.py            (browser terbuka otomatis)
           python server_gui.py --no-browser --port 8765
"""

from __future__ import annotations

import json
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from perhitungan_algoritma import (
    daftar_darurat,
    greedy_edf,
    greedy_rasio,
    greedy_referensi,
    ringkas_per_minggu,
    skor_urgensi,
    slack,
    tenggat_jam,
    urutan_rekomendasi,
)

FOLDER_WEB = Path(__file__).resolve().parent / "web"


def hitung(data: dict) -> dict:
    """Ubah input JSON menjadi tugas, jalankan ketiga metode, kembalikan hasilnya."""
    H = int(data["H"])
    c = int(data["c"])
    jam_t = int(data.get("t", 0))      # jam yang sudah terpakai (Fitur 2)
    if H < 1 or not 1 <= c <= 24 or jam_t < 0:
        raise ValueError("H minimal 1, c harus 1-24, dan t tidak boleh negatif")

    tugas = []
    for t in data["tugas"]:
        item = {"id": str(t["id"]), "nama": str(t["nama"]),
                "p": int(t["p"]), "w": int(t["w"]), "D": int(t["D"])}
        if item["p"] < 1 or not 1 <= item["w"] <= 10 or item["D"] < 0:
            raise ValueError(f"data tugas tidak valid: {item['nama']}")
        tugas.append(item)

    metode = {
        "referensi": greedy_referensi(tugas, H),
        "edf": greedy_edf(tugas, H, c),
        "rasio": greedy_rasio(tugas, H, c),
    }

    hasil = {}
    for nama, jadwal in metode.items():
        waktu, poin, urutan = 0, 0, []
        for t in jadwal:
            mulai, waktu = waktu, waktu + t["p"]
            batas = tenggat_jam(t, H, c)
            tepat = waktu <= batas
            poin += t["w"] if tepat else 0
            urutan.append({"id": t["id"], "mulai": mulai, "selesai": waktu,
                           "batas": batas, "tepat": tepat})
        mingguan = [{"minggu": m, "jumlah": n, "jam": jam, "prioritas": w}
                    for m, n, jam, w in ringkas_per_minggu(jadwal, H, c)]
        hasil[nama] = {"urutan": urutan, "poin": poin, "terpakai": waktu, "mingguan": mingguan}

    rekomendasi = [{"id": x["id"], "darurat": darurat, "mulai": mulai, "slack": sisa}
                   for x, darurat, mulai, sisa in urutan_rekomendasi(tugas, set(), jam_t, H, c)]

    return {
        "t": jam_t,
        "slack": {x["id"]: slack(x, jam_t, H, c) for x in tugas},
        "darurat": [x["id"] for x in daftar_darurat(tugas, set(), jam_t, H, c)],
        "rekomendasi": rekomendasi,
        "skor": {t["id"]: round(skor_urgensi(t), 2) for t in tugas},
        "tenggat": {t["id"]: tenggat_jam(t, H, c) for t in tugas},
        "total_w": sum(t["w"] for t in tugas),
        "metode": hasil,
    }


class Handler(SimpleHTTPRequestHandler):
    def do_POST(self) -> None:
        if self.path != "/api/jadwal":
            self.send_error(404)
            return
        try:
            panjang = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(panjang) or b"{}")
            body, status = json.dumps(hitung(data)).encode(), 200
        except (KeyError, ValueError, TypeError) as e:
            body, status = json.dumps({"error": str(e)}).encode(), 400
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args) -> None:  # tidak mencetak log tiap request
        pass


def main() -> None:
    port = 8765
    if "--port" in sys.argv:
        port = int(sys.argv[sys.argv.index("--port") + 1])
    handler = partial(Handler, directory=str(FOLDER_WEB))

    for p in range(port, port + 20):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", p), handler)
            break
        except OSError:
            continue
    else:
        sys.exit("Tidak ada port kosong.")

    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Penjadwal Tugas berjalan di {url}  (Ctrl+C untuk berhenti)")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")


if __name__ == "__main__":
    main()