#!/usr/bin/env python3
"""ETL BPS WebAPI -> src/lib/data/penduduk.json (domain 3303 = Kab. Purbalingga).

Kunci API dibaca dari environment variable BPS_KEY:

    export BPS_KEY=xxxxxxxx

Langkah 1 - cari ID variabel (tabel dinamis) yang relevan:

    python3 scripts/bps_etl.py cari penduduk kecamatan
    python3 scripts/bps_etl.py cari desa

Langkah 2 - lihat struktur variabel itu (daftar tahun, kategori turunan):

    python3 scripts/bps_etl.py ambil --var 123 --lihat

Langkah 3 - tarik dan gabungkan ke penduduk.json (hanya bila 18 kecamatan cocok semua):

    python3 scripts/bps_etl.py ambil --var 123 --tahun 2024 \
        --turvar 0 --sumber "BPS, Proyeksi Penduduk 2024" --gabung

Indikator lain (mis. pendidikan) ditulis ke src/lib/data/indikator/<kode>.json:

    python3 scripts/bps_etl.py ambil --var 169 --tahun 2024 --indikator sd_siswa \\
        --nama "Jumlah siswa SD" --satuan siswa --topik pendidikan \\
        --sumber "BPS, Statistik Pendidikan 2024" --gabung

Lalu: bun run db:impor && bun run db:ekspor --cek.

Tanpa --gabung hanya menampilkan hasil (dry run). Hanya pustaka standar Python.

CATATAN: format respons ditulis berdasarkan dokumentasi publik BPS WebAPI (model "data":
datacontent dengan kunci = vervar + var + turvar + tahun + turtahun). Jika respons asli
berbeda, skrip berhenti dengan pesan yang menampilkan struktur aslinya; jangan menebak.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from itertools import product
from pathlib import Path

DOMAIN = "3303"
BASE = "https://webapi.bps.go.id/v1/api"
ROOT = Path(__file__).resolve().parent.parent
PETA = ROOT / "src/lib/data/peta.json"
FOLDER_INDIKATOR = ROOT / "src/lib/data/indikator"
PENDUDUK = ROOT / "src/lib/data/penduduk.json"


def _baca_env() -> None:
    """Muat BPS_KEY dari file .env di root proyek (git-ignored) bila belum ada di environment."""
    f = ROOT / ".env"
    if not f.exists() or os.environ.get("BPS_KEY"):
        return
    for baris in f.read_text(encoding="utf-8").splitlines():
        baris = baris.strip()
        if baris.startswith("BPS_KEY="):
            os.environ["BPS_KEY"] = baris.split("=", 1)[1].strip().strip("\"'")


def kunci() -> str:
    _baca_env()
    k = os.environ.get("BPS_KEY", "").strip()
    if not k:
        sys.exit("BPS_KEY belum di-set. Isi .env (BPS_KEY=...) atau: export BPS_KEY=...  (jangan tempel kunci di chat/commit)")
    return k


def panggil(path: str, *, keras: bool = True) -> dict | None:
    """GET ke BPS WebAPI. Bila gagal: keras=True -> keluar dengan pesan (isi respons ditampilkan, kunci disensor)."""
    k = kunci()
    url = f"{BASE}/{path}/key/{k}/"
    req = urllib.request.Request(url, headers={"User-Agent": "data-purbalingga-etl/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        isi = e.read().decode("utf-8", "replace").replace(k, "***")[:500]
        pesan = f"HTTP {e.code} untuk path '{path}'. Respons BPS: {isi or '(kosong)'}"
        if keras:
            sys.exit(pesan)
        print("  gagal:", pesan, file=sys.stderr)
        return None
    except urllib.error.URLError as e:
        sys.exit(f"Gagal terhubung ke BPS WebAPI: {e.reason}")


def _daftar_dict(x) -> list[dict]:
    """Ambil list of dict dari respons yang bentuknya bisa [meta, [..]] atau [..]."""
    if isinstance(x, list):
        if x and all(isinstance(i, dict) for i in x):
            return x
        for i in x:
            r = _daftar_dict(i)
            if r:
                return r
    return []


def daftar_periode(var: str) -> dict[str, int]:
    """Label tahun -> id periode (parameter 'th'). Endpoint: list/model/th (format belum terverifikasi)."""
    r = panggil(f"list/model/th/lang/ind/domain/{DOMAIN}/var/{var}", keras=False)
    if not r:
        return {}
    hasil: dict[str, int] = {}
    for it in _daftar_dict(r.get("data")):
        idv = it.get("th_id", it.get("id"))
        lab = it.get("th", it.get("label", it.get("name")))
        if idv is not None and lab is not None:
            hasil[str(lab).strip()] = int(idv)
    if not hasil:
        print("Daftar periode tidak terbaca. Respons mentah:", json.dumps(r, ensure_ascii=False)[:500], file=sys.stderr)
    return hasil


def ambil_data(var: str, th: int) -> dict:
    return panggil(f"list/model/data/lang/ind/domain/{DOMAIN}/var/{var}/th/{th}")  # type: ignore[return-value]


def cmd_tahun(a) -> None:
    per = daftar_periode(str(a.var))
    if not per:
        sys.exit("Tidak ada periode terbaca (lihat pesan di atas).")
    for lab, idv in per.items():
        print(f"  tahun {lab:<8} th={idv}")


def norm(nama: str) -> str:
    """'Kec. Kemangkon', 'KEMANGKON', 'Kemangkon ' -> 'kemangkon'."""
    n = re.sub(r"\b(kecamatan|kec)\b\.?", " ", nama.lower())
    return re.sub(r"[^a-z]", "", n)


def peta_kecamatan() -> dict[str, str]:
    """norm(nama) -> kode (mis. 'purbalingga' -> '33.03.05')."""
    d = json.loads(PETA.read_text())
    return {norm(k["nama"]): k["kode"] for k in d["kecamatan"]}


# ---------- cari ----------
def cmd_cari(a) -> None:
    kw = urllib.parse.quote(" ".join(a.kata))
    hal = 1
    ketemu = 0
    while True:
        r = panggil(f"list/model/var/domain/{DOMAIN}/keyword/{kw}/page/{hal}")
        data = r.get("data")
        if not (isinstance(data, list) and len(data) == 2 and isinstance(data[1], list)):
            if hal == 1:
                print("Tidak ada hasil, atau bentuk respons tidak dikenal:")
                print(json.dumps(r, ensure_ascii=False)[:600])
            break
        meta, items = data
        for it in items:
            ketemu += 1
            print(f"{it.get('var_id'):>6}  {it.get('title')}  [{it.get('unit', '')}]")
        if hal >= int(meta.get("pages", 1)):
            break
        hal += 1
    print(f"-- {ketemu} variabel")


# ---------- ambil ----------
def label_map(lst) -> dict[str, str]:
    return {str(x["val"]): x["label"] for x in (lst or [])}


def ekstrak(resp: dict, var: str, tahun: str, turvar: str | None) -> dict[str, float]:
    """Kembalikan {label vervar: nilai} untuk satu tahun dan satu nilai turvar."""
    vervar = label_map(resp.get("vervar"))
    tahun_map = label_map(resp.get("tahun"))
    turvar_map = label_map(resp.get("turvar")) or {"0": ""}
    turtahun_map = label_map(resp.get("turtahun")) or {"0": ""}
    isi = resp.get("datacontent")
    if not isinstance(isi, dict) or not vervar:
        sys.exit("Respons tidak memuat datacontent/vervar. Struktur asli:\n" + json.dumps(resp, ensure_ascii=False)[:800])

    # Tahun: cocokkan label ('2024') atau kode internal BPS (mis. 124)
    kode_th = [v for v, lab in tahun_map.items() if lab == tahun or v == tahun]
    if not kode_th:
        sys.exit(f"Tahun '{tahun}' tidak ada. Tersedia: {sorted(tahun_map.values())}")
    th = kode_th[0]

    if turvar is None:
        if len(turvar_map) > 1:
            sys.exit(f"Variabel ini punya turunan; pilih --turvar. Pilihan: {turvar_map}")
        tv = next(iter(turvar_map))
    else:
        if turvar not in turvar_map:
            sys.exit(f"--turvar '{turvar}' tidak ada. Pilihan: {turvar_map}")
        tv = turvar

    hasil: dict[str, float] = {}
    for vv, tt in product(vervar, turtahun_map):
        key = f"{vv}{var}{tv}{th}{tt}"
        if key in isi and isi[key] not in (None, ""):
            lab = vervar[vv]
            if lab in hasil:
                sys.exit(
                    f"Label ganda '{lab}' di vervar (mungkin total kabupaten berlabel sama dengan kecamatan). "
                    "Tidak digabung; kirim struktur --lihat agar pencocokan bisa disesuaikan."
                )
            hasil[lab] = float(isi[key])
    if not hasil:
        contoh = list(isi.items())[:5]
        sys.exit(
            "Tidak ada sel yang cocok dengan pola kunci vervar+var+turvar+tahun+turtahun.\n"
            f"Contoh kunci asli: {contoh}\nvervar: {dict(list(vervar.items())[:3])} tahun: {tahun_map}"
        )
    return hasil


def cocokkan(per_label: dict[str, float], desimal: bool = False) -> tuple[dict[str, float], list[str]]:
    kode_by_nama = peta_kecamatan()
    out: dict[str, float] = {}
    tak_dikenal: list[str] = []
    for label, nilai in per_label.items():
        kode = kode_by_nama.get(norm(label))
        if kode is None:
            tak_dikenal.append(label)  # biasanya baris total kabupaten
        else:
            out[kode] = round(nilai, 4) if desimal else int(round(nilai))
    return out, tak_dikenal


def cmd_ambil(a) -> None:
    per = daftar_periode(str(a.var))
    if a.th is not None:
        th = a.th
    elif a.tahun:
        th = per.get(str(a.tahun))
        if th is None:
            if per:
                sys.exit(f"Tahun {a.tahun} tidak ada untuk variabel ini. Tersedia: {', '.join(per)}")
            th = int(a.tahun) - 1900  # konvensi BPS untuk data tahunan; hanya bila daftar periode gagal dibaca
            print(f"(daftar periode gagal; menebak th={th} = tahun-1900, periksa hasilnya)", file=sys.stderr)
    elif per:
        th = max(per.values())
        print(f"(tanpa --tahun: memakai periode terakhir th={th})", file=sys.stderr)
    else:
        sys.exit("Isi --tahun atau --th. Lihat periode: python3 scripts/bps_etl.py tahun --var N")
    resp = ambil_data(str(a.var), th)
    if a.lihat:
        print("var   :", json.dumps(resp.get("var"), ensure_ascii=False)[:400])
        print("tahun :", label_map(resp.get("tahun")))
        print("turvar:", label_map(resp.get("turvar")))
        print("vervar:", list(label_map(resp.get("vervar")).values())[:30])
        return
    if not a.tahun:
        sys.exit("Isi --tahun (atau pakai --lihat dulu).")

    if a.turvar and ("," in a.turvar or a.turvar == "semua"):
        # Jumlahkan beberapa turunan (mis. SD negeri + SD swasta + MI negeri + MI swasta).
        pilihan = list(label_map(resp.get("turvar"))) if a.turvar == "semua" else [t.strip() for t in a.turvar.split(",")]
        per_label = {}
        for tv in pilihan:
            sebagian = ekstrak(resp, str(a.var), str(a.tahun), tv)
            print(f"  turvar {tv}: {len(sebagian)} sel terisi, jumlah {sum(sebagian.values()):,.0f}".replace(",", "."))
            for lab, v in sebagian.items():
                per_label[lab] = per_label.get(lab, 0) + v
        print("  Sel kosong di salah satu turvar dihitung 0. Periksa jumlah sel per turvar di atas: yang kurang dari 18 berarti ada kecamatan tanpa data di turunan itu.")
    else:
        per_label = ekstrak(resp, str(a.var), str(a.tahun), a.turvar)
    nilai, tak_dikenal = cocokkan(per_label, a.desimal)
    kode_semua = set(peta_kecamatan().values())
    hilang = sorted(kode_semua - set(nilai))

    jumlah = f"{sum(nilai.values()):,.2f}" if a.desimal else f"{sum(nilai.values()):,}"
    print(f"Tahun {a.tahun}: {len(nilai)}/18 kecamatan cocok. Jumlah = {jumlah}".replace(",", "."))
    if tak_dikenal:
        print("Label tidak dikenal (diabaikan, mungkin total kabupaten):", tak_dikenal)
        total = [v for k, v in per_label.items() if k in tak_dikenal]
        if total:
            print("  nilai pada label tsb:", total, "(bandingkan dengan jumlah di atas)")
    if hilang and a.kosong_nol:
        total_kab = [v for k, v in per_label.items() if k in tak_dikenal]
        if len(total_kab) != 1:
            sys.exit("--kosong-nol butuh tepat satu baris total kabupaten sebagai pembanding; tidak ditemukan. Tidak digabung.")
        terisi = [v for k, v in per_label.items() if k not in tak_dikenal]
        ada = sum(terisi)
        selisih = total_kab[0] - ada
        toleransi = 0.5
        if all(float(v).is_integer() for v in terisi):
            # Sel sudah dibulatkan BPS ke bilangan bulat, total kabupaten dihitung dari nilai sebelum dibulatkan:
            # galat pembulatan n sel kira-kira 0,87*sqrt(n) (3 simpangan baku), dibatasi 1% dari total.
            toleransi = min(max(0.5, 0.87 * len(terisi) ** 0.5), max(0.5, 0.01 * abs(total_kab[0])))
        if abs(selisih) > toleransi:
            sys.exit(
                f"--kosong-nol ditolak: total kabupaten {total_kab[0]:g} berbeda {selisih:+g} dari jumlah kecamatan yang terisi {ada:g} "
                f"(toleransi {toleransi:.1f}). Kecamatan kosong {hilang} mungkin bukan nol. Tidak digabung."
            )
        for kode in hilang:
            nilai[kode] = 0.0 if a.desimal else 0
        print(f"  --kosong-nol: {len(hilang)} kecamatan tanpa sel diisi 0 (total kabupaten cocok, selisih {selisih:+.2f}, toleransi {toleransi:.1f}): {', '.join(hilang)}")
        hilang = []

    for kode, n in sorted(nilai.items()):
        print(f"  {kode}  {n:>9,}".replace(",", "."))
    if hilang:
        sys.exit(
            f"Kecamatan belum terisi: {hilang}. Tidak digabung. Periksa --var / --turvar, "
            "atau pakai --kosong-nol bila kosong memang berarti nol (diperiksa terhadap total kabupaten)."
        )

    if not a.gabung:
        print("Dry run. Tambah --gabung untuk menulis ke berkas data.")
        return
    if not a.sumber:
        sys.exit("Isi --sumber (mis. \"BPS, Proyeksi Penduduk 2024\") agar atribusi tampil di situs.")
    if a.indikator:
        if a.indikator == "penduduk":
            sys.exit("Kode 'penduduk' dipakai berkas utama; hilangkan --indikator untuk menulis ke penduduk.json.")
        if not re.fullmatch(r"[a-z0-9_]+", a.indikator):
            sys.exit("--indikator hanya boleh huruf kecil, angka, dan underscore (mis. sd_siswa).")
        tujuan = FOLDER_INDIKATOR / f"{a.indikator}.json"
        if tujuan.exists():
            d = json.loads(tujuan.read_text())
            for f in ("nama", "satuan", "topik"):
                nilai_baru = getattr(a, f)
                if nilai_baru and nilai_baru != d["meta"][f]:
                    sys.exit(f"--{f} '{nilai_baru}' berbeda dari berkas yang ada ('{d['meta'][f]}'). Ubah manual bila memang disengaja.")
        else:
            if not (a.nama and a.satuan and a.topik):
                sys.exit("Indikator baru: isi --nama, --satuan, dan --topik.")
            FOLDER_INDIKATOR.mkdir(parents=True, exist_ok=True)
            meta = {"kode": a.indikator, "nama": a.nama, "satuan": a.satuan, "topik": a.topik}
            if a.deskripsi:
                meta["deskripsi"] = a.deskripsi
            meta["bpsVar"] = a.var
            d = {"meta": meta, "sumber": {}, "data": {}}
    else:
        tujuan = PENDUDUK
        d = json.loads(PENDUDUK.read_text())
    d["data"][str(a.tahun)] = dict(sorted(nilai.items()))
    d["sumber"][str(a.tahun)] = a.sumber
    d["data"] = dict(sorted(d["data"].items()))
    d["sumber"] = dict(sorted(d["sumber"].items()))
    tujuan.write_text(json.dumps(d, indent="\t", ensure_ascii=False) + "\n")
    print(f"Ditulis: {tujuan} (tahun {a.tahun}).")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    c = sp.add_parser("cari", help="cari variabel dinamis berdasarkan kata kunci")
    c.add_argument("kata", nargs="+")
    c.set_defaults(fn=cmd_cari)
    t = sp.add_parser("tahun", help="daftar tahun/periode (id th) yang tersedia untuk satu variabel")
    t.add_argument("--var", required=True, type=int)
    t.set_defaults(fn=cmd_tahun)
    g = sp.add_parser("ambil", help="tarik satu variabel")
    g.add_argument("--var", required=True, type=int)
    g.add_argument("--tahun")
    g.add_argument("--th", type=int, help="id periode BPS (lihat perintah 'tahun'); biasanya cukup --tahun")
    g.add_argument("--turvar", help="kode variabel turunan (mis. 0 = total); beberapa kode dipisah koma atau 'semua' = dijumlahkan")
    g.add_argument("--lihat", action="store_true", help="tampilkan struktur saja")
    g.add_argument("--sumber")
    g.add_argument("--gabung", action="store_true", help="tulis ke berkas data (penduduk.json, atau indikator/<kode>.json)")
    g.add_argument("--indikator", help="kode indikator tambahan (huruf kecil/angka/_), mis. sd_siswa; tanpa ini menulis ke penduduk.json")
    g.add_argument("--nama", help="nama indikator (hanya untuk indikator baru)")
    g.add_argument("--satuan", help="satuan, mis. siswa (hanya untuk indikator baru)")
    g.add_argument("--topik", help="topik, mis. pendidikan (hanya untuk indikator baru)")
    g.add_argument("--deskripsi", help="keterangan singkat/catatan data, tampil di halaman topik (hanya untuk indikator baru)")
    g.add_argument("--kosong-nol", action="store_true", help="isi 0 untuk kecamatan tanpa sel, hanya bila total kabupaten sama dengan jumlah kecamatan yang terisi (dalam toleransi pembulatan)")
    g.add_argument("--desimal", action="store_true", help="simpan nilai berkoma (default dibulatkan ke bilangan bulat)")
    g.set_defaults(fn=cmd_ambil)
    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()