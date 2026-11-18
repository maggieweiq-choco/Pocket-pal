"""Placeholder garden art (the art team can redraw any of these — keep the sizes).

Writes into public/assets/sprites/:
  floor_grass.png        32 x 32   grass tile
  wall_garden_upper.png  32 x 32   sky + far hills (back "wall", upper row)
  wall_garden_lower.png  32 x 32   hedge + white picket fence (lower row)
  tree.png              160 x 128  apple tree, trunk at x 72 under a wide round crown, short limb for the swing
                                   (2.5D: bottom 32 px = floor row 0, trunk base 15 px in front of the wall line)
  swing.png              32 x 84   ropes + seat (hangs from the tree's branch)
  pond.png               96 x 48   pond with stones, lily pads, reeds
  plot.png               32 x 32   raised garden bed
  plant_0..3.png         32 x 48   seed, sprout, young, ready (tomatoes); bottom 32 px = the plot tile
  watering_can.png       24 x 18
  icon_alert / icon_harvest / icon_music / icon_seed  12 x 12

Run from the project root:  python3 docs/art/tools/make_garden_art.py
"""
import math
import random
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[3] / 'public' / 'assets' / 'sprites'


def C(h: str, a: int = 255):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), a)


O = C('#2b2340')
G_DARK, G_MID, G_LIGHT, G_PALE, G_MIST = C('#3e9b6e'), C('#6cc79a'), C('#9ee0bf'), C('#b9dcc8'), C('#dcefe4')
B_DARK, B_SHADE, B_MID, B_WOOD, B_LIGHT, B_PALE = C('#6b4229'), C('#8e5c3a'), C('#b07a4f'), C('#c48a5a'), C('#cf9a68'), C('#d9a877')
W_DEEP, W_MID, W_LIGHT, W_PALE = C('#4a7fb5'), C('#6fb7e9'), C('#9fd3f0'), C('#c7e8f8')
GREY, GREY_L, WHITE = C('#a69fb0'), C('#d7d2dc'), C('#ffffff')
RED, PINK, ROSE, YELLOW, YELLOW_L = C('#e05a5a'), C('#ff9e9e'), C('#e57fb0'), C('#f2b84b'), C('#f8d68c')
SKY_TOP, SKY = C('#d8ecf7'), C('#c7e8f8')
CLEAR = (0, 0, 0, 0)


def new(w, h):
    return Image.new('RGBA', (w, h), CLEAR)


def outline(im, color=O):
    """Dark outline around everything that isn't transparent (4-neighbour)."""
    w, h = im.size
    src = im.copy()
    for y in range(h):
        for x in range(w):
            if src.getpixel((x, y))[3] != 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src.getpixel((nx, ny))[3] > 200 and src.getpixel((nx, ny)) != color:
                    im.putpixel((x, y), color)
                    break
    return im


def stamp(im, art, pal, ox, oy):
    for dy, row in enumerate(art):
        for dx, ch in enumerate(row):
            if ch != '.':
                im.putpixel((ox + dx, oy + dy), pal[ch])


def blobs(w, h, circles, tones):
    """Union of circles ("clumps"): mid tone, a soft highlight at each clump's upper left,
    darker at the bottom and along the edge where a front clump overlaps a back one."""
    im = new(w, h)
    owner = {}
    for i, (cx, cy, r) in enumerate(circles):
        for y in range(max(0, cy - r), min(h, cy + r + 1)):
            for x in range(max(0, cx - r), min(w, cx + r + 1)):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    owner[(x, y)] = i
    for (x, y), i in owner.items():
        cx, cy, r = circles[i]
        hx, hy, hr = cx - r * 0.3, cy - r * 0.35, r * 0.5
        if (x - hx) ** 2 + (y - hy) ** 2 <= hr * hr:
            col = tones[2]
        elif y - cy > r * 0.5:
            col = tones[0]
        else:
            col = tones[1]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            o = owner.get((x + dx, y + dy))
            if o is not None and o < i and (x + dx - cx) ** 2 + (y + dy - cy) ** 2 > r * r:
                col = tones[0]
        im.putpixel((x, y), col)
    return im


def fruit(im, x, y, r=2):
    """A little round fruit with a highlight (tomato / apple)."""
    for yy in range(y - r - 1, y + r + 2):
        for xx in range(x - r - 1, x + r + 2):
            d = (xx - x) ** 2 + (yy - y) ** 2
            if d <= r * r:
                im.putpixel((xx, yy), RED)
            elif d <= (r + 1) ** 2 and im.getpixel((xx, yy))[3] < 255 or d <= (r + 1) ** 2 and im.getpixel((xx, yy)) not in (RED,):
                if d <= (r + 1.2) ** 2:
                    im.putpixel((xx, yy), O)
    im.putpixel((x - 1, y - 1), WHITE)


