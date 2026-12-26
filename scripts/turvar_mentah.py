"""Hitung sel mentah per kode turunan (turvar) pada tabel BPS, termasuk kode yang tidak terdaftar.
Pakai dari akar proyek:  python3 scripts/turvar_mentah.py VAR:TAHUN [VAR:TAHUN ...]"""
import sys, time
from collections import defaultdict
sys.path.insert(0, "scripts")
import bps_etl as b

def periksa(var: str, tahun: int, resp: dict | None = None) -> None:
    th = str(tahun - 1900)
    r = resp if resp is not None else b.ambil_data(var, int(th))
    vervar = b.label_map(r.get("vervar"))
    turvar = b.label_map(r.get("turvar"))
    turtahun = list(b.label_map(r.get("turtahun")) or {"0": ""})
    isi = r.get("datacontent") or {}
    per = defaultdict(lambda: [0, 0.0])
    for key, val in isi.items():
        if val in (None, ""):
            continue
        for vv, tt in ((v, t) for v in vervar for t in turtahun):
            depan, belakang = vv + var, th + tt
            if key.startswith(depan) and key.endswith(belakang) and len(key) > len(depan) + len(belakang):
                tv = key[len(depan):len(key) - len(belakang)]
                per[tv][0] += 1
                per[tv][1] += float(val)
                break
    print(f"== var {var} tahun {tahun}: sel terisi {sum(v[0] for v in per.values())}")
    for tv in sorted(per, key=lambda x: (len(x), x)):
        ket = turvar.get(tv, "TIDAK TERDAFTAR")
        print(f"   turvar {tv:>4}  sel {per[tv][0]:>3}  jumlah {per[tv][1]:>10,.0f}  {ket}".replace(",", "."))

if __name__ == "__main__":
    b._baca_env()
    for arg in sys.argv[1:]:
        v, t = arg.split(":")
        periksa(v, int(t))
        time.sleep(2)