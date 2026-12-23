#!/usr/bin/env python3
"""Cek kontras WCAG semua tema di src/app.css. Keluar dengan kode 1 bila ada yang gagal.

    python3 scripts/cek_kontras.py

Aturan yang dicek (pasangan yang benar-benar dipakai komponen):
  teks   >= 4.5 : ink/paper, muted/paper, muted/surface, on-signal/signal, on-cobalt/cobalt,
                  on-iris/iris, on-sun/sun
  grafis >= 3.0 : signal/paper (angka besar, sisi bar), cobalt/paper (badan bar, keping peta)
"""
import re
import sys
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "src/app.css"


def lum(h: str) -> float:
    h = h.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def cr(a: str, b: str) -> float:
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


TEKS = [("ink", "paper"), ("muted", "paper"), ("muted", "surface"), ("on-signal", "signal"),
        ("on-cobalt", "cobalt"), ("on-iris", "iris"), ("on-sun", "sun")]
GRAFIS = [("signal", "paper"), ("cobalt", "paper")]


def main() -> None:
    css = CSS.read_text()
    gagal = 0
    n = 0
    for m in re.finditer(r"\[data-theme='([a-z0-9-]+)'\]\s*\{(.*?)\}", css, re.S):
        tema, isi = m.group(1), m.group(2)
        tok = dict(re.findall(r"--t-([a-z-]+):\s*(#[0-9a-fA-F]{6});", isi))
        if not tok:
            continue
        n += 1
        for pasangan, minimal in ((TEKS, 4.5), (GRAFIS, 3.0)):
            for a, b in pasangan:
                r = cr(tok[a], tok[b])
                if r < minimal:
                    gagal += 1
                    print(f"GAGAL {tema}: {a} ({tok[a]}) di atas {b} ({tok[b]}) = {r:.2f} < {minimal}")
    print(f"{n} tema dicek, {gagal} pasangan gagal")
    sys.exit(1 if gagal else 0)


if __name__ == "__main__":
    main()
