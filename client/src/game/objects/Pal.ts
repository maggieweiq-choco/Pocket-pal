// The pal: the main character (Pip the axolotl).
// Walks where you click (or with the keyboard) with a 4-direction walk animation,
// wears outfits, and shows a thought bubble with what it needs.
import Phaser from 'phaser';
import { WALK_SPEED } from '../config';
import { Outfit, outfitLayers, outfitTexture } from '../data/outfits';
import { GameState } from '../state/GameState';
import type { Tile } from '../systems/pathfinding';

export type Facing = 'down' | 'left' | 'right' | 'up';
/** Row of each direction in pal_walk.png (4 frames per row). */
const ROW: Record<Facing, number> = { down: 0, left: 1, right: 2, up: 3 };

/** The pet's walk sheet (depends on its character, so ask GameState). */
export const palSheet = () => GameState.palSheet;

/** Create the walk animations once (called from BootScene). */
export function createPalAnimations(scene: Phaser.Scene, fps: number): void {
  (Object.keys(ROW) as Facing[]).forEach((dir) => {
    const key = `walk-${dir}`;
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(palSheet(), { start: ROW[dir] * 4, end: ROW[dir] * 4 + 3 }),
      frameRate: fps,
      repeat: -1,
    });
  });
}

export class Pal extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Sprite;
  private clothes: Phaser.GameObjects.Image[] = [];
  private bubble: Phaser.GameObjects.Container;
  private bubbleIcon: Phaser.GameObjects.Image;
  private path: Phaser.Math.Vector2[] = [];
  private onArrive: (() => void) | null = null;
  facing: Facing = 'down';

  /** Tile the pal is standing on (or walking to). */
  tile: Tile;
  /** True while doing an action — clicks are ignored. */
  busy = false;
  /** Set while the pal is on top of furniture (bed, sofa) so it draws in front of it. */
  forcedDepth: number | null = null;
  /** Doing a little idle chore: a busy bounce in place. */
  working = false;
  /** Lying on the ground (watching the sky). */
  private lying = false;

  constructor(
    scene: Phaser.Scene,
    col: number,
    row: number,
    /** Converts a floor tile to the world point where the pal's feet go. */
    private toFeet: (col: number, row: number) => Phaser.Math.Vector2,
  ) {
    const feet = toFeet(col, row);
    super(scene, feet.x, feet.y);
    this.tile = [col, row];

    const shadow = scene.add.image(0, 0, 'shadow').setScale(2);
    this.sprite = scene.add.sprite(0, 0, palSheet(), 0).setOrigin(0.5, 0.92);

    const bubbleBg = scene.add.image(0, 0, 'bubble').setOrigin(0.5, 1);
    this.bubbleIcon = scene.add.image(0, -9, 'icon_hunger');
    this.bubble = scene.add.container(14, -40, [bubbleBg, this.bubbleIcon]).setVisible(false);

    this.add([shadow, this.sprite, this.bubble]);
    scene.add.existing(this);
    this.setDepth(this.y);
  }

  get isWalking(): boolean {
    return this.path.length > 0;
  }

  /** Put on clothes: one layer per worn item, stacked in the right order. */
  setOutfit(outfit: Outfit): void {
    this.clothes.forEach((c) => c.destroy());
    this.clothes = outfitLayers(outfit)
      .filter((id) => this.scene.textures.exists(outfitTexture(id)))
      .map((id) => this.scene.add.image(0, 0, outfitTexture(id), this.sprite.frame.name).setOrigin(0.5, 0.92));
    // Insert right above the pal sprite (below the bubble).
    this.clothes.forEach((c, i) => this.addAt(c, 2 + i));
  }

  /** Walk along a tile path, then call onArrive. */
  walk(tiles: Tile[], onArrive?: () => void): void {
    this.working = false;
    this.path = tiles.map(([c, r]) => this.toFeet(c, r));
    // The first tile is the one the pal is standing in. Head straight for the next one
    // instead of going back to the middle first (that made quick clicks look like
    // walking in place).
    if (this.path.length > 1) {
      this.path.shift();
    } else if (this.path.length && Phaser.Math.Distance.Between(this.x, this.y, this.path[0].x, this.path[0].y) < 1) {
      this.path.shift();
    }
    this.onArrive = onArrive ?? null;
    if (tiles.length) this.tile = tiles[tiles.length - 1];
    if (!this.path.length) this.arrive();
  }

  stop(): void {
    this.path = [];
    this.onArrive = null;
    this.idle();
  }

  /** One frame of keyboard walking: move to (x, y) facing `dir`. Cancels any click path. */
  keyStep(x: number, y: number, dir: Facing, moving: boolean): void {
    this.path = [];
    this.onArrive = null;
    this.working = false;
    this.setPosition(x, y);
    this.facing = dir;
    if (moving) {
      this.sprite.play(`walk-${dir}`, true);
      this.sprite.y = 0;
    } else {
      this.idle();
    }
  }

  /** Lie down on the ground (head to the left), or get back up. */
  lieDown(on: boolean): void {
    this.lying = on;
    this.facing = 'down';
    this.idle();
    this.sprite.setAngle(on ? -90 : 0);
    this.sprite.x = on ? 20 : 0;
    this.sprite.y = 0;
  }

  /** Face a direction (standing still). */
  face(dir: Facing): void {
    this.facing = dir;
    if (!this.isWalking) this.idle();
  }

  /** Turn toward a world point. */
  faceToward(x: number, y: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    this.face(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
  }

  /** Play the walk animation in a direction (used for walking through doors). */
  playWalk(dir: Facing): void {
    this.facing = dir;
    this.sprite.play(`walk-${dir}`, true);
  }

  /** Show a thought bubble with an icon, or hide it with null. */
  showBubble(icon: string | null): void {
    if (!icon) {
      this.bubble.setVisible(false);
      return;
    }
    this.bubbleIcon.setTexture(icon);
    this.bubble.setVisible(true);
  }

  /** Called every frame by the room. */
  tick(deltaMs: number): void {
    if (this.path.length) {
      const target = this.path[0];
      const step = (WALK_SPEED * deltaMs) / 1000;
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      const dir: Facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      this.playWalk(dir);
      if (dist <= step) {
        this.setPosition(target.x, target.y);
        this.path.shift();
        if (!this.path.length) {
          this.idle();
          this.arrive();
        }
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
      this.sprite.y = 0;
    } else if (this.working) {
      // Chore: a quick little bounce.
      this.sprite.y = [0, -1, -2, -1][Math.floor(this.scene.time.now / 90) % 4];
    } else if (this.lying) {
      this.sprite.y = 0;
    } else if (!this.sprite.anims.isPlaying) {
      // Idle: a 1-pixel "breath" every half second.
      this.sprite.y = Math.floor(this.scene.time.now / 500) % 2 === 0 ? 0 : -1;
    }

    // Clothes copy the pal's current frame and bob.
    for (const c of this.clothes) {
      c.setFrame(this.sprite.frame.name);
      c.setPosition(this.sprite.x, this.sprite.y);
      c.setAngle(this.sprite.angle);
    }

    this.bubble.y = -40 + Math.round(Math.sin(this.scene.time.now / 300));
    this.setDepth(this.forcedDepth ?? this.y + 0.5);
  }

  private idle(): void {
    this.sprite.stop();
    this.sprite.setFrame(ROW[this.facing] * 4);
  }

  private arrive(): void {
    const cb = this.onArrive;
    this.onArrive = null;
    cb?.();
  }
}
