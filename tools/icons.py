# Draws the app icon: eighteen sectors on blue paper, some filled with red chalk. Usage: python -P tools/icons.py
from math import sin, cos, pi
from pathlib import Path
from PIL import Image, ImageDraw
S = 2048; C = S / 2; im = Image.new('RGB', (S, S), '#c3d1d9'); d = ImageDraw.Draw(im)
levels = [3, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 4, 1, 2, 3, 1, 4, 2]; R0, STEP = 300, 118; w = 2 * pi / 18
def arc(r, a1, a2, n=14): return [(C + r * sin(a1 + (a2 - a1) * i / n), C - r * cos(a1 + (a2 - a1) * i / n)) for i in range(n + 1)]
for i, lv in enumerate(levels):
    for k in range(4):
        a1, a2 = i * w - w / 2, i * w + w / 2; r1, r2 = R0 + STEP * k, R0 + STEP * (k + 1)
        d.polygon(arc(r2, a1, a2) + arc(r1, a2, a1), fill='#982c1c' if k < lv else '#eef3f5')
for i in range(18): a = i * w + w / 2; d.line([(C + R0 * sin(a), C - R0 * cos(a)), (C + (R0 + 4 * STEP + 6) * sin(a), C - (R0 + 4 * STEP + 6) * cos(a))], fill='#c3d1d9', width=20)
for k in range(1, 4): r = R0 + STEP * k; d.ellipse([C - r, C - r, C + r, C + r], outline='#c3d1d9', width=14)
for a, b in ((0, 7), (2, 11), (4, 16), (7, 13), (9, 16), (11, 0)):
    p, q = ((C + 280 * sin(x * w), C - 280 * cos(x * w)) for x in (a, b))
    d.line([((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * C + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * C + t * t * q[1]) for t in (i / 30 for i in range(31))], fill='#17212c', width=16, joint='curve')
out = Path(__file__).resolve().parent.parent / 'icons'
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(out / f'{n}.png', optimize=True)
