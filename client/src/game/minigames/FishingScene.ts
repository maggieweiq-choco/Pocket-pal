// FISHING — like Stardew Valley: hold the mouse button (or Space) to lift the
// green bar, let go and it sinks. Keep the fish inside the bar to fill the
// catch meter. Full meter = caught; empty meter = it got away.
import Phaser from 'phaser';
import { UI } from '../config';
import type { Effects } from '../data/items';
import { GameState } from '../state/GameState';
import { describeEffects } from '../systems/format';
import { MiniGameScene } from './MiniGameScene';

interface FishKind {
  name: string;
  texture: string;
  tint?: number;
  /** How fast it darts (px per second) and how often it picks a new spot (ms). */
  speed: number;
  every: [number, number];
  weight: number;
  reward: Effects;
}

const FISH: FishKind[] = [
  { name: 'Pond minnow', texture: 'fish_blue', speed: 90, every: [700, 1400], weight: 5, reward: { happiness: 12 } },
  { name: 'Orange koi', texture: 'fish_orange', speed: 140, every: [450, 1000], weight: 3, reward: { happiness: 16 } },
  { name: 'Golden carp', texture: 'fish_orange', tint: 0xf8d68c, speed: 200, every: [300, 700], weight: 1, reward: { happiness: 25 } },
];

const BAR_H = 110;
const LIFT = 1000; // px/s² while holding
const GRAVITY = 800; // px/s² when you let go
const FILL = 0.15; // meter per second while the fish is in the bar
const DRAIN = 0.10; // meter per second while it isn't

export class FishingScene extends MiniGameScene {
  private fish!: FishKind;
  private phase: 'wait' | 'reel' | 'done' = 'wait';
  private column!: Phaser.Geom.Rectangle;
  private barY = 0;
  private barV = 0;
  private fishY = 0;
  private fishTarget = 0;
  private nextMove = 0;
  private progress = 0.35;
  private holding = false;
  private bar!: Phaser.GameObjects.Rectangle;
  private fishImg!: Phaser.GameObjects.Image;
  private meter!: Phaser.GameObjects.Rectangle;
  private meterBox!: Phaser.Geom.Rectangle;
  private status!: Phaser.GameObjects.Text;
  private space?: Phaser.Input.Keyboard.Key;

  constructor() {
    super('Fishing');
  }

  create(): void {
    this.phase = 'wait';
    this.progress = 0.35;
    this.barV = 0;
    this.holding = false;
    const total = FISH.reduce((s, f) => s + f.weight, 0);
    let roll = Math.random() * total;
    this.fish = FISH.find((f) => (roll -= f.weight) < 0) ?? FISH[0];

    const area = this.makePanel('Fishing', 'Hold the mouse button (or Space) to lift the green bar. Keep the fish inside it!');

    // Water column.
    const colW = 70;
    this.column = new Phaser.Geom.Rectangle(area.centerX - colW / 2 - 30, area.y + 8, colW, area.height - 24);
    const g = this.add.graphics();
    g.fillStyle(0x2b2340, 1).fillRoundedRect(this.column.x - 6, this.column.y - 6, colW + 12, this.column.height + 12, 12);
    g.fillStyle(0x4a7fb5, 1).fillRect(this.column.x, this.column.y, colW, this.column.height);
    g.fillStyle(0x6fb7e9, 1).fillRect(this.column.x + 6, this.column.y, colW - 12, this.column.height);
    for (let y = this.column.y + 20; y < this.column.bottom; y += 46) g.fillStyle(0x9fd3f0, 1).fillRect(this.column.x + 14, y, 18, 2);

    this.barY = this.column.bottom - BAR_H;
    this.bar = this.add.rectangle(this.column.x + 3, this.barY, colW - 6, BAR_H, 0x6cc79a, 0.75).setOrigin(0).setStrokeStyle(3, 0x3e9b6e);

    this.fishY = this.column.centerY;
    this.fishTarget = this.fishY;
    this.fishImg = this.add.image(this.column.centerX, this.fishY, this.fish.texture).setScale(3).setVisible(false);
    if (this.fish.tint) this.fishImg.setTint(this.fish.tint);

    // Catch meter.
    this.meterBox = new Phaser.Geom.Rectangle(this.column.right + 26, this.column.y, 22, this.column.height);
    g.fillStyle(0x2b2340, 1).fillRoundedRect(this.meterBox.x - 4, this.meterBox.y - 4, 30, this.meterBox.height + 8, 8);
    g.fillStyle(0x3a3052, 1).fillRect(this.meterBox.x, this.meterBox.y, 22, this.meterBox.height);
    this.meter = this.add.rectangle(this.meterBox.x, this.meterBox.bottom, 22, 0, 0xf2b84b).setOrigin(0);

    this.status = this.add.text(area.right - 150, area.centerY, 'Casting…\nwaiting for a bite', {
      fontFamily: UI.font, fontSize: '22px', fontStyle: 'bold', color: UI.text, align: 'center',
    }).setOrigin(0.5);

    this.input.on('pointerdown', () => (this.holding = true));
    this.input.on('pointerup', () => (this.holding = false));
    this.space = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Wait for a bite, then "!" and start reeling.
    this.time.delayedCall(Phaser.Math.Between(1200, 2400), () => {
      this.status.setText('!').setFontSize(64).setColor('#f2b84b');
      this.time.delayedCall(500, () => {
        this.status.setText(`${this.fish.name}!`).setFontSize(22).setColor(UI.text);
        this.fishImg.setVisible(true);
        this.phase = 'reel';
      });
    });
  }

