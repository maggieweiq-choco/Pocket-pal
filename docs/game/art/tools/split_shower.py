"""Split the original one-piece shower into two layers so Pip can stand inside it:

  shower.png        back  — wall tiles, shower head, stall floor (drawn behind Pip)
  shower_front.png  front — frame, top rail, bunched curtain, see-through glass + duck, tray

Run from the project root:  python3 docs/art/tools/split_shower.py
(Or just draw the two layers by hand — same 32 x 96 size, same position.)
"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
D = ROOT / 'public' / 'assets' / 'sprites'
src = Image.open(ROOT / 'docs' / 'art' / 'originals' / 'shower_original.png').convert('RGBA')
W, H = src.size
hexc = lambda h: (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)
O, TILE, WHITE = hexc('#2b2340'), hexc('#d8ecf7'), hexc('#ffffff')
DROP = {hexc('#6fb7e9'), hexc('#4a7fb5')}
CURTAIN_A, CURTAIN_B, HEM = hexc('#ff9e9e'), hexc('#fbe1d4'), hexc('#e57fb0')
GLASS = (0xbf, 0xe3, 0xf7, 120)   # see-through panel
FRAME_L, FRAME_R = (0, 1), (30, 31)
CUR_X0 = 21                     # bunched curtain: outline at 21, folds 22-29

# ── Back: the stall with tiles all the way (no glass, no curtain) ──
back = src.copy()
def tile_at(x, y):
    sx = x if x < 17 else (x - 12 if x - 12 <= 16 else x - 18)   # tile pattern repeats every 6 px
    sy = y if y < 59 else y - 18                      # rows under the old glass: reuse higher rows
    p = src.getpixel((max(2, sx), sy))
    return TILE if p in DROP else p
for y in range(23, 76):
    for x in range(2, 30):
        if x >= 17 or y >= 59:
            back.putpixel((x, y), tile_at(x, y))
back.save(f'{D}/shower.png')

# ── Front: frame, top rail, bunched curtain, glass panel with the duck, tray ──
front = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for y in range(20, 84):
    for x in FRAME_L + FRAME_R:
        front.putpixel((x, y), src.getpixel((x, y)))
for y in list(range(20, 23)) + list(range(76, 84)):
    for x in range(W):
        front.putpixel((x, y), src.getpixel((x, y)))
for y in range(23, 76):
    front.putpixel((CUR_X0, y), O)
    for x in range(CUR_X0 + 1, 30):
        if y == 75:
            col = HEM
        elif y == 23:
            col = O if (x - CUR_X0) % 2 == 0 else CURTAIN_A
        else:
            col = CURTAIN_A if ((x - CUR_X0 - 1) // 2) % 2 == 0 else CURTAIN_B
        front.putpixel((x, y), col)
for (x, y) in [(23, 29), (27, 37), (23, 46), (27, 55), (23, 64), (27, 70)]:
    front.putpixel((x, y), WHITE)
# Glass panel: rim on top + left, see-through middle, the rubber duck.
for x in range(2, CUR_X0):
    front.putpixel((x, 59), O)
    front.putpixel((x, 60), WHITE)
    front.putpixel((x, 61), WHITE)
    front.putpixel((x, 62), TILE)
for y in range(63, 76):
    front.putpixel((2, y), WHITE)
    front.putpixel((3, y), TILE)
    for x in range(4, CUR_X0):
        front.putpixel((x, y), GLASS)
for y in range(63, 69):
    for x in range(4, 13):
        p = src.getpixel((x, y))
        if p != hexc('#bfe3f7'):
            front.putpixel((x, y), p)
front.save(f'{D}/shower_front.png')
print('ok')
