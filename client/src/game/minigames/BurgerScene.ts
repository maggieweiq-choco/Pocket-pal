// BURGER — cook a burger on the stove.
// The patty sizzles in the pan while the cooking bar fills up.
// Press FLIP (or Space) while the bar is in the green part. The burger goes
// onto the "Done" plate and Pip eats it. Flip too early (raw) or too late
// (burnt) and Pip's hunger goes down a little. Tuning: BURGER in src/config.ts.
import Phaser from 'phaser';
import { BURGER, UI } from '../config';
import type { Effects } from '../data/items';
import { outfitLayers, outfitTexture } from '../data/outfits';
import { palSheet } from '../objects/Pal';
import { GameState } from '../state/GameState';
import { describeEffects } from '../systems/format';
import { MiniGameScene } from './MiniGameScene';

type Grade = 'raw' | 'perfect' | 'burnt';

const RAW = 0xf0a0a0;
const BUN = 0xe8a95c;
const BUN_TOP = 0xf0b868;
const LETTUCE = 0x7cc86a;
const OUTLINE = 0x2b2340;
const RED = 0xe05a5a;
const GREEN = 0x6cc79a;
const DARK = 0x4a4040;
/** Patty color along the bar: raw pink → golden brown → dark brown → burnt. */
const COOK_STOPS: Array<[number, number]> = [
  [0, RAW],
  [BURGER.perfectFrom, 0xb0703f],
  [BURGER.perfectTo, 0x7a4a2c],
  [1, 0x2e2420],
];

const PIP_SCALE = 2.5;

function lerpColor(a: number, b: number, t: number): number {
  const ch = (c: number, s: number) => (c >> s) & 0xff;
  const mix = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) << s;
  return mix(16) | mix(8) | mix(0);
}

function cookColor(p: number): number {
  for (let i = 1; i < COOK_STOPS.length; i++) {
    const [p1, c1] = COOK_STOPS[i];
    const [p0, c0] = COOK_STOPS[i - 1];
    if (p <= p1) return lerpColor(c0, c1, (p - p0) / (p1 - p0));
  }
  return COOK_STOPS[COOK_STOPS.length - 1][1];
}

export class BurgerScene extends MiniGameScene {
  private phase: 'cook' | 'serve' | 'over' = 'cook';
  private progress = 0;
  private grade: Grade = 'perfect';
  private patty!: Phaser.GameObjects.Ellipse;
  private bar!: Phaser.Geom.Rectangle;
  private fill!: Phaser.GameObjects.Rectangle;
  private status!: Phaser.GameObjects.Text;
  private flipParts: Array<Phaser.GameObjects.Graphics | Phaser.GameObjects.Text> = [];
  private flipZone!: Phaser.GameObjects.Zone;
  private sizzle?: Phaser.Time.TimerEvent;
  private plate!: Phaser.Math.Vector2;
  private burger!: Phaser.GameObjects.Container;
  private pip!: Phaser.GameObjects.Container;

  constructor() {
    super('Burger'); // ← the stove's  minigame: 'Burger'
  }

  create(): void {
    this.phase = 'cook';
    this.progress = 0;
    this.flipParts = [];
    const area = this.makePanel('Cook a burger!', 'Watch the bar. Press FLIP (or Space) when it reaches the green part.');

    this.status = this.add.text(area.x + 190, area.y + 2, 'Sizzle sizzle…', {
      fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5, 0);

    this.drawStove(area.x + 190, area.y + 150);
    this.drawBar(area);
    this.makeFlipButton(area.x + 190, area.y + 352);
    this.drawDoneArea(area);

    this.sizzle = this.time.addEvent({ delay: 110, loop: true, callback: () => this.puff() });
    this.input.keyboard?.on('keydown-SPACE', () => this.flip());
  }

  update(_time: number, delta: number): void {
    if (this.phase !== 'cook') return;
    this.progress = Math.min(1, this.progress + delta / BURGER.cookMs);
    const p = this.progress;

    this.fill.width = this.bar.width * p;
    this.fill.setFillStyle(p < BURGER.perfectFrom ? RED : p <= BURGER.perfectTo ? GREEN : DARK);
    // The top browns a little as the bottom cooks.
    this.patty.setFillStyle(lerpColor(RAW, cookColor(p), 0.35));

    if (p >= 1) this.flip(); // left it too long: it burns
  }

  // ── Drawing ───────────────────────────────────────────────

  private drawStove(x: number, y: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x3a3052, 1).fillRoundedRect(x - 180, y - 120, 360, 240, 14);
    g.lineStyle(4, RED, 0.5).strokeCircle(x, y, 104); // burner glow
    g.fillStyle(0x8e5c3a, 1).fillRoundedRect(x + 86, y - 11, 88, 22, 8); // handle
    g.fillStyle(0x23202b, 1).fillCircle(x, y, 96);
    g.fillStyle(0x4a4658, 1).fillCircle(x, y, 90);
    g.fillStyle(0x34313f, 1).fillCircle(x, y, 78);
    this.patty = this.add.ellipse(x, y, 120, 84, RAW).setStrokeStyle(4, OUTLINE);
  }

