// SKY WATCH — Pip lies under the apple tree and looks up at the sky.
// Not really a game: a calm little cutscene. The sky follows the real clock
// (day clouds, a sunset, or stars at night). Click to get up early.
import Phaser from 'phaser';
import { GameState } from '../state/GameState';
import { SCREEN_H, SCREEN_W, UI } from '../config';
import type { Effects } from '../data/items';
import { MiniGameScene } from './MiniGameScene';

const SHOW_MS = 7000;

type SkyTime = 'day' | 'sunset' | 'night';

const SKY: Record<SkyTime, { top: number; bottom: number; what: string; thoughts: string[] }> = {
  day: {
    top: 0x7fb8e6,
    bottom: 0xd8ecf7,
    what: 'watching the clouds',
    thoughts: ['That cloud looks like a fish!', 'That one looks like a big sock.', 'A bird just waved. Probably.'],
  },
  sunset: {
    top: 0x8a74bb,
    bottom: 0xf8d68c,
    what: 'watching the sunset',
    thoughts: ['The sky is turning pink…', 'Pretty colors. Time to slow down.', 'The sun is going to bed too.'],
  },
  night: {
    top: 0x1c1729,
    bottom: 0x3a3052,
    what: 'counting the stars',
    thoughts: ['…41, 42, 43… wait, where was I?', 'That star is winking at me!', 'The moon looks like a cookie.'],
  },
};

export class SkyWatchScene extends MiniGameScene {
  private effects: Effects = {};
  private done = false;

  constructor() {
    super('SkyWatch');
  }

  init(data: { itemName?: string; effects?: Effects }): void {
    super.init(data);
    this.effects = data?.effects ?? { energy: 15, happiness: 10 };
    this.done = false;
  }

  create(): void {
    const hour = new Date().getHours();
    const time: SkyTime = hour >= 20 || hour < 6 ? 'night' : hour >= 17 || hour < 8 ? 'sunset' : 'day';
    const sky = SKY[time];

    // Gradient sky (top → bottom).
    const g = this.add.graphics();
    const top = Phaser.Display.Color.ValueToColor(sky.top);
    const bottom = Phaser.Display.Color.ValueToColor(sky.bottom);
    const bands = 48;
    for (let i = 0; i < bands; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, bands - 1, i);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, (SCREEN_H / bands) * i, SCREEN_W, SCREEN_H / bands + 1);
    }

    if (time === 'night') this.drawNight();
    else this.drawClouds(time);

    // Looking up from under the tree: leaves around the top corners.
    const leaves = this.add.graphics();
    const clumps: Array<[number, number, number]> = [
      [-20, -30, 170], [140, -60, 130], [260, -90, 110], [SCREEN_W + 20, -30, 170], [SCREEN_W - 150, -60, 130], [SCREEN_W - 280, -95, 105],
    ];
    for (const [x, y, r] of clumps) {
      leaves.fillStyle(0x2b2340, 1).fillCircle(x, y, r + 4);
      leaves.fillStyle(time === 'night' ? 0x2f6b55 : 0x3e9b6e, 1).fillCircle(x, y, r);
      leaves.fillStyle(time === 'night' ? 0x3e9b6e : 0x6cc79a, 1).fillCircle(x - r * 0.25, y - r * 0.2, r * 0.6);
    }
    for (const [x, y] of [[90, 60], [200, 20], [SCREEN_W - 110, 70], [SCREEN_W - 230, 25]]) {
      leaves.fillStyle(0x2b2340, 1).fillCircle(x, y, 13);
      leaves.fillStyle(0xe05a5a, 1).fillCircle(x, y, 10);
      leaves.fillStyle(0xffffff, 1).fillCircle(x - 4, y - 4, 3);
    }

    // Caption.
    const thought = Phaser.Utils.Array.GetRandom(sky.thoughts) as string;
    const box = this.add.graphics();
    box.fillStyle(0x2b2340, 0.85).fillRoundedRect(SCREEN_W / 2 - 330, SCREEN_H - 150, 660, 110, 16);
    this.add.text(SCREEN_W / 2, SCREEN_H - 132, `${GameState.palName} is lying under the apple tree, ${sky.what}…`, {
      fontFamily: UI.font, fontSize: '22px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5, 0);
    this.add.text(SCREEN_W / 2, SCREEN_H - 96, `“${thought}”`, { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
    this.add.text(SCREEN_W / 2, SCREEN_H - 62, 'click to get up', { fontFamily: UI.font, fontSize: '15px', color: UI.textSoft }).setOrigin(0.5, 0);

    this.cameras.main.fadeIn(500, 28, 23, 41);
    this.time.delayedCall(SHOW_MS, () => this.end());
    this.time.delayedCall(1200, () => this.input.once('pointerdown', () => this.end()));
  }

  private drawClouds(time: SkyTime): void {
    const color = time === 'sunset' ? 0xffd9c2 : 0xffffff;
    const shade = time === 'sunset' ? 0xe57fb0 : 0xc7e8f8;
    if (time === 'sunset') {
      const sun = this.add.graphics();
      sun.fillStyle(0xf8d68c, 0.5).fillCircle(SCREEN_W * 0.7, SCREEN_H * 0.62, 90);
      sun.fillStyle(0xf2b84b, 1).fillCircle(SCREEN_W * 0.7, SCREEN_H * 0.62, 62);
    }
    for (let i = 0; i < 6; i++) {
      const c = this.add.graphics();
      const w = Phaser.Math.Between(140, 240);
      const puffs = [[0, 0, w * 0.22], [w * 0.22, -w * 0.12, w * 0.26], [w * 0.48, 0, w * 0.2], [w * 0.3, w * 0.08, w * 0.2]];
      for (const [px, py, r] of puffs) c.fillStyle(shade, 1).fillCircle(px, py + 8, r);
      for (const [px, py, r] of puffs) c.fillStyle(color, 1).fillCircle(px, py, r);
      c.setPosition(Phaser.Math.Between(-100, SCREEN_W), Phaser.Math.Between(150, SCREEN_H - 260));
      this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(40, 90), duration: 7000 });
    }
  }

  private drawNight(): void {
    for (let i = 0; i < 90; i++) {
      const s = this.add.rectangle(Phaser.Math.Between(0, SCREEN_W), Phaser.Math.Between(0, SCREEN_H - 180), 3, 3, 0xfff8ee);
      this.tweens.add({ targets: s, alpha: 0.2, duration: Phaser.Math.Between(600, 1600), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 1200) });
    }
    const moon = this.add.graphics();
    moon.fillStyle(0xfff8ee, 1).fillCircle(SCREEN_W * 0.72, 210, 56);
    moon.fillStyle(0xe6dccb, 1).fillCircle(SCREEN_W * 0.72 + 16, 196, 10).fillCircle(SCREEN_W * 0.72 - 18, 228, 7);
  }

  private end(): void {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(400, 28, 23, 41);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
      this.finish({ effects: this.effects, message: `${GameState.palName} feels calm and rested after watching the sky.` }),
    );
  }
}