# ── Floor + back wall ──────────────────────────────────────────

def floor_grass():
    im = Image.new('RGBA', (32, 32), G_LIGHT)
    rnd = random.Random(7)
    for _ in range(11):
        x, y = rnd.randrange(1, 30), rnd.randrange(2, 30)
        im.putpixel((x, y), G_MID)
        im.putpixel((x - 1, y - 1), G_MID)
        im.putpixel((x + 1, y - 1), G_MID)
    for _ in range(6):
        im.putpixel((rnd.randrange(32), rnd.randrange(32)), G_MIST)
    for (x, y) in [(7, 20), (23, 9)]:   # two tiny flowers
        im.putpixel((x, y), WHITE)
        im.putpixel((x + 1, y), YELLOW)
    return im


def wall_upper():
    im = new(32, 32)
    for y in range(32):
        for x in range(32):
            hill = 21 + 2.5 * math.sin(2 * math.pi * x / 32) + 1.5 * math.sin(4 * math.pi * x / 32 + 1)
            far = 25 + 2 * math.sin(2 * math.pi * x / 32 + 2.2)
            if y >= far:
                col = G_PALE
            elif y >= hill:
                col = G_MIST
            else:
                col = SKY_TOP if y < 10 else SKY
            im.putpixel((x, y), col)
    return im


def wall_lower():
    im = new(32, 32)
    rnd = random.Random(3)
    # Hedge behind the fence.
    for y in range(32):
        for x in range(32):
            im.putpixel((x, y), G_MID if y > 3 else G_LIGHT)
    for _ in range(18):
        x, y = rnd.randrange(32), rnd.randrange(4, 28)
        im.putpixel((x, y), G_DARK)
        im.putpixel(((x + 1) % 32, y), G_DARK)
    for _ in range(10):
        x, y = rnd.randrange(32), rnd.randrange(2, 20)
        im.putpixel((x, y), G_LIGHT)
    for x in range(32):
        im.putpixel((x, 0), G_LIGHT if x % 5 else G_MID)
    # White picket fence.
    for y in (14, 15, 24, 25):
        for x in range(32):
            im.putpixel((x, y), GREY_L if y in (15, 25) else WHITE)
    for px in (2, 10, 18, 26):
        for y in range(7, 30):
            for x in range(px, px + 4):
                im.putpixel((x, y), GREY_L if x == px + 3 else WHITE)
            im.putpixel((px - 1, y), O)
            im.putpixel((px + 4, y), O)
        # Pointed top.
        im.putpixel((px + 1, 6), WHITE)
        im.putpixel((px + 2, 6), WHITE)
        im.putpixel((px, 6), O)
        im.putpixel((px + 3, 6), O)
        im.putpixel((px + 1, 5), O)
        im.putpixel((px + 2, 5), O)
    for x in range(32):  # grass at the bottom of the fence
        im.putpixel((x, 30), G_DARK if x % 3 == 0 else G_MID)
        im.putpixel((x, 31), G_LIGHT)
    return im


# ── Tree with a branch for the swing ───────────────────────────

