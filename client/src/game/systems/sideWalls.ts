// ─────────────────────────────────────────────────────────────
// SIDE WALLS — draws the left/right walls of a room.
//
// We look into each room from the front and a bit above, so each side
// wall runs from the top corner of the room down to the bottom corner:
// its bottom edge (where it meets the floor) moves SIDE_SLOPE px outward
// for every px it comes toward the front. Corners and doors stay upright.
//
// The colors come from the room's own wall sprites (wall_<theme>_upper /
// _lower), so redrawing those also changes the side walls. Doors on side
// walls are separate sprites (door_side_left / door_side_right).
// ─────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { BEAM, FLOOR_Y, SIDE_SLOPE, TILE, WALL_H } from '../config';

type RGB = [number, number, number];

/** RGBA pixels of a loaded texture. */
function pixels(scene: Phaser.Scene, key: string): { data: Uint8ClampedArray; width: number; height: number } {
  const src = scene.textures.get(key).getSourceImage() as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  return { data: ctx.getImageData(0, 0, src.width, src.height).data, width: src.width, height: src.height };
}

/** Most common color of the given rows of a texture (ignores see-through pixels). */
function mainColor(scene: Phaser.Scene, key: string, rows: number[]): RGB {
  const src = pixels(scene, key);
  const data = src.data;
  const counts = new Map<number, number>();
  for (const r of rows) {
    for (let x = 0; x < src.width; x++) {
      const i = (r * src.width + x) * 4;
      if (data[i + 3] < 128) continue;
      const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  let best = 0;
  let bestN = -1;
  counts.forEach((n, k) => {
    if (n > bestN) [best, bestN] = [k, n];
  });
  return [(best >> 16) & 255, (best >> 8) & 255, best & 255];
}

/** How far the side wall reaches out at the front of a room with this many floor rows. */
export const sideWidth = (rows: number) => Math.round(rows * TILE * SIDE_SLOPE);

export interface SideWallOptions {
  side: 'left' | 'right';
  theme: string;
  rows: number;
  /** Darkening (1 = none). Side walls are a little darker than the back wall. */
  shade: number;
  /** Outside: only the lower half (a fence), drawn with the real pattern; open sky above. */
  fence?: boolean;
}

/**
 * Builds a canvas texture for one side wall and returns its key.
 * Size: sideWidth(rows) wide, from the bottom of the top beam to the front of the floor.
 * Draw it at (BEAM, BEAM) for the left wall, or at the floor's right edge for the right wall.
 */
export function makeSideWall(scene: Phaser.Scene, key: string, o: SideWallOptions): string {
  if (scene.textures.exists(key)) scene.textures.remove(key);

  const upper = `wall_${o.theme}_upper`;
  const lower = `wall_${o.theme}_lower`;
  const lowerRows: RGB[] = Array.from({ length: 32 }, (_, r) => mainColor(scene, lower, [r]));
  const upperTop: RGB[] = [0, 1, 2].map((r) => mainColor(scene, upper, [r]));
  const upperMain = mainColor(scene, upper, Array.from({ length: 32 }, (_, r) => r));
  const lowerPx = o.fence ? pixels(scene, lower) : null;

  const w = sideWidth(o.rows);
  const h = WALL_H + o.rows * TILE;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  const img = ctx.createImageData(w, h);

  for (let x = 0; x < w; x++) {
    // How far toward the front this column of wall is (0 = back corner).
    const d = o.side === 'left' ? (w - (x + 0.5)) / SIDE_SLOPE : (x + 0.5) / SIDE_SLOPE;
    const base = FLOOR_Y - BEAM + d; // local y where this column meets the floor
    const corner = o.side === 'left' ? x === w - 1 : x === 0;
    for (let y = 0; y < Math.min(h, Math.floor(base)); y++) {
      const fromFloor = base - 1 - y;
      let c: RGB;
      if (lowerPx) {
        // Fence: the lower wall sprite laid along the wall (pickets get squeezed together).
        if (fromFloor >= 32) continue;
        const tx = Math.floor(d) % lowerPx.width;
        const k = ((31 - Math.floor(fromFloor)) * lowerPx.width + tx) * 4;
        if (lowerPx.data[k + 3] < 128) continue;
        c = [lowerPx.data[k], lowerPx.data[k + 1], lowerPx.data[k + 2]];
        // Squeezed, the dark outlines would turn the fence black: show the hedge there instead.
        if (c[0] + c[1] + c[2] < 160) c = lowerRows[31 - Math.floor(fromFloor)][1] > 150 ? [0x6c, 0xc7, 0x9a] : c;
      } else if (fromFloor < 32) c = lowerRows[31 - Math.floor(fromFloor)];
      else c = y < 3 ? upperTop[y] : upperMain;
      // Darker line on the room's back corner.
      const s = corner && y < FLOOR_Y - BEAM ? o.shade * 0.75 : o.shade;
      const i = (y * w + x) * 4;
      img.data[i] = c[0] * s;
      img.data[i + 1] = c[1] * s;
      img.data[i + 2] = c[2] * s;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return key;
}
