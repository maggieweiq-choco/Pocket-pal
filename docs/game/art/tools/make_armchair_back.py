"""Make the armchair seen from behind (it stands in front of the TV, facing it).

Same size, colors and legs as armchair.png, but turned around: the tall backrest
panel is nearest to the viewer and hides the seat; only the tops and sides of the
arms show beside it. In the game Pip sits *behind* this sprite (item `poseBehind`),
so only Pip's head and gills show over the backrest, looking at the TV.

Writes (into public/assets/sprites/):
  armchair_back.png   32 x 32

Run from the project root:  python3 docs/art/tools/make_armchair_back.py
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[3] / 'public' / 'assets' / 'sprites'

C = {  # armchair.png colors
    'A': (0x2b, 0x23, 0x40),  # outline
    'B': (0xc3, 0xb3, 0xe2),  # light
    'C': (0xd5, 0xc8, 0xec),  # lighter
    'D': (0x9b, 0x86, 0xc9),  # shade
    'E': (0xb3, 0xa1, 0xdd),  # base fabric
    'F': (0xe2, 0xd8, 0xf3),  # highlight
    'G': (0x8a, 0x74, 0xbb),  # deep shade
    'I': (0xb0, 0x7a, 0x4f),  # leg wood
}

# 32 x 32, '.' = transparent. Rows 28-31 (bottom edge + legs) match armchair.png.
ART = [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '.....AAAAAAAAAAAAAAAAAAAAAA.....',
    '....AFCCCCCCCCCCCCCCCCCCCCBA....',
    '...ACBBBBBBBBBBBBBBBBBBBBBBDA...',
    '...ABEEEEEEEEEEEEEEEEEEEEEEDA...',
    '...ABEEEEEEEEEEEEEEEEEEEEEEDA...',
    '.AAABEEEEEEEEEEEEEEEEEEEEEEDAAA.',
    'AFCABEEEEEEEEEEEEEEEEEEEEEEDACBA',
    'ACBABEEEEEEEEEEEEEEEEEEEEEEDABDA',
    'ADDABEEEEEEEEEEEEEEEEEEEEEEDAGGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDADDDDDDDDDDDDDDDDDDDDDDDGADGA',
    'AEDABCCCCCCCCCCCCCCCCCCCCCCDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDABEEEEEEEEEEEEEEEEEEEEEEDADGA',
    'AEDADDDDDDDDDDDDDDDDDDDDDDDGADGA',
    'AEDAGGGGGGGGGGGGGGGGGGGGGGGGADGA',
    '.EDAAAAAAAAAAAAAAAAAAAAAAAAAADG.',
    '.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.',
    '...IA......................IA...',
    '...AA......................AA...',
    '...AA......................AA...',
]


def main() -> None:
    assert len(ART) == 32 and all(len(r) == 32 for r in ART), 'art must be 32 x 32'
    img = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    for y, row in enumerate(ART):
        for x, ch in enumerate(row):
            if ch != '.':
                img.putpixel((x, y), C[ch] + (255,))
    img.save(OUT / 'armchair_back.png')
    print('wrote', OUT / 'armchair_back.png')


if __name__ == '__main__':
    main()
