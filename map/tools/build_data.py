"""Turn the downloaded open data into public/data/world.json (local metres, x east, z south).

Usage: python build_data.py <folder with *.geojson and t_<x>_<y>.png tiles> <output json>

The folder holds Overture Maps extracts (building, segment, land_use, water),
zoom-15 terrain tiles covering the town, and the buildings and roads of OS OpenMap
Local (os_building, os_road), all in longitude and latitude.
"""
import base64, glob, json, math, sys, os, re
import numpy as np
from PIL import Image
from shapely.geometry import shape, box, Polygon, Point, LineString, MultiPolygon
from shapely.affinity import affine_transform, rotate
from shapely.ops import unary_union
from shapely import contains_xy, distance, points, prepare
from shapely.strtree import STRtree

SRC, OUT = sys.argv[1:3]
LAT, LON = 51.9303, -2.4049          # Market House
KX, KY = 111320 * math.cos(math.radians(LAT)), 111250
SIZE, STEP = 2000, 4                 # metres covered, grid spacing
CX, CZ = -20, 150                    # middle of the covered square
local = lambda g: affine_transform(shape(g), [KX, 0, 0, -KY, -LON * KX, LAT * KY])
load = lambda n: json.load(open(os.path.join(SRC, n + '.geojson')))['features']
name = lambda p: (p.get('names') or {}).get('primary')
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
xy = lambda cs: [[round(p[0], 1), round(p[1], 1)] for p in cs]

# The built-up town: roads inside this outline can be walked, those outside fade into the mist.
TOWN = Polygon([(-960, 90), (-915, -180), (-850, -330), (-800, -420), (-790, -590), (-560, -570), (-430, -660), (-380, -700), (-150, -690), (10, -640), (60, -530), (420, -430), (650, -410),
    (870, -330), (900, -270), (650, -210), (625, -110), (905, -125), (900, 120), (760, 245), (640, 240), (430, 480), (270, 650), (215, 770), (250, 1010), (60, 1040), (-150, 880), (-370, 1040), (-430, 960),
    (-250, 640), (-300, 560), (-350, 640), (-620, 640), (-720, 490), (-860, 560), (-1000, 250)]).intersection(box(CX - SIZE/2 + 70, CZ - SIZE/2 + 70, CX + SIZE/2 - 70, CZ + SIZE/2 - 70))
win = box(CX-SIZE/2, CZ-SIZE/2, CX+SIZE/2, CZ+SIZE/2)

# --- ground heights: Environment Agency lidar via the public terrain tiles
tiles = {tuple(map(int, re.findall(r't_(\d+)_(\d+)', f)[0])): f for f in glob.glob(f'{SRC}/t_*.png')}
X0, Y0 = min(t[0] for t in tiles), min(t[1] for t in tiles)
mosaic = np.zeros((256 * (max(t[1] for t in tiles) - Y0 + 1), 256 * (max(t[0] for t in tiles) - X0 + 1)))
for (i, j), f in tiles.items():
    a = np.asarray(Image.open(f).convert('RGB')).astype(float)
    mosaic[(j-Y0)*256:(j-Y0)*256+256, (i-X0)*256:(i-X0)*256+256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
# light blur removes 2 m lidar speckle
k = np.array([1, 4, 6, 4, 1]) / 16
for ax in (0, 1):
    mosaic = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 2, 'edge'), k, 'valid'), ax, mosaic)
def height(x, z):
    lon, lat = LON + x / KX, LAT - z / KY
    n = 2 ** 15 * 256
    px = (lon + 180) / 360 * n - X0 * 256 - .5
    py = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - Y0 * 256 - .5
    i, j = np.floor(px).astype(int), np.floor(py).astype(int); u, v = px - i, py - j
    m = mosaic
    return (m[j, i]*(1-u) + m[j, i+1]*u)*(1-v) + (m[j+1, i]*(1-u) + m[j+1, i+1]*u)*v
n = int(SIZE / STEP) + 1
base = float(height(np.array(0.), np.array(0.)))
gx, gz = np.meshgrid(CX - SIZE/2 + np.arange(n) * STEP, CZ - SIZE/2 + np.arange(n) * STEP)
grid = height(gx, gz) - base

# --- roads and footpaths
ROADS = {'secondary', 'tertiary', 'residential', 'unclassified', 'service'}
roads, paths, rail, walkable = [], [], [], []
for f in load('segment'):
    g = local(f['geometry']); p = f['properties']
    if not g.intersects(win): continue
    g = g.intersection(win); cls = p.get('class')
    for l in getattr(g, 'geoms', [g]):
        if l.geom_type != 'LineString': continue
        if p.get('subtype') == 'rail': rail.append(xy(l.coords)); continue
        if p.get('subtype') != 'road': continue
        if cls in ROADS:
            roads.append(dict(name=name(p), cls=cls, pts=xy(l.coords)))
            if cls != 'service' or name(p) or l.length < 90: walkable.append(l.intersection(TOWN).buffer(30))
            else: walkable.append(l.intersection(TOWN).buffer(14))
        elif cls in ('footway', 'path', 'track', 'pedestrian', 'cycleway'):
            paths.append(xy(l.coords)); walkable.append(l.intersection(TOWN).buffer(9))

