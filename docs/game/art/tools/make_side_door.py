"""Make the side-wall door + door-mat sprites.

The side door is the front door (door.png) turned to face the room from a
side wall: same frame, same four panels (2 x 2), same knob. The side walls in the
game keep their verticals upright and slope the floor line SIDE_SLOPE px
outward per px toward the front, so the door becomes a slanted strip.

Writes (into public/assets/sprites/):
  door_side_left.png / door_side_right.png        13 x 99
  door_mat_side_left.png / door_mat_side_right.png 23 x 28

Run from the project root:  python3 docs/art/tools/make_side_door.py
If you change SIDE_SLOPE or the door size in src/config.ts, change K / W / H here too.
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[3] / 'public' / 'assets' / 'sprites'

K = 3 / 8          # SIDE_SLOPE in src/config.ts
W = 13             # door sprite width on screen (SIDE_DOOR.width), odd; covers W / K px of wall
H = 64             # door height, same as door.png (SIDE_DOOR.height)

C = {  # door.png colors
    'outline': (0x2b, 0x23, 0x40), 'frame_dk': (0x8e, 0x5c, 0x3a), 'frame_lt': (0xdc, 0xc0, 0x9a),
    'frame': (0xd9, 0xa8, 0x77), 'wood': (0xc4, 0x8a, 0x5a), 'hi': (0xcf, 0x9a, 0x68),
    'shade': (0xb0, 0x7a, 0x4f), 'knob_hi': (0xf8, 0xd6, 0x8c), 'knob': (0xf2, 0xb8, 0x4b),
    'knob_lo': (0xd9, 0x62, 0x3a),
}

# Column roles, front of the room (left) → back (right), like door.png read left → right:
# frame | leaf edge | wood | panel x P | stile | panel x P | wood (knob) | leaf edge | frame
P = (W - 7) // 2
ROLE = ['frame_lt', 'leaf_edge', 'leaf_hi'] + ['panel'] * P + ['stile'] + ['panel'] * P + ['leaf_shade', 'leaf_edge', 'frame']
assert len(ROLE) == W, 'W must be odd and at least 9'

UPPER = (7, 28)    # panel rows (edges included), as in door.png
LOWER = (34, 57)
PANEL = (0xdc, 0xc0, 0x9a)   # light panel faces with dark edges, so the four panels show at this angle


def fill(c: int, v: float):
    """Color of the door at column c, height v (0 = top, 64 = floor), ignoring the sloped edges."""
    if v < 0 or v >= H:
        return None
    role = ROLE[c]
    if v < 3:
        return C['frame_dk'] if v < 1 else C['frame_lt']
    if role == 'frame_lt':
        return C['frame_lt']
    if role == 'frame':
        return C['frame']
    if role == 'leaf_edge':
        return C['outline']
    if role == 'panel' and (UPPER[0] <= v <= UPPER[1] or LOWER[0] <= v <= LOWER[1]):
        # Each panel is a box: dark sides, wood inside.
        side = c in (3, 3 + P - 1, 4 + P, 4 + 2 * P - 1)
        return C['frame_dk'] if side else PANEL
    return C['wood']


def lines(c: int):
    """Edges that run along the wall (horizontal on the real door): (height, color)."""
    role = ROLE[c]
    if role in ('frame_lt', 'frame'):
        return [(0, C['frame_dk'])]
    out = [(0, C['frame_dk']), (3, C['outline']), (H - 1, C['frame_dk'])]
    if role == 'panel':
        out += [(v, C['frame_dk']) for v in (UPPER[0], UPPER[1], LOWER[0], LOWER[1])]
    return out


def make_left_door() -> Image.Image:
    # Floor-line offset at screen x (front = left = lower): (W - x) / K.
    off = lambda x: (W - x) / K
    h = int(off(0) + H) + 1
    im = Image.new('RGBA', (W, h), (0, 0, 0, 0))
    for c in range(W):
        for y in range(h):
            v = y + 0.5 - off(c + 0.5)
            col = fill(c, v)
            # Sloped edges: each covers the rows it passes through in this column.
            for lv, lc in lines(c):
                if off(c + 1) + lv <= y + 0.5 < off(c) + lv:
                    col = lc
            if col:
                im.putpixel((c, y), col + (255,))
    # Knob on the back edge of the leaf, in the middle rail (door.png rows 31-33).
    kc = ROLE.index('leaf_shade')
    ky = round(off(kc + 0.5)) + 31
    for dy, key in enumerate(['knob_hi', 'knob', 'knob_lo']):
        im.putpixel((kc, ky + dy), C[key] + (255,))
    return im


MAT = {'outline': (0x2b, 0x23, 0x40), 'border': (0xe0, 0x8f, 0x74), 'inner': (0xf6, 0xc9, 0xb4),
       'heart': (0xe0, 0x5a, 0x5a), 'edge': (0xd9, 0x62, 0x3a)}
ML, MW = 26, 13    # mat length along the wall, width out from the wall


def make_left_mat() -> Image.Image:
    w = MW + int(ML * K) + 1
    h = ML + 2
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y in range(h):
        s = y - 1 + 0.5                  # along the wall (0 = back end)
        x0 = (ML - s) * K                # where the mat starts (wall side) on this row
        for x in range(w):
            t = x + 0.5 - x0             # out from the wall
            if not (0 <= s < ML and 0 <= t < MW):
                # Fringe on the two short ends.
                if (y == 0 or y == h - 1) and 1 <= x + 0.5 - x0 < MW - 1 and x % 2 == 0:
                    im.putpixel((x, y), MAT['inner'] + (255,))
                continue
            if t < 1 or t >= MW - 1 or s < 1 or s >= ML - 1:
                col = MAT['outline']
            elif s >= ML - 2:
                col = MAT['edge']
            elif t < 3 or t >= MW - 3 or s < 3 or s >= ML - 4:
                col = MAT['border']
            elif (3.5 <= t < 4.5 or MW - 4.5 <= t < MW - 3.5) and int(s) % 2 == 0:
                col = MAT['border']
            else:
                col = MAT['inner']
            im.putpixel((x, y), col + (255,))
    # Little heart in the middle, upright on screen.
    cx = round(MW / 2 + (ML / 2) * K) - 1
    cy = 1 + ML // 2 - 2
    for dy, row in enumerate([' x x ', 'xxxxx', ' xxx ', '  x  ']):
        for dx, ch in enumerate(row):
            if ch == 'x':
                im.putpixel((cx - 2 + dx, cy + dy), MAT['heart'] + (255,))
    return im


def main() -> None:
    door = make_left_door()
    door.save(OUT / 'door_side_left.png')
    door.transpose(Image.FLIP_LEFT_RIGHT).save(OUT / 'door_side_right.png')
    mat = make_left_mat()
    mat.save(OUT / 'door_mat_side_left.png')
    mat.transpose(Image.FLIP_LEFT_RIGHT).save(OUT / 'door_mat_side_right.png')
    print('door', door.size, 'mat', mat.size)


if __name__ == '__main__':
    main()
