// ─────────────────────────────────────────────────────────────
// ROOM — draws any room from src/data/rooms.ts as part of a house
// seen from above (back wall, angled side walls, wooden frame),
// moves the pal where you click (or with WASD / arrow keys), runs item
// actions and doors, and sends the pal on little chores when it's idle.
// One scene class is reused for every room.
// ─────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import {
  BEAM,
  CHORE_ACT_MS,
  CHORE_FIRST_MS,
  CHORE_GAP_MS,
  FLOOR_Y,
  GRASS_COLOR,
  HARVEST_EFFECTS,
  ROOM_VIEW,
  SIDE_DOOR,
  SIDE_MAT_LEN,
  SIDE_SLOPE,
  SKY_COLOR,
  STAT_INFO,
  STAT_KEYS,
  SWING,
  StatKey,
  TILE,
  WALK_SPEED,
  WALL_H,
  WORLD_ZOOM,
} from '../config';
import { AQUARIUM, CHORES, Effects, ITEMS, ItemDef } from '../data/items';
import type { Outfit } from '../data/outfits';
import { DoorDef, RoomDef, RoomId, ROOMS } from '../data/rooms';
import { FRONT_EDGE } from '../data/wallItems';
import type { MiniGameResult } from '../minigames/MiniGameScene';
import { Facing, Pal } from '../objects/Pal';
import { EV, GameState, PlantNeed } from '../state/GameState';
import { describeEffects, hex } from '../systems/format';
import { Tile, WalkGrid } from '../systems/pathfinding';
import { makeSideWall, sideWidth } from '../systems/sideWalls';

interface PlacedItem {
  id: string;
  def: ItemDef;
  sprite: Phaser.GameObjects.Image;
  useTile: Tile;
  /** Garden plots: saved plot index, the plant on top and its "!" bubble. */
  plot?: number;
  plant?: Phaser.GameObjects.Image;
  alert?: Phaser.GameObjects.Container;
}

const NEED_TEXT: Record<PlantNeed, string> = { water: 'water', trim: 'its damaged leaves trimmed', music: 'a little music' };
const STAGE_TEXT = ['seed', 'sprout', 'young plant', 'plant'];

interface PlacedDoor {
  def: DoorDef;
  target: Tile;
  /** Clickable area (world pixels). */
  zone: Phaser.Geom.Rectangle;
  /** Direction the pal walks to go through it. */
  exitDir: Facing;
  /** Where the pal's feet go when it steps into the doorway. */
  entry: Phaser.Math.Vector2;
}

interface Fish {
  img: Phaser.GameObjects.Image;
  minX: number;
  maxX: number;
  baseY: number;
  speed: number;
  dir: 1 | -1;
}

type Hit =
  | { kind: 'item'; item: PlacedItem }
  | { kind: 'door'; door: PlacedDoor }
  | { kind: 'floor'; tile: Tile };

type MoveKeys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Phaser.Input.Keyboard.Key>;

const NO_CLOTHES: Outfit = { head: null, top: null, bottom: null };

const OPPOSITE: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };
/** Where the pal's feet sit inside a floor tile (px from the tile's top). */
const FEET_IN_TILE = TILE - 6;
/** Keyboard walking: how close the pal's feet may get to the back wall / blocked tiles. */
const WALL_GAP = 8;
const FEET_HALF_W = 9;
const BODY_HALF_W = 10;
/** E / Space uses the closest thing within this many px. */
const REACH = 30;

export class RoomScene extends Phaser.Scene {
  private roomId: RoomId = 'living';
  private fromRoom: RoomId | null = null;
  private def!: RoomDef;
  private grid!: WalkGrid;
  private pal!: Pal;
  private items: PlacedItem[] = [];
  private doors: PlacedDoor[] = [];
  private fish: Fish[] = [];
  private fishAlert: Phaser.GameObjects.Container | null = null;
  private exitArrows: Phaser.GameObjects.Image[] = [];
  private leaving = false;
  /** Per column: how far in front of the wall line the pal's feet must stay (furniture against the wall). */
  private frontLimit: number[] = [];
  private keys: MoveKeys | null = null;
  private keyWalking = false;
  // Idle chores
  private idleMs = 0;
  private nextChoreMs = CHORE_FIRST_MS;
  private choring = false;
  private choreActing = false;
  private choreToken = 0;
  private lastChore: string | null = null;

  constructor() {
    super('Room');
  }

  init(data: { roomId?: RoomId; from?: RoomId }): void {
    this.roomId = data.roomId ?? 'living';
    this.fromRoom = data.from ?? null;
    this.items = [];
    this.doors = [];
    this.fish = [];
    this.fishAlert = null;
    this.exitArrows = [];
    this.leaving = false;
    this.keyWalking = false;
    this.idleMs = 0;
    this.nextChoreMs = CHORE_FIRST_MS;
    this.choring = false;
    this.choreActing = false;
  }

  // ── Room geometry helpers ─────────────────────────────────

  /** Left edge of the floor grid (the side wall + frame are to its left). */
  private get fx(): number {
    return BEAM + sideWidth(this.def.rows);
  }
  private get worldW(): number {
    return this.fx * 2 + this.def.cols * TILE;
  }
  private get floorBottom(): number {
    return FLOOR_Y + this.def.rows * TILE;
  }
  private get worldH(): number {
    return this.floorBottom + BEAM;
  }
  /** Top-left pixel of a floor tile. */
  private tileXY(col: number, row: number): [number, number] {
    return [this.fx + col * TILE, FLOOR_Y + row * TILE];
  }
  /** Where the pal's feet go when standing on a tile. */
  private feetAt = (col: number, row: number) =>
    new Phaser.Math.Vector2(this.fx + col * TILE + TILE / 2, FLOOR_Y + row * TILE + FEET_IN_TILE);

  private themeAt(col: number): string {
    const c = Phaser.Math.Clamp(col, 0, this.def.cols - 1);
    return (this.def.walls.find((w) => c >= w.from && c <= w.to) ?? this.def.walls[0]).theme;
  }

