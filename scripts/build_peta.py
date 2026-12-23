"""Bangun src/lib/data/peta.json dari shapefile batas kecamatan (BIG via Alf-Anas/batas-administrasi-indonesia).
Pakai: python3 -I scripts/build_peta.py <path/Kecamatan> <output.json>
"""
import sys, json, math
import shapefile
import shapely
from shapely.geometry import shape, mapping

src, out = sys.argv[1], sys.argv[2]
r = shapefile.Reader(src, encoding='utf-8')
fields = [f[0] for f in r.fields[1:]]
items = []
for sr in r.iterShapeRecords():
    rec = dict(zip(fields, sr.record))
    if rec['KODE_KK'] == '33.03':
        items.append((rec['KODE_KEC'], rec['KECAMATAN'], shape(sr.shape.__geo_interface__)))
assert len(items) == 18, len(items)
items.sort(key=lambda x: x[0])

geoms = [g for _, _, g in items]
# luas dari geometri asli (proyeksi lokal; akurat ~0.1% di lintang ini)
lat0 = sum(g.centroid.y for g in geoms) / len(geoms)
kx, ky = 111.320 * math.cos(math.radians(lat0)), 110.574
def area_km2(g):
    from shapely.ops import transform
    return transform(lambda x, y, z=None: (x * kx, y * ky), g).area

areas = [area_km2(g) for g in geoms]

# sederhanakan sebagai coverage supaya batas bersama tetap menyatu
simple = shapely.coverage_simplify(geoms, tolerance=0.0004)  # ~45 m

minx = min(g.bounds[0] for g in simple); miny = min(g.bounds[1] for g in simple)
maxx = max(g.bounds[2] for g in simple); maxy = max(g.bounds[3] for g in simple)
S = 1000 / ((maxx - minx) * kx)  # skala: lebar 1000 unit
W = round((maxx - minx) * kx * S); H = round((maxy - miny) * ky * S)
def px(x, y): return ((x - minx) * kx * S, (maxy - y) * ky * S)

def ring_to_d(coords):
    pts = [px(x, y) for x, y in coords[:-1]]
    return 'M' + 'L'.join(f'{a:.1f},{b:.1f}' for a, b in pts) + 'Z'

def poly_to_d(p):
    return ''.join(ring_to_d(list(rg.coords)) for rg in [p.exterior, *p.interiors])

res = []
for (kode, nama, _), g, a in zip(items, simple, areas):
    polys = list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]
    d = ''.join(poly_to_d(p) for p in polys)
    c = g.representative_point()
    cx, cy = px(c.x, c.y)
    res.append({'kode': kode, 'nama': nama, 'd': d, 'cx': round(cx, 1), 'cy': round(cy, 1),
                'luas_km2_geom': round(a, 2)})

total = sum(areas)
json.dump({'viewBox': [0, 0, W, H], 'sumber': 'BIG via github.com/Alf-Anas/batas-administrasi-indonesia (batas kecamatan)',
           'total_km2_geom': round(total, 2), 'kecamatan': res}, open(out, 'w'), separators=(',', ':'))
print('viewBox', W, H, 'total km2', round(total, 3), 'bytes', len(json.dumps(res)))
for x in res: print(x['kode'], x['nama'], x['luas_km2_geom'], len(x['d']))
