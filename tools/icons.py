# Draws the app icon: a mosaic of six fields of knowledge, one poster colour each. Usage: python -P tools/icons.py
# The figures stay inside the middle 80 % of the square, because Android may cut the icon into a circle.
from math import pi, cos, sin
from pathlib import Path
from PIL import Image, ImageDraw
S = 2048; im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im)
INK, WHITE = '#1c1633', '#ffffff'
W, H = S / 2, S / 3
FIELDS = [('#2a3fe0', WHITE), ('#ff7a33', INK), ('#ff8db8', INK), ('#ffc928', INK), ('#6a35b8', WHITE), ('#0a7d50', WHITE)]
for i, (paper, _) in enumerate(FIELDS):
    x, y = (i % 2) * W, (i // 2) * H
    d.rectangle([x, y, x + W, y + H], fill=paper)
def at(i, dx=0.0, dy=0.0):
    """A point of a tile, moved towards the middle of the icon so that a round mask does not cut it."""
    col, row = i % 2, i // 2
    return col * W + W / 2 + (90 if col == 0 else -90) + dx, row * H + H / 2 + (90 if row == 0 else -90 if row == 2 else 0) + dy
def ring(i, r, w): x, y = at(i); d.ellipse([x - r, y - r, x + r, y + r], outline=FIELDS[i][1], width=w)
def dot(x, y, r, c): d.ellipse([x - r, y - r, x + r, y + r], fill=c)
# numbers and space: an orbit
ring(0, 205, 34); dot(*at(0), 78, WHITE); x, y = at(0); dot(x + 205 * cos(-pi / 4), y + 205 * sin(-pi / 4), 58, WHITE)
# things: an arch
x, y = at(1); d.pieslice([x - 210, y - 200, x + 210, y + 220], 180, 360, fill=INK); d.rectangle([x - 210, y + 9, x + 210, y + 200], fill=INK)
d.pieslice([x - 105, y - 95, x + 105, y + 115], 180, 360, fill='#ff7a33'); d.rectangle([x - 105, y + 9, x + 105, y + 201], fill='#ff7a33')
# arts: two halves of a circle that have slid apart
x, y = at(2); d.pieslice([x - 205, y - 235, x + 205, y + 175], 90, 270, fill=INK); d.pieslice([x - 205, y - 175, x + 205, y + 235], 270, 90, fill=INK)
# society: many people
for a in range(3):
    for b in range(3): dot(*at(3, (a - 1) * 155, (b - 1) * 155), 58, INK)
# thought: a spiral
x, y = at(4); pts = [(x + (22 + 190 * t) * cos(t * 5 * pi), y + (22 + 190 * t) * sin(t * 5 * pi)) for t in (k / 300 for k in range(301))]
for p in pts: dot(*p, 21, WHITE)
# life: a leaf
x, y = at(5); leaf = [(x - 200 + 400 * t, y + 200 - 400 * t, sin(pi * t) * 125) for t in (k / 60 for k in range(61))]; r2 = 2 ** .5
d.polygon([(a - w / r2, b - w / r2) for a, b, w in leaf] + [(a + w / r2, b + w / r2) for a, b, w in reversed(leaf)], fill=WHITE)
d.line([(x - 200, y + 200), (x + 90, y - 90)], fill='#0a7d50', width=26)
out = Path(__file__).resolve().parent.parent / 'icons'
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(out / f'{n}.png', optimize=True)
