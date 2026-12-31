"""Fetches the paintings that hang in the catacombs from the Metropolitan Museum's open bucket (CC0) and makes them small enough for the game.
   python3 pictures.py [work folder]"""
import io, os, sys, urllib.request
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'work'); OUT = os.path.join(HERE, '../map/src/catacombs/files/pictures')
# name: (museum number, longest side, quality, part kept as left, top, right, bottom)
PICTURES = {
    'tiepolo-1': (437790, 1280, 76, (.085, .07, .915, .93)), 'tiepolo-2': (437791, 1280, 76, (.12, .1, .88, .9)), 'tiepolo-3': (437792, 1280, 76, (.12, .1, .88, .9)),
    'boucher-1': (435739, 640, 72, None), 'boucher-2': (435738, 640, 72, (.05, .03, .96, .97)), 'boucher-3': (435745, 640, 72, None), 'boucher-4': (435743, 640, 72, (.16, .12, .84, .88)), 'fragonard-1': (436322, 640, 72, None), 'fragonard-2': (436323, 640, 72, None), 'tiepolo-4': (437794, 768, 72, (.08, .12, .92, .97)), 'tiepolo-5': (437795, 768, 72, (.05, .16, .95, .97)), 'panini': (437244, 768, 74, None), 'panini-2': (437246, 768, 74, None),
    'portrait-1': (436434, 512, 72, None), 'portrait-2': (436435, 640, 72, None), 'portrait-3': (436437, 512, 72, None), 'portrait-4': (437443, 640, 72, None), 'portrait-5': (437444, 512, 72, None), 'portrait-6': (437445, 512, 72, None), 'portrait-7': (437447, 640, 72, None), 'portrait-8': (437448, 512, 72, None),
    'land-1': (436441, 640, 72, None), 'land-2': (436324, 512, 72, (.03, .06, .96, .97)), 'land-3': (435842, 640, 72, None), 'land-4': (435843, 640, 72, None), 'land-5': (435839, 768, 74, None), 'land-6': (435840, 768, 74, None),
}
def fetch(n):
    os.makedirs(WORK, exist_ok=True); p = os.path.join(WORK, f'{n}.jpg')
    if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(f'https://storage.googleapis.com/gcs-public-data--met/{n}/0.jpg').read())
    return Image.open(p).convert('RGB')
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); total = 0
    for name, (n, side, q, part) in PICTURES.items():
        im = fetch(n); w, h = im.size
        if part: im = im.crop([round(a * b) for a, b in zip(part, (w, h, w, h))])
        im.thumbnail((side, side), Image.LANCZOS); p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6); total += os.path.getsize(p)
    print(len(PICTURES), 'pictures,', total // 1024, 'KB')
