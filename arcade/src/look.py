"""python look.py out.png name ...: a contact sheet of finished sprites, twice their size."""
import sys, json, glob, os
import numpy as np
from PIL import Image, ImageDraw
import sheet
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work')
def strip(name, pick=None):
    j = json.load(open(f'{W}/jobs/{name}.json')); fs = [sheet.outline(*sheet.small(f'{W}/frames/{name}/{i:03}.png')) for i in range(len(j['names'])) if pick is None or i in pick]; return sheet.few(fs), [n for i, n in enumerate(j['names']) if pick is None or i in pick]
if __name__ == '__main__':
    rows = []
    for n in sys.argv[2:]:
        fs, names = strip(n); h, w = fs[0].shape[:2]; c = 12; im = Image.new('RGB', (c * w, (len(fs) + c - 1) // c * h), (92, 100, 120)); d = ImageDraw.Draw(im)
        for i, f in enumerate(fs): q = Image.fromarray(f); im.paste(q, (i % c * w, i // c * h), q); d.text((i % c * w + 2, i // c * h), names[i], fill=(255, 255, 255))
        rows.append(im)
    W_ = max(r.size[0] for r in rows); o = Image.new('RGB', (W_, sum(r.size[1] for r in rows))); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.size[1]
    o.save(sys.argv[1])