  update(time: number, delta: number): void {
    if (this.phase !== 'reel') return;
    const dt = delta / 1000;
    const holding = this.holding || !!this.space?.isDown;

    // Player bar: lift while holding, sink otherwise, bounce softly on the bottom.
    this.barV += (holding ? -LIFT : GRAVITY) * dt;
    this.barY += this.barV * dt;
    const minY = this.column.y;
    const maxY = this.column.bottom - BAR_H;
    if (this.barY < minY) {
      this.barY = minY;
      this.barV = 0;
    }
    if (this.barY > maxY) {
      this.barY = maxY;
      this.barV = -this.barV * 0.35;
    }
    this.bar.y = this.barY;

    // Fish: darts toward a new random spot every so often.
    if (time > this.nextMove) {
      this.fishTarget = Phaser.Math.Between(this.column.y + 16, this.column.bottom - 16);
      this.nextMove = time + Phaser.Math.Between(...this.fish.every);
    }
    const step = this.fish.speed * dt;
    this.fishY += Phaser.Math.Clamp(this.fishTarget - this.fishY, -step, step);
    this.fishImg.y = this.fishY + Math.sin(time / 90) * 2;
    this.fishImg.setFlipX(Math.sin(time / 400) > 0);

    // Catch meter.
    const inside = this.fishY >= this.barY && this.fishY <= this.barY + BAR_H;
    this.bar.setFillStyle(inside ? 0x6cc79a : 0x9ee0bf, 0.75);
    this.progress = Phaser.Math.Clamp(this.progress + (inside ? FILL : -DRAIN) * dt, 0, 1);
    // Grows up from the bottom of the box.
    this.meter.height = this.meterBox.height * this.progress;
    this.meter.y = this.meterBox.bottom - this.meter.height;
    this.meter.setFillStyle(this.progress > 0.66 ? 0x6cc79a : this.progress > 0.33 ? 0xf2b84b : 0xe05a5a);

    if (this.progress >= 1) this.end(true);
    else if (this.progress <= 0) this.end(false);
  }

  private end(caught: boolean): void {
    this.phase = 'done';
    this.status.setVisible(false);
    this.input.off('pointerdown');
    this.input.off('pointerup');
    const effects: Effects = caught ? { ...this.fish.reward, energy: -4 } : { happiness: 2 };
    if (caught) GameState.addFish();

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const card = this.add.graphics();
    card.fillStyle(0x2b2340, 0.95).fillRoundedRect(cx - 280, cy - 110, 560, 250, 16);
    if (caught) {
      const img = this.add.image(cx, cy - 66, this.fish.texture).setScale(4);
      if (this.fish.tint) img.setTint(this.fish.tint);
    }
    const a = /^[aeiou]/i.test(this.fish.name) ? 'an' : 'a';
    this.add.text(cx, cy - 34, caught ? `You caught ${a} ${this.fish.name}!` : 'It got away…', {
      fontFamily: UI.font, fontSize: '28px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5, 0);
    this.add.text(cx, cy + 8, caught ? 'It swims back into the pond for now (storage comes later).' : 'Fish are slippery. Try again!', {
      fontFamily: UI.font, fontSize: '17px', color: UI.textSoft,
    }).setOrigin(0.5, 0);
    this.add.text(cx, cy + 36, describeEffects(effects), { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
    this.button(cx, cy + 96, 'Done', () =>
      this.finish({ effects, message: caught ? `Caught ${a} ${this.fish.name}!` : 'The fish got away this time.' }),
    );
  }
}
