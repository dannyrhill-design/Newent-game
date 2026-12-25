"""Packs the eleven faces side by side, and the frame, into map/public/portrait/ (small enough to load at once)."""
import os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('WORK', os.path.join(HERE, '..', 'work')); TO = os.path.join(HERE, '..', '..', 'map', 'public', 'portrait')
os.makedirs(TO, exist_ok=True); W, H = 240, 300
y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x - W * .62) / W, (y - H * .42) / H)[..., None].clip(0, .8) / .8  # an old dark canvas behind the head; the faces are solid pictures, so that one can fade into the next
canvas = Image.fromarray((np.array([64, 60, 44]) * (1 - d) ** 1.4 + np.array([13, 13, 12])).astype(np.uint8)).convert('RGBA'); sheet = Image.new('RGB', (W * 11, H))
for i in range(11): sheet.paste(Image.alpha_composite(canvas, Image.open(os.path.join(WORK, f'face-{100 - i * 10:03d}.png')).convert('RGBA').resize((W, H), Image.LANCZOS)).convert('RGB'), (i * W, 0))
sheet.save(os.path.join(TO, 'faces.webp'), quality=82, method=6); Image.open(os.path.join(WORK, 'frame.png')).save(os.path.join(TO, 'frame.webp'), quality=84, method=6)
for n in ('faces', 'frame'): print(n, os.path.getsize(os.path.join(TO, n + '.webp')))