  private drawBar(area: Phaser.Geom.Rectangle): void {
    const bar = (this.bar = new Phaser.Geom.Rectangle(area.x + 30, area.y + 286, 320, 24));
    const xAt = (p: number) => bar.x + bar.width * p;
    const g = this.add.graphics();
    g.fillStyle(0x1c1729, 1).fillRoundedRect(bar.x - 4, bar.y - 4, bar.width + 8, bar.height + 8, 8);
    const zones: Array<[number, number, number, string]> = [
      [0, BURGER.perfectFrom, RED, 'Raw'],
      [BURGER.perfectFrom, BURGER.perfectTo, GREEN, 'Just right'],
      [BURGER.perfectTo, 1, DARK, 'Burnt'],
    ];
    for (const [from, to, color, label] of zones) {
      g.fillStyle(color, 0.3).fillRect(xAt(from), bar.y, xAt(to) - xAt(from), bar.height);
      this.add.text((xAt(from) + xAt(to)) / 2, bar.bottom + 6, label, {
        fontFamily: UI.font, fontSize: '14px', color: UI.textSoft,
      }).setOrigin(0.5, 0);
    }
    this.fill = this.add.rectangle(bar.x, bar.y, 0, bar.height, RED).setOrigin(0);
    // White frame around the green part so the target is easy to see.
    this.add.graphics().lineStyle(2, 0xfff8ee, 1)
      .strokeRect(xAt(BURGER.perfectFrom), bar.y - 2, xAt(BURGER.perfectTo) - xAt(BURGER.perfectFrom), bar.height + 4);
  }