# streets that only Ordnance Survey has so far
have = unary_union([LineString(r['pts']) for r in roads] + [LineString(q) for q in paths]); have9, have1 = have.buffer(9), have.buffer(1.5); prepare(TOWN)
for f in load('os_road'):
    l = local(f['geometry']); p = f['properties']
    if not l.intersects(TOWN) or l.difference(have9).intersection(TOWN).length < 14: continue
    rest = l.difference(have1).intersection(TOWN)
    for q in getattr(rest, 'geoms', [rest]):
        if q.geom_type != 'LineString' or q.length < 14: continue
        street = p['CLASSIFICA'] == 'Local Road'
        roads.append(dict(name=p['DISTNAME'] or None, cls='residential' if street else 'service', pts=xy(q.coords))); walkable.append(q.buffer(30 if street else 14)); print('road added:', p['DISTNAME'] or p['CLASSIFICA'], round(q.length), 'm')

# --- water
lakes, streams = [], []
for f in load('water'):
    g = local(f['geometry'])
    if g.area > 1e8 or not g.intersects(win): continue
    g = g.intersection(win)
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'Polygon' and q.area > 60: lakes.append(q.simplify(0.6))
        if q.geom_type == 'LineString' and q.length > 3: streams.append(q.simplify(0.4))
wet = unary_union(lakes)
lake_out = []
for q in lakes: # level: just under the lowest bank; the bed is cut below it
    inside = contains_xy(q, gx, gz); rim = np.array([height(np.array(a), np.array(b)) - base for a, b in q.exterior.coords])
    level = float(np.percentile(rim, 20)) - .12
    d = distance(q.exterior, points(gx, gz)); grid = np.where(inside, np.minimum(grid, level - .25 - np.minimum(d, 8) * .16), grid)
    lake_out.append(dict(y=round(level, 2), pts=xy(q.exterior.coords[:-1])))

# --- open land
GREEN = {'grass', 'park', 'recreation_ground', 'playground', 'pitch', 'cemetery', 'grave_yard', 'school', 'industrial', 'farmland'}
areas = []
for f in load('land_use'):
    g = local(f['geometry']); c = f['properties'].get('class')
    if c not in GREEN or not g.intersects(win) or g.area > 1e7: continue
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'Polygon' and q.area > 40:
            areas.append(dict(cls=c, name=name(f['properties']), pts=xy(q.simplify(1).exterior.coords[:-1])))
            if c not in ('farmland', 'industrial'): walkable.append(q.intersection(TOWN).buffer(3))

# --- how far each spot is from the edge of the walkable town (negative inside)
town = unary_union(walkable).buffer(22).buffer(-22).simplify(1.5).intersection(TOWN)
town = max(getattr(town, 'geoms', [town]), key=lambda q: q.area)
town = Polygon(town.exterior, [h for h in town.interiors if Polygon(h).area > 6000])
prepare(town); d = distance(town.boundary, points(gx, gz))
edge = np.clip(np.where(contains_xy(town, gx, gz), -d, d), -60, 60)

# --- buildings: outlines become one or more rectangles
road_lines = [(LineString(r['pts']), r) for r in roads if r['cls'] != 'service' or r['name']]
tree = STRtree([l for l, _ in road_lines])
every = STRtree([LineString(r['pts']) for r in roads]); half = {'secondary': 3.1, 'tertiary': 3, 'residential': 2.6, 'unclassified': 2.3, 'service': 1.8}
def rects(g):
    """Cover an outline with rectangles, all square to its longest side: more of them for big outlines."""
    r = list(g.minimum_rotated_rectangle.exterior.coords); e = [(r[1][0]-r[0][0], r[1][1]-r[0][1]), (r[2][0]-r[1][0], r[2][1]-r[1][1])]
    a = max(e, key=lambda q: math.hypot(*q)); a = math.atan2(a[1], a[0]); c, s = math.cos(a), math.sin(a)
    h = affine_transform(g, [c, s, -s, c, 0, 0]); x0, y0, x1, y1 = h.bounds; out = []
    if g.area / g.minimum_rotated_rectangle.area > .8 or g.area < 45: out = [(x0, y0, x1, y1)]
    else:
        st = max(.8, math.sqrt(g.area) / 30); nx, ny = max(1, round((x1-x0)/st)), max(1, round((y1-y0)/st)); sx, sy = (x1-x0)/nx, (y1-y0)/ny
        px, py = np.meshgrid(x0 + (np.arange(nx)+.5)*sx, y0 + (np.arange(ny)+.5)*sy); m = contains_xy(h, px, py)
        for _ in range(6 if g.area < 500 else 16): # biggest rectangle left, each time
            best = (0,); H = np.zeros(nx, int)
            for j in range(ny):
                H = np.where(m[j], H + 1, 0); st_ = []
                for i in range(nx + 1):
                    cur = H[i] if i < nx else 0; s0 = i
                    while st_ and st_[-1][1] >= cur:
                        s0, q = st_.pop(); A = q * (i - s0)
                        if A > best[0]: best = (A, s0, j - q + 1, i, j + 1)
                    st_.append((s0, cur))
            if best[0] * sx * sy < max(14, min(g.area * .06, 40)): break
            A, i0, j0, i1, j1 = best; m[j0:j1, i0:i1] = False
            if (i1-i0)*sx > 2.4 and (j1-j0)*sy > 2.4: out.append((x0+i0*sx, y0+j0*sy, x0+i1*sx, y0+j1*sy))
    return [(((p+r_)/2)*c - ((q+t)/2)*s, ((p+r_)/2)*s + ((q+t)/2)*c, a, r_-p, t-q) for p, q, r_, t in out]
