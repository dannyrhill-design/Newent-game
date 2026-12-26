"""Puts the fayre, the halt, the birds of prey centre, the statues, the lamps and the talking trees into the town."""
from cast import *
DATA = json.load(open(where.PLACES))
FILE = dict(fayre='fayre.glb', mews='mews.glb', halt='halt.glb', butts='scarecrows.glb', crofts='scarecrows.glb')
def lights(top):
    c = coll('Town lights', top)
    for x, y, z, tp, px, pz, glow, iron in DATA['lamps']:
        if glow != 'dead' and tp: lamp(c, V(px, tp - .25, pz), (1, .48, .19), (26 if iron else 42), .09, 'Street lamp', 30)
    for f in DATA['fires']:
        col = f.get('tint')
        if not col: h = f.get('colour') if isinstance(f.get('colour'), int) else 0xffb060; col = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
        lamp(c, V(f['x'], f['y'], f['z']), col, f['base'] * .55 * max(col), .08, 'Window light', 14)
def fill(top):
    c = coll('Town places', top); n = 0
    for i in DATA['items']:
        if i.get('stray'): continue
        m = model(FILE[i['ground']]); p = m.parts.get(i['name'])
        if p is None: print('no model', i['name']); continue
        got = put(c, p, (i['x'], i['y'], i['z']), yaw_of(i['fx'], i['fz']), name=f"{i['ground']} {i['name']}"); n += 1
        if i['name'] == 'carousel': keep_going(got['turn'], 'rotation_euler', .42, 4000)
        if i['name'] == 'carousel': got['turn'].rotation_mode = 'XYZ'; lamp(c, V(i['x'], i['y'] + 3.1, i['z']), (1, .55, .22), 60, .5, 'Carousel light', 25)
        if i['name'] in ('fayre-lamp', 'halt-lamp'): lamp(c, V(i['x'] + i['fx'] * .4, i['y'] + 3.3, i['z'] + i['fz'] * .4), (1, .62, .25) if i['ground'] == 'fayre' else (.65, .95, .8), 22, .1, f"{i['name']}", 25)
    for f in DATA['finds']:
        if os.path.exists(f'{GLB}/{f["model"]}.glb'): m = model(f'{f["model"]}.glb'); put(c, m.roots[0], (f['x'], f['y'], f['z']), yaw_of(f['dx'], f['dz']), name=f['id'])
    print('things placed', n)