  private makeFlipButton(cx: number, cy: number): void {
    const w = 200;
    const h = 56;
    const g = this.add.graphics();
    const draw = (hover: boolean) => {
      g.clear();
      g.fillStyle(0x9e3434, 1).fillRoundedRect(cx - w / 2, cy - h / 2 + 5, w, h, 14);
      g.fillStyle(hover ? 0xf07272 : RED, 1).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 14);
    };
    draw(false);
    const label = this.add.text(cx, cy, 'FLIP', {
      fontFamily: UI.font, fontSize: '28px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5);
    this.flipZone = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    this.flipZone.on('pointerover', () => draw(true));
    this.flipZone.on('pointerout', () => draw(false));
    this.flipZone.on('pointerdown', () => this.flip());
    this.flipParts = [g, label];
  }

  private drawDoneArea(area: Phaser.Geom.Rectangle): void {
    const box = new Phaser.Geom.Rectangle(area.x + 400, area.y + 30, 300, 330);
    const g = this.add.graphics();
    g.fillStyle(0x3a3052, 1).fillRoundedRect(box.x, box.y, box.width, box.height, 14);
    this.add.text(box.x + 100, box.y + 14, 'Done', {
      fontFamily: UI.font, fontSize: '24px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5, 0);

    // Plate with the bottom bun waiting.
    this.plate = new Phaser.Math.Vector2(box.x + 100, box.bottom - 70);
    g.fillStyle(0xd9cfe8, 1).fillEllipse(this.plate.x, this.plate.y + 4, 180, 38);
    g.fillStyle(0xfff8ee, 1).fillEllipse(this.plate.x, this.plate.y, 170, 32);
    this.burger = this.add.container(this.plate.x, this.plate.y);
    const bottomBun = this.add.graphics();
    bottomBun.fillStyle(OUTLINE, 1).fillRoundedRect(-67, -28, 134, 24, { tl: 5, tr: 5, bl: 11, br: 11 });
    bottomBun.fillStyle(BUN, 1).fillRoundedRect(-64, -26, 128, 20, { tl: 4, tr: 4, bl: 10, br: 10 });
    this.burger.add(bottomBun);

    // Pip waits next to the plate.
    const feetY = box.bottom - 24;
    const layers = [palSheet(), ...outfitLayers(GameState.outfit).map(outfitTexture).filter((k) => this.textures.exists(k))];
    this.pip = this.add.container(box.x + 235, feetY, layers.map((k) => this.add.image(0, 0, k, 0).setOrigin(0.5, 0.92)));
    this.pip.setScale(PIP_SCALE);
    this.tweens.add({ targets: this.pip, scaleY: PIP_SCALE * 1.03, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  /** A pop of grease over the patty, or smoke once it starts to burn. */
  private puff(): void {
    if (this.phase !== 'cook') return;
    const smoke = this.progress > BURGER.perfectTo;
    const x = this.patty.x + Phaser.Math.Between(-52, 52);
    const y = this.patty.y + Phaser.Math.Between(-30, 30);
    const dot = smoke
      ? this.add.circle(x, y, Phaser.Math.Between(6, 11), 0x6a6470, 0.7)
      : this.add.circle(x, y, Phaser.Math.Between(2, 3), 0xfff8ee, 0.9);
    this.tweens.add({
      targets: dot,
      y: y - (smoke ? 60 : 22),
      alpha: 0,
      scale: smoke ? 1.6 : 1,
      duration: smoke ? 900 : 380,
      onComplete: () => dot.destroy(),
    });
  }

  // ── Flip → serve → eat ────────────────────────────────────

  private flip(): void {
    if (this.phase !== 'cook') return;
    this.phase = 'serve';
    const p = this.progress;
    this.grade = p < BURGER.perfectFrom ? 'raw' : p <= BURGER.perfectTo ? 'perfect' : 'burnt';
    this.sizzle?.remove();
    this.flipZone.disableInteractive();
    this.flipParts.forEach((o) => o.setAlpha(0.35));
    this.input.setDefaultCursor('default');

    const say = { perfect: 'Perfect flip!', raw: 'Too early! It is still raw.', burnt: 'Oh no, it burnt!' };
    this.status.setText(say[this.grade]).setColor(this.grade === 'perfect' ? '#6cc79a' : '#f07a4f');

    // Toss it up, turn it over, and show the cooked side.
    const cooked = cookColor(p);
    const startY = this.patty.y;
    this.tweens.add({ targets: this.patty, y: startY - 70, duration: 260, yoyo: true, ease: 'Sine.Out' });
    this.tweens.add({
      targets: this.patty,
      scaleY: 0,
      duration: 130,
      onComplete: () => {
        this.patty.setFillStyle(cooked);
        this.tweens.add({ targets: this.patty, scaleY: 1, duration: 130, onComplete: () => this.time.delayedCall(450, () => this.serve(cooked)) });
      },
    });
  }

  /** Slide the patty onto the bun on the Done plate, then add lettuce and the top bun. */
  private serve(cooked: number): void {
    this.status.setText('Into the bun it goes!').setColor(UI.text);
    this.tweens.add({
      targets: this.patty,
      x: this.plate.x,
      y: this.plate.y - 34,
      scaleX: 1.1,
      scaleY: 0.26, // flat: seen from the side, like the bun
      duration: 500,
      ease: 'Sine.InOut',
      onComplete: () => {
        this.patty.destroy();
        const mid = this.add.graphics();
        mid.fillStyle(OUTLINE, 1).fillRoundedRect(-69, -48, 138, 24, 9);
        mid.fillStyle(cooked, 1).fillRoundedRect(-66, -46, 132, 20, 8);
        mid.fillStyle(LETTUCE, 1).fillRoundedRect(-70, -52, 140, 8, 4);
        const top = this.add.graphics();
        top.fillStyle(OUTLINE, 1).fillRoundedRect(-67, -97, 134, 48, { tl: 42, tr: 42, bl: 5, br: 5 });
        top.fillStyle(BUN_TOP, 1).fillRoundedRect(-64, -95, 128, 44, { tl: 40, tr: 40, bl: 4, br: 4 });
        top.fillStyle(0xfff8ee, 1);
        for (const [sx, sy] of [[-30, -80], [-6, -86], [20, -79], [38, -68], [-44, -66], [6, -68]]) top.fillEllipse(sx, sy, 7, 4);
        top.y = -90;
        top.alpha = 0;
        this.burger.add([mid, top]);
        this.tweens.add({
          targets: top,
          y: 0,
          alpha: 1,
          duration: 320,
          ease: 'Bounce.Out',
          onComplete: () => this.time.delayedCall(500, () => this.eat()),
        });
      },
    });
  }

  /** The burger flies to Pip, who eats it in three bites. */
  private eat(): void {
    this.status.setText('Time to eat!');
    const mouthX = this.pip.x - 6;
    const mouthY = this.pip.y - 50;
    this.burger.setDepth(10);
    this.tweens.add({
      targets: this.burger,
      x: mouthX,
      y: mouthY + 22,
      scale: 0.5,
      duration: 450,
      ease: 'Sine.InOut',
      onComplete: () => this.bite(3, mouthX, mouthY),
    });
  }

  private bite(left: number, x: number, y: number): void {
    if (left === 0) {
      this.burger.destroy();
      if (this.grade !== 'perfect') {
        this.tweens.add({ targets: this.pip, x: this.pip.x + 4, duration: 50, yoyo: true, repeat: 5 });
        this.floatWord('Yuck!', x, y - 40, '#f07a4f');
      } else {
        this.floatWord('Yum!', x, y - 40, '#6cc79a');
      }
      this.time.delayedCall(900, () => this.showResult());
      return;
    }
    this.time.delayedCall(420, () => {
      this.tweens.add({ targets: this.burger, scale: this.burger.scale * 0.68, duration: 120 });
      this.floatWord('Nom!', x + 40, y - 10, UI.text);
      for (let i = 0; i < 4; i++) {
        const crumb = this.add.circle(x + Phaser.Math.Between(-16, 16), y + 10, 3, BUN).setDepth(11);
        this.tweens.add({ targets: crumb, y: crumb.y + Phaser.Math.Between(30, 50), alpha: 0, duration: 500, onComplete: () => crumb.destroy() });
      }
      this.bite(left - 1, x, y);
    });
  }

  private floatWord(word: string, x: number, y: number, color: string): void {
    const t = this.add.text(x, y, word, { fontFamily: UI.font, fontSize: '22px', fontStyle: 'bold', color }).setOrigin(0.5).setDepth(12);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  private showResult(): void {
    this.phase = 'over';
    const effects: Effects = this.grade === 'perfect' ? { ...BURGER.good } : { ...BURGER.bad };
    const title = { perfect: 'Yum! A perfect burger!', raw: 'Too raw…', burnt: 'Burnt…' }[this.grade];
    const line = this.grade === 'perfect' ? `${GameState.palName} loved it.` : `${GameState.palName} ate it anyway. Now ${GameState.palName} feels a bit sick.`;
    const message = {
      perfect: `${GameState.palName} ate a perfect burger!`,
      raw: `The burger was raw. ${GameState.palName} feels a bit sick.`,
      burnt: `The burger was burnt. ${GameState.palName} feels a bit sick.`,
    }[this.grade];

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    this.add.graphics().fillStyle(0x2b2340, 0.95).fillRoundedRect(cx - 260, cy - 100, 520, 230, 16);
    this.add.text(cx, cy - 70, title, { fontFamily: UI.font, fontSize: '28px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    this.add.text(cx, cy - 26, line, { fontFamily: UI.font, fontSize: '18px', color: UI.textSoft }).setOrigin(0.5, 0);
    this.add.text(cx, cy + 6, describeEffects(effects), { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
    this.button(cx, cy + 80, 'Done', () => this.finish({ effects, message }));
  }
}