def tree():
    """Apple tree: a wide round crown centered over a straight trunk, and a short limb
    under the right side of the crown that the swing hangs from.
    The swing stands on floor row 0 like the tree, so its ropes start at y 44 (x 101 and 122):
    the limb is at y ~42..48 there, just under the leaves."""
    W, H = 160, 128
    TX = 72                      # trunk center
    im = new(W, H)
    # Soft shadow on the grass under the crown (floor row 0 = rows 96..127).
    for y in range(102, 124):
        for x in range(W):
            if ((x - 80) / 64) ** 2 + ((y - 113) / 9) ** 2 <= 1:
                im.putpixel((x, y), C('#3e9b6e', 70))
    # Trunk: straight, a little wider at the bottom, with roots.
    trunk = new(W, H)
    for y in range(40, 112):
        half = 8 if y < 101 else 8 + (y - 101) // 2 + (1 if y >= 108 else 0)
        for x in range(TX - half, TX + half + 1):
            rel = (x - (TX - half)) / (2 * half)
            col = B_LIGHT if rel < 0.25 else B_MID if rel < 0.7 else B_SHADE
            trunk.putpixel((x, y), col)
    for y in range(64, 104, 7):  # bark marks
        trunk.putpixel((TX - 3, y), B_SHADE)
        trunk.putpixel((TX - 3, y + 1), B_SHADE)
        trunk.putpixel((TX + 3, y + 3), B_DARK)
    # The swing limb: out of the trunk under the crown, rising a little toward the tip.
    for x in range(TX + 5, 129):
        top = 50 - (x - TX) * 7 // 56     # y 50 at the trunk → y 43 at the tip
        thick = max(4, 7 - (x - TX) // 18)
        for y in range(top, top + thick):
            trunk.putpixel((x, y), B_LIGHT if y == top else B_SHADE if y == top + thick - 1 else B_MID)
    # A short stub on the left so the trunk doesn't look bare.
    for x in range(TX - 20, TX - 5):
        top = 60 + (TX - 5 - x) // 5
        for y in range(top, top + 4):
            trunk.putpixel((x, y), B_LIGHT if y == top else B_MID)
    outline(trunk)
    im.alpha_composite(trunk)
    # Crown: wide and round, centered on the trunk (x ~4..146). Its right side stays above the limb.
    circles = [
        (72, 30, 26),                                  # middle
        (46, 32, 20), (98, 24, 17),                    # sides
        (26, 34, 15), (120, 24, 16),                   # outer sides (right one ends at y 40)
        (14, 27, 10), (136, 20, 10),                   # tips
        (56, 18, 16), (88, 17, 15), (72, 14, 12),      # top (keep 2 px free above for the outline)
        (36, 19, 13), (108, 13, 11),
        (58, 46, 14), (80, 45, 12), (40, 46, 11),      # bottom (left of the limb)
    ]
    crown = blobs(W, H, circles, (G_DARK, G_MID, G_LIGHT))
    outline(crown)
    im.alpha_composite(crown)
    # Apples.
    for (x, y) in [(30, 32), (48, 20), (66, 28), (86, 22), (104, 30), (122, 20), (58, 48), (42, 44), (78, 46), (70, 10), (16, 26), (136, 18)]:
        fruit(im, x, y, 2)
    return im


def swing():
    im = new(32, 84)
    for y in range(0, 74):
        for x, col in ((5, B_SHADE), (6, B_PALE), (25, B_PALE), (26, B_SHADE)):
            im.putpixel((x, y), col if y % 3 else B_LIGHT)
    for (x, y) in [(6, 20), (25, 34), (6, 48), (25, 60)]:   # little flowers on the ropes
        im.putpixel((x, y), PINK)
        im.putpixel((x - 1 if x < 16 else x + 1, y), WHITE)
    for y in range(72, 80):
        for x in range(2, 30):
            if y == 72 or y == 79 or x in (2, 29):
                col = O
            elif y < 75:
                col = B_PALE if y == 73 else B_LIGHT
            else:
                col = B_MID if y < 78 else B_SHADE
            im.putpixel((x, y), col)
    return im


def pond():
    W, H = 96, 48
    im = new(W, H)
    cx, cy, rx, ry = 48, 25, 45, 20
    for y in range(H):
        for x in range(W):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d > 1:
                continue
            if d > 0.72:  # stone rim
                ang = math.atan2(y - cy, x - cx)
                stone = int((ang + math.pi) * 7) % 2
                col = GREY_L if stone else GREY
                if y < cy - ry * 0.75 and d > 0.85:
                    col = GREY_L
            elif y < cy - ry * 0.45:
                col = W_DEEP  # inner bank / deep water at the back
            else:
                col = W_MID
            im.putpixel((x, y), col)
    # Ripples.
    for (x, y, n) in [(30, 26, 6), (58, 31, 7), (44, 36, 5), (70, 23, 4)]:
        for i in range(n):
            im.putpixel((x + i, y), W_LIGHT)
    # Fish shadow.
    stamp(im, ['.dd..', 'ddddd', '.dd.d'], {'d': W_DEEP}, 62, 32)
    # Lily pads.
    for (x, y, flower) in [(22, 30, True), (66, 24, False), (52, 37, False)]:
        stamp(im, ['.aaaa..', 'aggggaa', 'agggg.a', '.aaaaa.'], {'a': G_DARK, 'g': G_MID}, x, y)
        if flower:
            stamp(im, ['.p.', 'pwp', '.p.'], {'p': PINK, 'w': YELLOW_L}, x + 2, y - 2)
    # Reeds at the back right.
    for (x, h) in [(80, 14), (83, 17), (86, 12)]:
        for y in range(10, 10 + h):
            im.putpixel((x, 22 - y + 10), G_DARK)
        im.putpixel((x, 22 - h - 1 + 10), B_SHADE)
        im.putpixel((x, 22 - h + 10), B_SHADE)
    outline(im)
    return im


def plot():
    im = new(32, 32)
    for y in range(10, 30):
        for x in range(2, 30):
            if y < 25:
                rim = x in (2, 3, 28, 29) or y in (10, 11)
                col = (B_PALE if y == 10 or x == 2 else B_WOOD) if rim else B_SHADE
                if not rim and y in (14, 18, 22):
                    col = B_DARK
                if not rim and (x * 7 + y * 3) % 11 == 0:
                    col = B_MID
            else:
                col = B_WOOD if y < 28 else B_MID
                if x in (10, 20) and y < 29:
                    col = B_SHADE
            im.putpixel((x, y), col)
    outline(im)
    for x in range(3, 30):
        im.putpixel((x, 31), C('#3e9b6e', 90))
    return im


def plant(stage):
    im = new(32, 48)
    base = 34  # soil contact (16 + 18)
    pal = {'a': O, 'g': G_MID, 'l': G_LIGHT, 'd': G_DARK, 's': B_LIGHT, 'b': B_SHADE}
    if stage == 0:   # seed in a little mound
        stamp(im, ['..aaaa..', '.abssba.', 'abbbbbba'], pal, 12, base - 3)
        stamp(im, ['.a.', 'ala'], pal, 15, base - 5)
        return im
    if stage == 1:   # sprout
        stamp(im, ['aaa...aaa', 'alga.agla', '.aggagga.', '..aagaa..', '...aga...', '...aga...', '...aga...'],
              pal, 11, base - 7)
        return im
    # Leafy bush on a stem; ready = bigger + tomatoes.
    big = stage == 3
    stem_top = base - (12 if big else 8)
    stem = new(32, 48)
    for y in range(stem_top, base):
        stem.putpixel((15, y), G_DARK)
        stem.putpixel((16, y), G_MID)
    outline(stem)
    im.alpha_composite(stem)
    clumps = ([(10, base - 16, 6), (22, base - 16, 6), (16, base - 22, 7), (16, base - 13, 6)] if big
              else [(12, base - 11, 4), (20, base - 11, 4), (16, base - 15, 5)])
    bush = blobs(32, 48, clumps, (G_DARK, G_MID, G_LIGHT))
    outline(bush)
    im.alpha_composite(bush)
    if big:
        for (x, y) in [(10, base - 15), (21, base - 18), (16, base - 11), (14, base - 23)]:
            fruit(im, x, y, 2)
    return im


def watering_can():
    art = ['........aaa.......', '......aaccca......', '.....acccccca...a.', 'aa..acccccccca.aca',
           'aca.accbcccccaacca', '.acaacccccccccca.a', '..accccccccccca...', '...accccccccca....',
           '...acccccccccca...', '...adddddddddda....'[:18], '....aaaaaaaaa.....']
    im = new(24, 18)
    stamp(im, art, {'a': O, 'c': W_MID, 'b': WHITE, 'd': W_DEEP}, 3, 3)
    return im


def icon(art, pal):
    im = new(12, 12)
    stamp(im, art, pal, 0, 0)
    return im


def main():
    out = {
        'floor_grass': floor_grass(), 'wall_garden_upper': wall_upper(), 'wall_garden_lower': wall_lower(),
        'tree': tree(), 'swing': swing(), 'pond': pond(), 'plot': plot(), 'watering_can': watering_can(),
    }
    for s in range(4):
        out[f'plant_{s}'] = plant(s)
    out['icon_alert'] = icon(['....aaa.....', '...aYYYa....', '...aYYYa....', '...aYYYa....', '...aYYYa....', '...aYYYa....',
                              '....aYa.....', '....aaa.....', '...aaaaa....', '...aYYYa....', '...aaaaa....', '............'],
                             {'a': O, 'Y': C('#f07a4f')})
    out['icon_harvest'] = icon(['.....a......', '....aga.....', '..aaagaaa...', '.agrrgrrga..', 'arrrrrrrrra.', 'arwrrrrrrra.',
                                'arwrrrrrrra.', 'arrrrrrrrra.', '.arrrrrrra..', '..aaaaaaa...', '............', '............'],
                               {'a': O, 'g': G_MID, 'r': RED, 'w': PINK})
    out['icon_music'] = icon(['.....aaaaaa.', '.....appppa.', '.....aaaapa.', '.....a...pa.', '.....a...pa.', '.....a...pa.',
                              '..aaaa.aaaa.', '.appppappppa', '.appppappppa', '..aaaa.aaaa.', '............', '............'],
                             {'a': O, 'p': C('#9b86c9')})
    out['icon_seed'] = icon(['............', '....aaa.....', '...asssa....', '..asssssa...', '..assbssa...', '..asssssa...',
                             '...asssa....', '....aaa.....', '............', '............', '............', '............'],
                            {'a': O, 's': B_LIGHT, 'b': B_PALE})
    for name, im in out.items():
        im.save(OUT / f'{name}.png')
        print(name, im.size)


if __name__ == '__main__':
    main()
