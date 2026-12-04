# Opcional: rehace el polígono de la zona mita (geo.json, clave mitaPoly) desde los archivos SIG de la réplica de Dell.
# Necesita geopandas y la carpeta de réplica. Uso: python3 herramientas/mita_poly.py <carpeta_final_de_la_replica> data
import sys, json, geopandas as gpd
from shapely.ops import unary_union
from shapely.geometry import box
RAW, OUT = sys.argv[1], sys.argv[2]
d = gpd.read_file(RAW + '/RDfigs/datafiles/gis/district_wgs.shp')
d = d[d.ubigeo > 0]
m = unary_union(d[d.PH_MITA == 1].geometry.buffer(0.0004)).buffer(-0.0004)
m = m.intersection(box(-74.8, -16.6, -69.5, -12.7)).simplify(0.004)
rings = []
for g in getattr(m, 'geoms', [m]):
    if g.geom_type != 'Polygon' or g.area < 0.0005: continue
    for r in [g.exterior] + [i for i in g.interiors if i.area if False] + list(g.interiors):
        rings.append([[round(x, 4), round(y, 4)] for x, y in r.coords])
geo = json.load(open(OUT + '/geo.json'))
geo['mitaPoly'] = rings
json.dump(geo, open(OUT + '/geo.json', 'w'), separators=(',', ':'))
print('rings', len(rings), [len(r) for r in rings][:12])