buildings, seen = [], []
near_town = town.buffer(60)
tarmac = unary_union([LineString(r['pts']).buffer(half[r['cls']] + .6) for r in roads]) # outlines traced from above can lie over the road
outlines = load('building'); mapped = unary_union([local(f['geometry']).buffer(0) for f in outlines]).buffer(1)
for f in load('os_building'): # whatever Ordnance Survey shows that the other outlines lack
    g = local(f['geometry']).buffer(0).difference(mapped).buffer(-1.3).buffer(1.3)
    outlines += [dict(geometry=q, properties={}) for q in getattr(g, 'geoms', [g]) if q.area > 15]
for f in outlines:
    g = f['geometry'] if hasattr(f['geometry'], 'area') else local(f['geometry']); p = f['properties']
    if not g.centroid.within(near_town) or g.area < 7 or g.area > 60000: continue
    g = g.buffer(0).difference(tarmac).difference(wet).buffer(-.6).buffer(.6)
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < 7: continue
        parts = rects(q)
        for i, (x, z, a, w, dep) in enumerate(parts):
            c = Point(x, z); j = tree.nearest(c); l, r = road_lines[j]; t = l.interpolate(l.project(c))
            # the front is the long side towards the road; for squarish houses, whichever side faces it best
            ux, uz = math.cos(a), math.sin(a); sides = [(-uz, ux, w, dep), (uz, -ux, w, dep)] + ([(ux, uz, dep, w), (-ux, -uz, dep, w)] if w < dep * 1.3 else [])
            nx_, nz_, fw, fd = max(sides, key=lambda s_: s_[0]*(t.x-x) + s_[1]*(t.y-z))
            # stop short of the tarmac
            body = lambda e: Polygon([(x + sx*nz_*(fw/2-e) + sy*nx_*(fd/2-e), z - sx*nx_*(fw/2-e) + sy*nz_*(fd/2-e)) for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))])
            clash = lambda b: any(every.geometries[k_].distance(b) < half[roads[k_]['cls']] + .5 for k_ in every.query(b.buffer(4)))
            shrink = next((e for e in (0, .4, .8, 1.2, 1.7) if not clash(body(e))), None)
            if shrink is None or (wet.intersects(body(shrink))): continue
            fw -= shrink * 2; fd -= shrink * 2
            if min(fw, fd) < 1.9: continue
            seen.append((x, z))
            buildings.append([round(x, 1), round(z, 1), round(nx_, 3), round(nz_, 3), round(fw, 1), round(fd, 1), round(p.get('height') or 0, 1), p.get('class') or '', r['name'] or '', round(t.distance(c), 1), 0 if i == 0 else 1])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
streets = sorted({b[8] for b in buildings}); classes = sorted({b[7] for b in buildings})
for b in buildings: b[7], b[8] = classes.index(b[7]), streets.index(b[8])
json.dump(dict(origin=[LAT, LON], baseHeight=round(base, 2), size=SIZE, center=[CX, CZ], step=STEP, n=n, heights=b64(np.round(grid * 100).astype('<i2')), edge=b64(np.round(edge * 2).astype('i1')),
    roads=roads, paths=paths, rail=rail, streams=[xy(s.coords) for s in streams], lakes=lake_out, areas=areas, streets=streets, classes=classes, buildings=buildings), open(OUT, 'w'), separators=(',', ':'))
print(len(roads), 'roads', len(paths), 'paths', len(buildings), 'buildings', len(lake_out), 'lakes', len(streams), 'streams', os.path.getsize(OUT), 'bytes; base', round(base, 1), 'range', grid.min().round(1), grid.max().round(1), 'town', round(town.area / 1e4), 'ha')
h = np.array([b[6] for b in buildings]); print('heights', np.percentile(h[h > 0], [5, 25, 50, 75, 95]))