  // ── Create ────────────────────────────────────────────────

  create(): void {
    this.def = ROOMS[this.roomId];
    GameState.room = this.roomId;
    GameState.save();

    const cam = this.cameras.main;
    cam.setViewport(ROOM_VIEW.x, ROOM_VIEW.y, ROOM_VIEW.w, ROOM_VIEW.h);
    cam.setZoom(WORLD_ZOOM);
    cam.centerOn(this.worldW / 2, this.worldH / 2 - 4);
    cam.setBackgroundColor(SKY_COLOR);

    this.grid = new WalkGrid(this.def.cols, this.def.rows);
    this.frontLimit = Array(this.def.cols).fill(WALL_GAP);
    this.buildShell();
    this.buildDecor();
    this.buildDoors();
    this.buildItems();
    this.spawnPal();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as MoveKeys;
      kb.on('keydown-E', this.interact, this);
      kb.on('keydown-SPACE', this.interact, this);
    }

    const onOutfit = () => this.pal.setOutfit(GameState.outfit);
    const onGarden = () => this.refreshPlots();
    GameState.on(EV.OUTFIT, onOutfit);
    GameState.on(EV.GARDEN, onGarden);
    this.refreshPlots();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      GameState.off(EV.OUTFIT, onOutfit);
      GameState.off(EV.GARDEN, onGarden);
      kb?.off('keydown-E', this.interact, this);
      kb?.off('keydown-SPACE', this.interact, this);
      kb?.removeAllKeys(true);
      this.keys = null;
    });

    cam.fadeIn(250, 28, 23, 41);
    GameState.emit(EV.HOVER, null);
  }

  update(_time: number, delta: number): void {
    this.handleKeys(delta);
    this.pal.tick(delta);
    this.updateChores(delta);

    if (!this.pal.busy) {
      const need = GameState.currentNeed();
      this.pal.showBubble(this.choreActing ? 'icon_sparkle' : need ? `icon_${need}` : null);
    }

    for (const f of this.fish) {
      f.img.x += f.dir * f.speed * (delta / 1000);
      if (f.img.x > f.maxX) f.dir = -1;
      if (f.img.x < f.minX) f.dir = 1;
      f.img.setFlipX(f.dir < 0);
      f.img.y = f.baseY + Math.round(Math.sin(this.time.now / 500 + f.speed));
    }
    if (this.fishAlert) {
      this.fishAlert.setVisible(GameState.fishHungry());
      this.fishAlert.y = this.fishAlert.getData('baseY') + Math.round(Math.sin(this.time.now / 250));
    }
    for (const a of this.exitArrows) a.y = a.getData('baseY') + Math.round(Math.sin(this.time.now / 220) * 2);
    for (const it of this.items) {
      if (it.alert?.visible) it.alert.y = it.alert.getData('baseY') + Math.round(Math.sin(this.time.now / 250 + (it.plot ?? 0)));
    }
  }

  // ── The house shell: grass, frame, walls, floor ───────────

  private buildShell(): void {
    const { cols, rows } = this.def;
    const W = this.worldW;

    // Ground outside.
    this.add.rectangle(-1000, this.worldH - 4, W + 2000, 400, GRASS_COLOR).setOrigin(0).setDepth(-30);

    // Floor (a little wider than the grid, so it runs under the slanted side walls).
    for (let c = -2; c < cols + 2; c++) {
      const fc = Phaser.Math.Clamp(c, 0, cols - 1);
      const floor = this.def.floors.find((f) => fc >= f.from && fc <= f.to)!;
      for (let r = 0; r < rows; r++) {
        const [x, y] = this.tileXY(c, r);
        // Trim tiles that would poke out past the house frame.
        const cutL = Math.max(0, BEAM - x);
        const cutR = Math.max(0, x + TILE - (W - BEAM));
        if (cutL + cutR >= TILE) continue;
        const img = this.add.image(x, y, floor.texture).setOrigin(0).setDepth(-10);
        if (cutL || cutR) img.setCrop(cutL, 0, TILE - cutL - cutR, TILE);
      }
    }

    // Back wall (one extra column each side to fill the corners behind the side walls).
    for (let c = -1; c <= cols; c++) {
      const theme = this.themeAt(c);
      const x = this.fx + c * TILE;
      this.add.image(x, BEAM, `wall_${theme}_upper`).setOrigin(0).setDepth(-9);
      this.add.image(x, BEAM + 32, `wall_${theme}_lower`).setOrigin(0).setDepth(-9);
    }

    // Side walls, running from the top corners down to the bottom corners.
    for (const side of ['left', 'right'] as const) {
      const key = makeSideWall(this, `sidewall_${this.roomId}_${side}`, {
        side,
        theme: this.themeAt(side === 'left' ? 0 : cols - 1),
        rows,
        shade: side === 'left' ? 0.86 : 0.93,
        fence: this.def.outdoor,
      });
      const x = side === 'left' ? BEAM : this.fx + cols * TILE;
      this.add.image(x, BEAM, key).setOrigin(0).setDepth(-8);
    }

    // Soft shadow where the back wall meets the floor.
    const g = this.add.graphics().setDepth(-4);
    g.fillStyle(0x2b2340, 0.12);
    g.fillRect(this.fx, FLOOR_Y, cols * TILE, 3);

    // Wooden house frame on top (outside there's no ceiling beam — just sky).
    if (!this.def.outdoor) {
      this.add.tileSprite(0, 0, W, BEAM, 'frame_top').setOrigin(0).setDepth(-6);
      this.add.image(0, 0, 'frame_corner_left').setOrigin(0).setDepth(-5.9);
      this.add.image(W - BEAM, 0, 'frame_corner_right').setOrigin(0).setDepth(-5.9);
    }
    this.add.tileSprite(0, BEAM, BEAM, WALL_H + rows * TILE, 'frame_side_left').setOrigin(0).setDepth(-6);
    this.add.tileSprite(W - BEAM, BEAM, BEAM, WALL_H + rows * TILE, 'frame_side_right').setOrigin(0).setDepth(-6);
    this.add.tileSprite(0, this.floorBottom, W, BEAM, 'frame_bottom').setOrigin(0).setDepth(-6);
  }

  private buildDecor(): void {
    for (const d of this.def.decor) {
      const dx = d.dx ?? 0;
      const dy = d.dy ?? 0;
      if (d.wall) {
        const y = BEAM + (d.wall === 'upper' ? 0 : 32);
        this.add.image(this.fx + d.col * TILE + dx, y + dy, d.texture).setOrigin(0).setDepth(-7);
        continue;
      }
      const row = d.row ?? 0;
      if (d.floor) {
        const [x, y] = this.tileXY(d.col, row);
        this.add.image(x + dx, y + dy, d.texture).setOrigin(0).setDepth(-5);
        continue;
      }
      // Standing decor: its bottom edge sits on the bottom of floor row (row + rows - 1).
      const span = d.rows ?? 1;
      const [x, y] = this.tileXY(d.col, row + span);
      const img = this.add.image(x + dx, y + dy, d.texture).setOrigin(0, 1);
      img.setDepth(img.y);
      const edge = FRONT_EDGE[d.texture];
      if (edge !== undefined) {
        // 2.5D art: its foot is `edge` px in front of the row it starts on. Sort by that,
        // and block only the floor it really covers.
        const foot = img.y - span * TILE + edge;
        img.setDepth(foot);
        if (d.hug) img.x = this.hugX(d.hug, foot - FLOOR_Y, img.width) + dx;
        const c0 = Math.floor((img.x + 4 - this.fx) / TILE);
        const c1 = Math.floor((img.x + img.width - 5 - this.fx) / TILE);
        for (let c = c0; c <= c1; c++) {
          for (let r = row; r < this.def.rows && r * TILE + FEET_IN_TILE <= foot - FLOOR_Y + 2; r++) this.grid.block(c, r);
          if (row === 0) this.raiseFrontLimit(c, foot - FLOOR_Y);
        }
      } else if (d.solid) {
        const tiles = d.blocks ?? Array.from({ length: Math.ceil(img.width / TILE) }, (_, i) => [d.col + i, row] as [number, number]);
        tiles.forEach(([c, r]) => this.grid.block(c, r));
      }
    }
  }

  /** x for a sprite pushed against a side wall, `depth` px in front of the back wall. */
  private hugX(side: 'left' | 'right', depth: number, width: number): number {
    return side === 'right'
      ? Math.round(this.fx + this.def.cols * TILE + depth * SIDE_SLOPE) - width - 1
      : Math.round(this.fx - depth * SIDE_SLOPE) + 1;
  }

  /** Keep the pal's feet in front of furniture that stands against the back wall. */
  private raiseFrontLimit(col: number, edge: number): void {
    if (col >= 0 && col < this.def.cols) this.frontLimit[col] = Math.max(this.frontLimit[col], edge + 6);
  }

  /** Floor rows a wall item covers (the pal's feet would be inside it). Most items cover none. */
  private wallItemRows(edge: number): number[] {
    const rows: number[] = [];
    for (let r = 0; r < this.def.rows && r * TILE + FEET_IN_TILE <= edge + 2; r++) rows.push(r);
    return rows;
  }

  private buildDoors(): void {
    const { cols, rows } = this.def;
    const K = SIDE_SLOPE;
    for (const def of this.def.doors) {
      let target: Tile;
      let zone: Phaser.Geom.Rectangle;
      let exitDir: Facing;
      let entry: Phaser.Math.Vector2;

      if (def.side === 'back') {
        target = [def.at, 0];
        exitDir = 'up';
        const [x] = this.tileXY(def.at, 0);
        this.add.image(x, BEAM, 'door').setOrigin(0).setDepth(-7);
        zone = new Phaser.Geom.Rectangle(x, BEAM, TILE, WALL_H + TILE);
        entry = new Phaser.Math.Vector2(x + TILE / 2, FLOOR_Y - 2);
      } else if (def.side === 'front') {
        target = [def.at, rows - 1];
        exitDir = 'down';
        const [x, y] = this.tileXY(def.at, rows - 1);
        const arrow = this.add.image(x + TILE / 2, this.floorBottom + 6, 'exit_arrow').setDepth(5000);
        arrow.setData('baseY', arrow.y);
        this.exitArrows.push(arrow);
        zone = new Phaser.Geom.Rectangle(x, y, TILE, TILE + BEAM + 8);
        entry = new Phaser.Math.Vector2(x + TILE / 2, this.floorBottom + 14);
      } else {
        // Side door: the front door turned onto the slanted wall, centered on floor row `at`.
        target = def.side === 'left' ? [0, def.at] : [cols - 1, def.at];
        exitDir = def.side;
        const w = SIDE_DOOR.width;
        const depth = w / K; // how much of the wall it covers
        const d0 = def.at * TILE + TILE / 2 - depth / 2; // where the door starts along the wall
        const top = Math.round(FLOOR_Y + d0 - SIDE_DOOR.height);
        const x = Math.round(def.side === 'left' ? this.fx - d0 * K - w : this.fx + cols * TILE + d0 * K);
        this.add.image(x, top, `door_side_${def.side}`).setOrigin(0).setDepth(-7.9);
        const [tx, ty] = this.tileXY(target[0], target[1]);
        zone =
          def.side === 'left'
            ? new Phaser.Geom.Rectangle(x, top, tx + TILE - x, ty + TILE - top)
            : new Phaser.Geom.Rectangle(tx, top, x + w - tx, ty + TILE - top);
        const mid = d0 + depth / 2;
        entry = new Phaser.Math.Vector2(
          def.side === 'left' ? this.fx - mid * K : this.fx + cols * TILE + mid * K,
          FLOOR_Y + mid,
        );
        // Mat on the floor right next to the door, running along the wall.
        const matKey = `door_mat_side_${def.side}`;
        const mw = this.textures.get(matKey).getSourceImage().width;
        const far = mid + SIDE_MAT_LEN / 2; // the mat's front end
        const mx = def.side === 'left' ? this.fx - far * K + 1 : this.fx + cols * TILE + far * K - 1 - mw;
        this.add.image(Math.round(mx), Math.round(FLOOR_Y + mid - SIDE_MAT_LEN / 2 - 1), matKey).setOrigin(0).setDepth(-5);
      }

      if (def.side === 'back' || def.side === 'front') {
        // Mat right at the door (door_mat.png: the mat is rows 12-28 of the sprite).
        const [mx, my] = this.tileXY(target[0], target[1]);
        this.add.image(mx, def.side === 'back' ? FLOOR_Y - 11 : my + 3, 'door_mat').setOrigin(0).setDepth(-5);
      }
      this.doors.push({ def, target, zone, exitDir, entry });
    }
  }

  private buildItems(): void {
    for (const placed of this.def.items) {
      const def = ITEMS[placed.item];
      if (!def) throw new Error(`Room "${this.roomId}" uses unknown item "${placed.item}"`);
      const depthRows = def.blockRows ?? 1;
      const [x, y] = this.tileXY(placed.col, placed.row + depthRows);
      const sprite = this.add.image(x, y, def.texture).setOrigin(0, 1);
      const wTiles = Math.ceil(sprite.width / TILE);
      const centerCol = placed.col + Math.floor((wTiles - 1) / 2);
      const edge = placed.row === 0 ? FRONT_EDGE[def.texture] : undefined;

      let useRow: number;
      if (edge !== undefined) {
        // Stands against the back wall: draw by its front edge, keep the floor in front walkable.
        sprite.setDepth(FLOOR_Y + edge);
        const covered = this.wallItemRows(edge);
        for (let c = 0; c < wTiles; c++) {
          covered.forEach((r) => this.grid.block(placed.col + c, r));
          this.raiseFrontLimit(placed.col + c, edge);
        }
        useRow = covered.length;
      } else {
        for (let r = 0; r < depthRows; r++) {
          for (let c = 0; c < wTiles; c++) this.grid.block(placed.col + c, placed.row + r);
        }
        sprite.setDepth(sprite.y);
        useRow = placed.row + depthRows;
      }

      if (def.frontTexture) {
        // Front layer (shower curtain + glass): drawn over the pal when it steps inside.
        this.add.image(sprite.x, sprite.y, def.frontTexture).setOrigin(0, 1).setDepth(sprite.depth + 0.6);
      }
      const item: PlacedItem = { id: placed.item, def, sprite, useTile: placed.use ?? [centerCol, useRow] };
      this.items.push(item);
      if (def.special === 'aquarium') this.setupAquarium(sprite);
      if (def.special === 'plot') this.setupPlot(item, placed.plot ?? 0);
      if (def.special === 'swing') {
        // Hang it from the top so it can sway.
        sprite.setOrigin(0.5, 0).setPosition(sprite.x + sprite.width / 2, sprite.y - sprite.height);
      }
    }
  }

  private setupPlot(item: PlacedItem, index: number): void {
    const s = item.sprite;
    item.plot = index;
    item.plant = this.add.image(s.x, s.y, 'plant_0').setOrigin(0, 1).setDepth(s.depth + 0.1);
    const bg = this.add.image(0, 0, 'bubble').setOrigin(0.5, 1);
    const icon = this.add.image(0, -9, 'icon_alert').setName('icon');
    item.alert = this.add.container(s.x + 16, s.y - 42, [bg, icon]).setDepth(5000);
    item.alert.setData('baseY', s.y - 42);
  }

  /** Show each plot's plant and its "!" (needs care) or tomato (ready) bubble. */
  private refreshPlots(): void {
    for (const item of this.items) {
      if (item.plot === undefined || !item.plant || !item.alert) continue;
      const p = GameState.plots[item.plot];
      item.plant.setVisible(!!p);
      if (p) item.plant.setTexture(`plant_${Math.min(3, p.stage)}`);
      const icon = !p ? null : p.need ? 'icon_alert' : p.stage >= 3 ? 'icon_harvest' : null;
      item.alert.setVisible(!!icon);
      if (icon) (item.alert.getByName('icon') as Phaser.GameObjects.Image).setTexture(icon);
    }
  }

  private plotHint(item: PlacedItem): string {
    const p = GameState.plots[item.plot ?? 0];
    if (!p) return 'Garden plot — plant a tomato seed';
    if (p.need) return `Tomato ${STAGE_TEXT[p.stage]} — needs ${NEED_TEXT[p.need]}!`;
    if (p.stage >= 3) return `Ripe tomatoes — pick them!  (${describeEffects(HARVEST_EFFECTS)})`;
    return `Tomato ${STAGE_TEXT[p.stage]} — growing… check back when it shows a !`;
  }

  private setupAquarium(tank: Phaser.GameObjects.Image): void {
    // Water sits about 22 px above the wall line (see the art pack's README).
    const left = tank.x;
    const make = (key: string, y: number, speed: number, startX: number) => {
      const img = this.add.image(left + startX, y, key).setDepth(tank.depth + 0.1);
      this.fish.push({ img, minX: left + 10, maxX: left + 53, baseY: y, speed, dir: 1 });
    };
    make('fish_orange', FLOOR_Y - 21, 9, 20);
    make('fish_blue', FLOOR_Y - 18, 6, 40);

    const bg = this.add.image(0, 0, 'bubble').setOrigin(0.5, 1);
    const icon = this.add.image(0, -9, 'icon_fish');
    const baseY = tank.y - tank.height + 6;
    this.fishAlert = this.add.container(left + tank.width / 2, baseY, [bg, icon]).setDepth(5000);
    this.fishAlert.setData('baseY', baseY);
  }

  private spawnPal(): void {
    let tile: Tile = this.def.spawn;
    let enterDoor: PlacedDoor | undefined;
    if (this.fromRoom) {
      enterDoor = this.doors.find((d) => d.def.to === this.fromRoom);
      if (enterDoor) tile = enterDoor.target;
    }
    this.pal = new Pal(this, tile[0], tile[1], this.feetAt);
    this.pal.setOutfit(GameState.outfit);

    if (!enterDoor) {
      this.pal.face('down');
      return;
    }
    // Walk in through the door.
    const inward = OPPOSITE[enterDoor.exitDir];
    const end = this.feetAt(tile[0], tile[1]);
    this.pal.setPosition(enterDoor.entry.x, enterDoor.entry.y);
    this.pal.busy = true;
    this.pal.playWalk(inward);
    this.tweens.add({
      targets: this.pal,
      x: end.x,
      y: end.y,
      duration: 420,
      onComplete: () => {
        this.pal.busy = false;
        this.pal.face(inward);
      },
    });
  }

  // ── Input ─────────────────────────────────────────────────

  private inView(pointer: Phaser.Input.Pointer): boolean {
    const v = ROOM_VIEW;
    return pointer.x >= v.x && pointer.x < v.x + v.w && pointer.y >= v.y && pointer.y < v.y + v.h;
  }

  private hitTest(pointer: Phaser.Input.Pointer): Hit | null {
    if (!this.inView(pointer)) return null;
    const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    const byDepth = [...this.items].sort((a, b) => b.sprite.depth - a.sprite.depth);
    for (const item of byDepth) if (item.sprite.getBounds().contains(wp.x, wp.y)) return { kind: 'item', item };
    for (const door of this.doors) if (door.zone.contains(wp.x, wp.y)) return { kind: 'door', door };

    if (wp.y < FLOOR_Y || wp.y >= this.floorBottom) return null;
    const tile: Tile = [Math.floor((wp.x - this.fx) / TILE), Math.floor((wp.y - FLOOR_Y) / TILE)];
    // The floor also shows under the slanted side walls: clicks there count as the edge column.
    const reach = (wp.y - FLOOR_Y) * SIDE_SLOPE;
    if (tile[0] < 0 && wp.x >= this.fx - reach) tile[0] = 0;
    if (tile[0] >= this.def.cols && wp.x < this.fx + this.def.cols * TILE + reach) tile[0] = this.def.cols - 1;
    if (this.grid.isWalkable(tile[0], tile[1])) return { kind: 'floor', tile };
    return null;
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (GameState.modalOpen) return;
    const hit = this.hitTest(pointer);
    if (hit?.kind === 'item') {
      const d = hit.item.def;
      let text = `${d.name} — ${d.action}`;
      if (d.special === 'plot') {
        text = this.plotHint(hit.item);
      } else if (d.special === 'aquarium') {
        text += GameState.fishHungry() ? ' (the fish are hungry!)' : ' (the fish are full)';
      } else if (d.effects) {
        text += `  (${describeEffects(d.effects)})`;
      }
      GameState.emit(EV.HOVER, text);
      this.input.setDefaultCursor('pointer');
    } else if (hit?.kind === 'door') {
      GameState.emit(EV.HOVER, `Door to the ${ROOMS[hit.door.def.to].name.toLowerCase()}`);
      this.input.setDefaultCursor('pointer');
    } else {
      GameState.emit(EV.HOVER, null);
      this.input.setDefaultCursor('default');
    }
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (GameState.modalOpen || this.leaving) return;
    const hit = this.hitTest(pointer);
    if (!hit) return;
    this.noteInput();
    if (this.pal.busy) {
      GameState.emit(EV.MESSAGE, `${GameState.palName} is busy — one moment!`);
      return;
    }

    if (hit.kind === 'floor') {
      const path = this.grid.findPath(this.palTile(), hit.tile);
      if (path) {
        this.pal.walk(path);
        this.clickMarker(hit.tile);
      }
    } else if (hit.kind === 'item') {
      this.goUse(hit.item);
    } else {
      this.goThroughDoor(hit.door);
    }
  }

  /** The walkable tile at a world point, or null. */
  private tileAt(x: number, y: number): Tile | null {
    const t: Tile = [Math.floor((x - this.fx) / TILE), Math.floor((y - FLOOR_Y) / TILE)];
    return this.grid.isWalkable(t[0], t[1]) ? t : null;
  }

  /** The tile under the pal's feet right now (works mid-walk too). */
  private palTile(): Tile {
    return this.tileAt(this.pal.x, this.pal.y) ?? this.pal.tile;
  }

  /** The player did something: reset the idle timer and stop any chore. */
  private noteInput(): void {
    this.idleMs = 0;
    if (this.choring) {
      this.choreToken++;
      this.endChore();
      if (this.pal.isWalking) this.pal.stop();
    }
  }

  // ── Keyboard: WASD / arrow keys to walk, E or Space to use ──

  private handleKeys(delta: number): void {
    const k = this.keys;
    if (!k) return;
    const vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if ((!vx && !vy) || GameState.modalOpen || this.leaving || this.pal.busy) {
      if (this.keyWalking) {
        this.keyWalking = false;
        this.pal.face(this.pal.facing);
      }
      return;
    }
    this.noteInput();
    const dir: Facing = vx ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
    const step = (WALK_SPEED * delta) / 1000;
    const len = Math.hypot(vx, vy);
    const stuck = !this.canStand(this.pal.x, this.pal.y);
    const ok = (x: number, y: number) => stuck || this.canStand(x, y);
    let { x, y } = this.pal;
    const movedX = vx !== 0 && ok(x + (vx / len) * step, y);
    if (movedX) x += (vx / len) * step;
    const movedY = vy !== 0 && ok(x, y + (vy / len) * step);
    if (movedY) y += (vy / len) * step;

    // Pushing into a door while standing at it walks through.
    const here = this.tileAt(this.pal.x, this.pal.y);
    const blocked = dir === 'left' || dir === 'right' ? !movedX : !movedY;
    const door = this.doors.find((d) => d.exitDir === dir && here && d.target[0] === here[0] && d.target[1] === here[1]);
    if (door && blocked) {
      this.keyWalking = false;
      this.leaveThrough(door);
      return;
    }

    this.keyWalking = true;
    this.pal.keyStep(x, y, dir, movedX || movedY);
    const t = this.tileAt(x, y);
    if (t) this.pal.tile = t;
  }

  /** Can the pal's feet be here? (walkable floor, not inside furniture, inside the room) */
  private canStand(x: number, y: number): boolean {
    const cols = this.def.cols;
    if (x < this.fx + FEET_HALF_W || x > this.fx + cols * TILE - FEET_HALF_W || y > this.floorBottom - 3) return false;
    const c0 = Math.max(0, Math.floor((x - BODY_HALF_W - this.fx) / TILE));
    const c1 = Math.min(cols - 1, Math.floor((x + BODY_HALF_W - this.fx) / TILE));
    for (let c = c0; c <= c1; c++) if (y < FLOOR_Y + this.frontLimit[c]) return false;
    for (const px of [x - FEET_HALF_W, x + FEET_HALF_W]) {
      for (const py of [y - 3, y]) if (!this.tileAt(px, py)) return false;
    }
    return true;
  }

  /** E / Space: use the closest item or door. */
  private interact(): void {
    if (GameState.modalOpen || this.leaving || this.pal.busy) return;
    this.noteInput();
    let best: Hit | null = null;
    let bestDist = REACH;
    const consider = (tile: Tile, hit: Hit) => {
      const p = this.feetAt(tile[0], tile[1]);
      const d = Phaser.Math.Distance.Between(this.pal.x, this.pal.y, p.x, p.y);
      if (d < bestDist) {
        bestDist = d;
        best = hit;
      }
    };
    this.items.forEach((item) => consider(item.useTile, { kind: 'item', item }));
    this.doors.forEach((door) => consider(door.target, { kind: 'door', door }));
    const hit = best as Hit | null;
    if (!hit) GameState.emit(EV.MESSAGE, 'Walk up to something, then press E to use it.');
    else if (hit.kind === 'item') this.goUse(hit.item);
    else if (hit.kind === 'door') this.goThroughDoor(hit.door);
  }

  // ── Idle chores: Pip potters around the room when left alone ──

  private updateChores(delta: number): void {
    const idle =
      !this.pal.busy && !this.pal.isWalking && !this.keyWalking && !this.choring && !this.leaving && !GameState.modalOpen;
    if (!idle) return;
    this.idleMs += delta;
    if (this.idleMs < this.nextChoreMs) return;
    this.idleMs = 0;
    this.nextChoreMs = Phaser.Math.Between(CHORE_GAP_MS[0], CHORE_GAP_MS[1]);
    this.startChore();
  }

  private startChore(): void {
    const options = this.items.filter((i) => CHORES[i.id] && i.id !== this.lastChore);
    if (!options.length) return;
    const item = Phaser.Utils.Array.GetRandom(options) as PlacedItem;
    const path = this.grid.findPath(this.palTile(), item.useTile);
    if (!path) return;
    const token = ++this.choreToken;
    this.choring = true;
    this.lastChore = item.id;
    this.pal.walk(path, () => {
      if (token !== this.choreToken) return;
      this.pal.faceToward(item.sprite.x + item.sprite.width / 2, item.sprite.y - item.sprite.height / 2);
      this.choreActing = true;
      this.pal.working = true;
      this.floatAtPal([{ text: `${CHORES[item.id]}…`, color: '#fff8ee' }]);
      this.time.delayedCall(CHORE_ACT_MS, () => {
        if (token === this.choreToken) this.endChore();
      });
    });
  }

  private endChore(): void {
    this.choring = false;
    this.choreActing = false;
    this.pal.working = false;
  }

  private clickMarker([c, r]: Tile): void {
    const p = this.feetAt(c, r);
    const ring = this.add.ellipse(p.x, p.y, 14, 7).setStrokeStyle(1, 0xfff8ee).setDepth(-4);
    this.tweens.add({ targets: ring, scale: 1.8, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
  }

  // ── Doors ─────────────────────────────────────────────────

  private goThroughDoor(door: PlacedDoor): void {
    if (this.leaving) return;
    const path = this.grid.findPath(this.palTile(), door.target);
    if (!path) return;
    this.pal.walk(path, () => this.leaveThrough(door));
  }

  /** Walk out through the doorway and load the next room (only ever once per room). */
  private leaveThrough(door: PlacedDoor): void {
    if (this.leaving) return;
    this.leaving = true;
    this.endChore();
    this.pal.stop();
    this.pal.busy = true;
    this.pal.showBubble(null);
    this.pal.playWalk(door.exitDir);
    this.tweens.add({ targets: this.pal, x: door.entry.x, y: door.entry.y, duration: 420 });
    const cam = this.cameras.main;
    cam.fadeOut(400, 28, 23, 41);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({ roomId: door.def.to, from: this.roomId });
    });
  }

  // ── Items ─────────────────────────────────────────────────

  private goUse(item: PlacedItem): void {
    if (item.def.redirect) {
      const target = this.items.find((i) => i.id === item.def.redirect);
      if (target) return this.goUse(target);
    }
    const path = this.grid.findPath(this.palTile(), item.useTile);
    if (!path) {
      GameState.emit(EV.MESSAGE, `Can't reach the ${item.def.name.toLowerCase()}.`);
      return;
    }
    this.pal.walk(path, () => this.useItem(item));
  }

  private useItem(item: PlacedItem): void {
    const def = item.def;
    const centerX = item.sprite.x + item.sprite.width / 2;
    this.pal.faceToward(centerX, item.sprite.y - item.sprite.height / 2);

    if (def.comingSoon) {
      GameState.emit(EV.MESSAGE, def.comingSoon);
      this.floatAtPal([{ text: 'Coming soon!', color: '#fff8ee' }]);
      return;
    }
    if (def.special === 'closet') {
      GameState.emit(EV.CLOSET);
      return;
    }
    if (def.special === 'fridge') {
      if (!GameState.openFridge()) GameState.emit(EV.MESSAGE, 'Open the fridge from your pet page on the website.');
      return;
    }
    if (def.special === 'plot') return this.usePlot(item);
    if (def.special === 'swing') return this.useSwing(item);
    if (def.special === 'sky') return this.watchSky(item);
    if (def.minigame) {
      if (def.pose !== 'on' && def.pose !== 'in') {
        this.startMiniGame(def.minigame, { itemName: def.name });
        return;
      }
      // Sit down first (desk chair → diary), open the game, get up when it closes.
      const standX = this.pal.x;
      const standY = this.pal.y;
      this.pal.busy = true;
      this.poseOn(item, () =>
        this.startMiniGame(def.minigame!, { itemName: def.name }, () =>
          this.tweens.add({
            targets: this.pal,
            x: standX,
            y: standY,
            duration: 200,
            onComplete: () => {
              this.pal.busy = false;
              this.pal.forcedDepth = null;
            },
          }),
        ),
      );
      return;
    }

    let effects: Effects = def.effects ?? {};
    let fedFish = false;
    if (def.special === 'aquarium') {
      fedFish = GameState.fishHungry();
      effects = fedFish ? AQUARIUM.feedHungry : AQUARIUM.watchFull;
    }

    this.pal.busy = true;
    this.pal.showBubble(def.icon ?? this.iconFor(effects));

    const standX = this.pal.x;
    const standY = this.pal.y;
    const posed = def.pose === 'on' || def.pose === 'in';
    if (posed) this.poseOn(item);
    const water = def.effect === 'water' ? this.startWater(item) : null;

    this.time.delayedCall(def.durationMs ?? 1500, () => {
      if (fedFish) GameState.feedFish();
      const changed = GameState.apply(effects, item.id);
      this.floatAtPal(this.effectLines(changed));
      if (fedFish) GameState.emit(EV.MESSAGE, 'The fish are fed! They wiggle happily.');
      else if (Object.keys(changed).length === 0) GameState.emit(EV.MESSAGE, 'Already full — that stat is maxed out.');

      if (water) {
        water.stop();
        this.time.delayedCall(800, () => water.destroy());
      }
      if (def.undress) this.pal.setOutfit(GameState.outfit);
      const finish = () => {
        this.pal.busy = false;
        this.pal.forcedDepth = null;
        this.pal.showBubble(null);
      };
      if (posed) {
        this.tweens.add({ targets: this.pal, x: standX, y: standY, duration: 200, onComplete: finish });
      } else {
        finish();
      }
    });
  }

  /** Move the pal onto the item ('on') or into it ('in'), using the item's pose settings. */
  private poseOn(item: PlacedItem, onSeated?: () => void): void {
    const def = item.def;
    // 'on': on top of the item. 'in': between the item's back and its front layer.
    const inside = def.pose === 'in';
    // poseBehind: just under the item (chair seen from the back), so the backrest covers the body.
    this.pal.forcedDepth = item.sprite.depth + (def.poseBehind ? -0.5 : inside ? 0.3 : 1);
    this.pal.face(def.poseFace ?? 'down');
    if (inside) this.pal.showBubble(null);
    this.tweens.add({
      targets: this.pal,
      x: item.sprite.x + (def.poseX ?? item.sprite.width / 2),
      y: item.sprite.y - (def.poseY ?? 8),
      duration: 250,
      onComplete: () => {
        if (def.undress) this.pal.setOutfit(NO_CLOTHES);
        onSeated?.();
      },
    });
  }

  /** Water falling from the shower head, in front of the pal but behind the curtain/glass. */
  private startWater(item: PlacedItem): Phaser.GameObjects.Particles.ParticleEmitter {
    const top = item.sprite.y - item.sprite.height;
    return this.add
      .particles(0, 0, 'water_drop', {
        x: { min: item.sprite.x + 9, max: item.sprite.x + 20 },
        y: top + 12,
        speedY: { min: 80, max: 110 },
        lifespan: 600,
        frequency: 40,
        alpha: { start: 0.9, end: 0.4 },
      })
      .setDepth(item.sprite.depth + 0.45);
  }

  private effectLines(changed: Effects): Array<{ text: string; color: string }> {
    return STAT_KEYS.filter((k) => changed[k]).map((k) => ({
      text: `${changed[k]! > 0 ? '+' : '−'}${Math.abs(changed[k]!)} ${STAT_INFO[k].label}`,
      color: hex(STAT_INFO[k].color),
    }));
  }

  /** Bubble icon for an action: the stat it raises the most. */
  private iconFor(effects: Effects): string {
    let best: StatKey | null = null;
    for (const k of STAT_KEYS) if ((effects[k] ?? 0) > (best ? effects[best] ?? 0 : 0)) best = k;
    return best ? `icon_${best}` : 'icon_dots';
  }

  /** Open a mini game on top of the room (the room pauses until it's done). */
  private startMiniGame(key: string, data: Record<string, unknown> = {}, onDone?: () => void): void {
    if (!this.scene.manager.keys[key]) {
      GameState.emit(EV.MESSAGE, `Mini game "${key}" isn't built yet.`);
      onDone?.();
      return;
    }
    GameState.modalOpen = true;
    GameState.emit(EV.HOVER, null);
    GameState.once(EV.MINIGAME_DONE, (result: MiniGameResult) => {
      GameState.modalOpen = false;
      this.scene.resume();
      onDone?.();
      const changed = GameState.apply(result.effects, key);
      this.floatAtPal(this.effectLines(changed));
      if (result.message) GameState.emit(EV.MESSAGE, result.message);
    });
    this.scene.pause();
    this.scene.launch(key, data);
  }

  // ── Garden ────────────────────────────────────────────────

  /** Plot: plant a seed, take care of the plant (mini game), or pick the tomatoes. */
  private usePlot(item: PlacedItem): void {
    const i = item.plot ?? 0;
    const p = GameState.plots[i];
    const quick = (icon: string, ms: number, done: () => void) => {
      this.pal.busy = true;
      this.pal.showBubble(icon);
      this.time.delayedCall(ms, () => {
        this.pal.busy = false;
        this.pal.showBubble(null);
        done();
      });
    };
    if (!p) {
      quick('icon_seed', 1100, () => {
        GameState.plantSeed(i);
        this.floatAtPal([{ text: 'Planted!', color: '#fff8ee' }]);
        GameState.emit(EV.MESSAGE, 'Planted a tomato seed. It shows a ! when it needs you. (Seeds will come from storage later.)');
      });
      return;
    }
    if (p.need) {
      this.startMiniGame('PlantCare', { itemName: 'Tomato plant', plot: i, need: p.need, stage: p.stage });
      return;
    }
    if (p.stage >= 3) {
      quick('icon_harvest', 1100, () => {
        GameState.harvest(i);
        this.floatAtPal(this.effectLines(GameState.apply(HARVEST_EFFECTS, 'harvest')));
        GameState.emit(EV.MESSAGE, 'Picked a handful of ripe tomatoes! (They will go to storage once the shop is in.)');
      });
      return;
    }
    GameState.emit(EV.MESSAGE, `The tomato ${STAGE_TEXT[p.stage]} is growing — come back when it shows a !`);
  }

  /**
   * Sit on the swing and swing for a bit. Pip faces you, so the swing moves toward you
   * and away (not side to side): in 2.5D that shows as the seat coming down the screen and
   * getting a little bigger, then going back up and getting smaller.
   */
  private useSwing(item: PlacedItem): void {
    const def = item.def;
    const swing = item.sprite; // origin at the top middle (where the ropes hang from)
    const key = swing.texture.key;
    // Cut swing.png into ropes (stretch) and seat (moves), so the ropes can get shorter/longer.
    const tex = this.textures.get(key);
    if (!tex.has('ropes')) {
      tex.add('ropes', 0, 0, 0, swing.width, SWING.seatY);
      tex.add('seat', 0, 0, SWING.seatY, swing.width, swing.height - SWING.seatY);
    }
    const ropes = this.add.image(swing.x, swing.y, key, 'ropes').setOrigin(0.5, 0).setDepth(swing.depth);
    const seat = this.add.image(swing.x, swing.y + SWING.seatY, key, 'seat').setOrigin(0.5, 0).setDepth(swing.depth + 0.5);
    swing.setVisible(false);

    const rope = SWING.seatY;
    /** a = swing angle; > 0 = toward you. Returns where Pip's feet go. */
    const place = (a: number) => {
      const drop = rope * (Math.cos(a) + SWING.toward * Math.sin(a)); // seat below the branch, on screen
      const near = 1 + SWING.grow * Math.sin(a); // closer = a bit bigger
      ropes.setScale(near, drop / rope);
      seat.setPosition(swing.x, swing.y + drop).setScale(near);
      this.pal.setScale(near);
      return { x: swing.x, y: swing.y + drop + 5 };
    };

    const standX = this.pal.x;
    const standY = this.pal.y;
    this.pal.busy = true;
    this.pal.showBubble(null);
    this.pal.face('down');
    this.pal.forcedDepth = swing.depth + 1;
    const start = place(0);
    this.tweens.add({
      targets: this.pal,
      x: start.x,
      y: start.y,
      duration: 250,
      onComplete: () => {
        const ride = { t: 0 };
        this.tweens.add({
          targets: ride,
          t: 1,
          duration: def.durationMs ?? 4000,
          onUpdate: () => {
            // Push off backwards, three big swings, then settle down again.
            const a = -Math.sin(ride.t * Math.PI * 2 * SWING.swings) * SWING.maxAngle * Math.sin(ride.t * Math.PI);
            const p = place(a);
            this.pal.setPosition(p.x, p.y);
          },
          onComplete: () => {
            place(0);
            ropes.destroy();
            seat.destroy();
            swing.setVisible(true);
            this.pal.setScale(1);
            this.floatAtPal(this.effectLines(GameState.apply(def.effects ?? {}, 'swing')));
            GameState.emit(EV.MESSAGE, `Wheee! ${GameState.palName} loves the swing.`);
            this.tweens.add({
              targets: this.pal,
              x: standX,
              y: standY,
              duration: 220,
              onComplete: () => {
                this.pal.forcedDepth = null;
                this.pal.busy = false;
              },
            });
          },
        });
      },
    });
  }

  /** Lie down under the tree and watch the sky (follows the real clock: day, sunset, night). */
  private watchSky(item: PlacedItem): void {
    this.pal.busy = true;
    this.pal.showBubble(null);
    this.pal.lieDown(true);
    this.time.delayedCall(700, () =>
      this.startMiniGame('SkyWatch', { itemName: item.def.name, effects: item.def.effects ?? {} }, () => {
        this.pal.lieDown(false);
        this.pal.busy = false;
      }),
    );
  }

  // ── Floating text ─────────────────────────────────────────

  /** Ask the HUD to show floating text above the pal (in screen coordinates). */
  private floatAtPal(lines: Array<{ text: string; color: string }>): void {
    const cam = this.cameras.main;
    const sx = cam.x + (this.pal.x - cam.worldView.x) * cam.zoom;
    const sy = cam.y + (this.pal.y - 50 - cam.worldView.y) * cam.zoom;
    lines.forEach((line, i) => GameState.emit(EV.FLOAT, { x: sx, y: sy - i * 26, text: line.text, color: line.color, delay: i * 120 }));
  }
}
