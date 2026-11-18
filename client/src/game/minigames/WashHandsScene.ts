// WASH HANDS — at the bathroom sink.
// Pip's hands have brown spots: the lower Pip's hygiene, the more spots.
// 1. Pick up the soap and rub each spot until it turns into foam.
// 2. Pick up the water and rinse the foam off.
// All clean = done. Dirtier hands give a bigger hygiene reward. Tuning: WASH_HANDS in src/config.ts.
import Phaser from 'phaser';
import { CHARACTERS, UI, WASH_HANDS } from '../config';
import type { Effects } from '../data/items';
import { GameState } from '../state/GameState';
import { describeEffects } from '../systems/format';
import { MiniGameScene } from './MiniGameScene';

type Tool = 'soap' | 'water';

interface Spot {
  x: number;
  y: number;
  r: number;
  state: 'dirty' | 'foamy' | 'clean';
  /** Soap: px rubbed. Water: ms rinsed. */
  progress: number;
  dirt: Phaser.GameObjects.Container;
  foam: Phaser.GameObjects.Container;
}

const OUTLINE = 0x2b2340;
const DIRT = [0x8a5a34, 0x6e4426, 0x9c6a3e];
const SOAP = 0xf7c6d9;
const WATER = 0x6fb7e9;
/** How close (px) the tool must be to a spot's edge to work on it. */
const REACH = 16;

export class WashHandsScene extends MiniGameScene {
  private spots: Spot[] = [];
  private tool: Tool | null = null;
  private carried!: Record<Tool, Phaser.GameObjects.Container>;
  private cards!: Record<Tool, Phaser.GameObjects.Graphics>;
  private cardBox!: Record<Tool, Phaser.Geom.Rectangle>;
  private status!: Phaser.GameObjects.Text;
  private counter!: Phaser.GameObjects.Text;
  private last = new Phaser.Math.Vector2();
  private over = false;
  private nagAt = 0;

  constructor() {
    super('WashHands'); // ← the bathroom sink's  minigame: 'WashHands'
  }

  create(): void {
    this.spots = [];
    this.tool = null;
    this.over = false;
    this.nagAt = 0;
    const area = this.makePanel('Wash your hands!', 'Scrub the brown spots with soap. Then rinse the foam off with water.');

    this.status = this.add.text(area.x + 270, area.y, 'Pick up the soap.', {
      fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: UI.text,
    }).setOrigin(0.5, 0);

    // Sink basin.
    const basin = new Phaser.Geom.Rectangle(area.x + 30, area.y + 34, 480, 320);
    const g = this.add.graphics();
    g.fillStyle(0xd9cfe8, 1).fillRoundedRect(basin.x, basin.y, basin.width, basin.height, 26);
    g.fillStyle(0xeef3f8, 1).fillRoundedRect(basin.x + 10, basin.y + 10, basin.width - 20, basin.height - 20, 20);
    g.fillStyle(0xbfd3e3, 1).fillEllipse(basin.centerX, basin.bottom - 64, 50, 16); // drain
    g.fillStyle(0x9aaebf, 1).fillEllipse(basin.centerX, basin.bottom - 64, 32, 9);

    const hands = [
      this.drawHand(basin.centerX - 118, basin.y + 150, -1, basin.bottom),
      this.drawHand(basin.centerX + 118, basin.y + 150, 1, basin.bottom),
    ];
    // Front rim of the sink, over the arms: they reach in from below.
    const rim = this.add.graphics();
    rim.fillStyle(0xd9cfe8, 1).fillRoundedRect(basin.x, basin.bottom - 26, basin.width, 26, { tl: 0, tr: 0, bl: 26, br: 26 });
    rim.fillStyle(0xeef3f8, 1).fillRect(basin.x + 18, basin.bottom - 26, basin.width - 36, 4);

    // More spots when hygiene is low, spread out over both hands.
    const dirty = 1 - GameState.stats.hygiene / 100;
    const count = Math.round(WASH_HANDS.minSpots + dirty * (WASH_HANDS.maxSpots - WASH_HANDS.minSpots));
    for (let i = 0; i < count; i++) this.addSpot(hands[i % 2]);

    this.counter = this.add.text(basin.x + 16, basin.bottom + 8, '', {
      fontFamily: UI.font, fontSize: '16px', color: UI.textSoft,
    });
    this.updateCounter();

    // Tools on the right.
    this.cards = {} as Record<Tool, Phaser.GameObjects.Graphics>;
    this.cardBox = {} as Record<Tool, Phaser.Geom.Rectangle>;
    this.carried = { soap: this.soapIcon(), water: this.waterIcon() };
    this.makeToolCard('soap', 'Soap', area.right - 90, area.y + 110);
    this.makeToolCard('water', 'Water', area.right - 90, area.y + 260);
    for (const t of ['soap', 'water'] as Tool[]) this.carried[t].setDepth(50).setVisible(false);
  }

  update(_time: number, delta: number): void {
    if (this.over) return;
    const p = this.input.activePointer;
    const tool = this.tool;
    if (tool) this.carried[tool].setPosition(p.x, p.y);

    const moved = Phaser.Math.Distance.Between(this.last.x, this.last.y, p.x, p.y);
    this.last.set(p.x, p.y);
    if (!tool || !p.isDown) return;

    if (tool === 'water' && Math.random() < 0.6) this.drop(p.x, p.y);

    let nag = false;
    for (const s of this.spots) {
      if (Phaser.Math.Distance.Between(p.x, p.y, s.x, s.y) > s.r + REACH) continue;
      if (tool === 'soap' && s.state === 'dirty') this.scrub(s, moved);
      else if (tool === 'water' && s.state === 'foamy') this.rinse(s, delta);
      else if (tool === 'water' && s.state === 'dirty') nag = true;
    }
    if (nag && this.time.now > this.nagAt) {
      this.nagAt = this.time.now + 1500;
      this.say('Water alone won\'t do it. Use the soap first!', '#f07a4f');
    }
  }

  // ── Scrub / rinse ─────────────────────────────────────────

  private scrub(s: Spot, moved: number): void {
    if (moved < 0.5) return; // you have to rub, not just hold
    const before = s.progress;
    s.progress = Math.min(WASH_HANDS.scrubPx, s.progress + moved);
    const t = s.progress / WASH_HANDS.scrubPx;
    s.dirt.setAlpha(1 - t * 0.85);
    // A new bubble every 30 px of rubbing.
    if (Math.floor(s.progress / 30) > Math.floor(before / 30)) this.addFoamBubble(s);
    if (s.progress >= WASH_HANDS.scrubPx) {
      s.state = 'foamy';
      s.progress = 0;
      s.dirt.destroy();
      while (s.foam.length < 6) this.addFoamBubble(s);
      this.afterChange();
    }
  }

  private rinse(s: Spot, delta: number): void {
    s.progress = Math.min(WASH_HANDS.rinseMs, s.progress + delta);
    s.foam.setAlpha(1 - s.progress / WASH_HANDS.rinseMs);
    if (s.progress >= WASH_HANDS.rinseMs) {
      s.state = 'clean';
      s.foam.destroy();
      this.sparkle(s.x, s.y);
      this.afterChange();
    }
  }

  private afterChange(): void {
    this.updateCounter();
    const dirty = this.spots.filter((s) => s.state === 'dirty').length;
    const foamy = this.spots.filter((s) => s.state === 'foamy').length;
    if (dirty === 0 && foamy === 0) {
      this.say('Squeaky clean!', '#6cc79a');
      this.over = true;
      this.setTool(null);
      this.time.delayedCall(900, () => this.showResult());
    } else if (dirty === 0) {
      this.say('All soapy! Now pick up the water and rinse.', UI.text);
    }
  }

  private updateCounter(): void {
    const dirty = this.spots.filter((s) => s.state === 'dirty').length;
    const foamy = this.spots.filter((s) => s.state === 'foamy').length;
    this.counter.setText(`Dirty spots: ${dirty}    Foam to rinse: ${foamy}`);
  }

  private say(text: string, color: string): void {
    this.status.setText(text).setColor(color);
  }

  // ── Tools ─────────────────────────────────────────────────

  private makeToolCard(tool: Tool, label: string, cx: number, cy: number): void {
    const box = new Phaser.Geom.Rectangle(cx - 70, cy - 60, 140, 120);
    this.cardBox[tool] = box;
    this.cards[tool] = this.add.graphics();
    const icon = tool === 'soap' ? this.soapIcon() : this.waterIcon();
    icon.setPosition(cx, cy - 10);
    this.add.text(cx, box.bottom - 26, label, { fontFamily: UI.font, fontSize: '18px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    const zone = this.add.zone(cx, cy, box.width, box.height).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      if (this.over) return;
      this.setTool(this.tool === tool ? null : tool);
      if (this.tool === 'soap') this.say('Rub the brown spots with the soap.', UI.text);
      if (this.tool === 'water') this.say('Hold the mouse button over the foam to rinse.', UI.text);
    });
    this.drawCard(tool);
  }

  private drawCard(tool: Tool): void {
    const box = this.cardBox[tool];
    const on = this.tool === tool;
    this.cards[tool].clear()
      .fillStyle(on ? 0x4a3d68 : 0x3a3052, 1).fillRoundedRect(box.x, box.y, box.width, box.height, 14)
      .lineStyle(3, on ? UI.accent : 0x9b86c9, 1).strokeRoundedRect(box.x, box.y, box.width, box.height, 14);
  }

  private setTool(tool: Tool | null): void {
    this.tool = tool;
    for (const t of ['soap', 'water'] as Tool[]) {
      this.carried[t].setVisible(t === tool);
      this.drawCard(t);
    }
    // The tool you hold is the mouse pointer.
    this.input.setDefaultCursor(tool ? 'none' : 'default');
    const p = this.input.activePointer;
    this.last.set(p.x, p.y);
  }

  // ── Drawing ───────────────────────────────────────────────

  /**
   * One of the pal's hands, palm up, four fingers, the arm going down behind the sink rim.
   * `side` −1 = left hand, 1 = right hand. Returns a function that picks a random point on the hand.
   */
  private drawHand(x: number, y: number, side: number, armEnd: number): () => Phaser.Math.Vector2 {
    const PALM_W = 152;
    const PALM_H = 136;
    const FINGER_W = 32;
    const FINGER_H = 76;
    // The pet's body colors (CHARACTERS in config.ts)
    const { skin: SKIN, skinLight: SKIN_LIGHT } = CHARACTERS[GameState.character];
    // Arm: a plain straight forearm from under the palm down to the rim.
    const ARM_W = 60;
    const armTop = y + 60;
    this.add.rectangle(x, armTop, ARM_W + 7, armEnd - armTop, OUTLINE).setOrigin(0.5, 0);
    this.add.rectangle(x, armTop, ARM_W, armEnd - armTop, SKIN).setOrigin(0.5, 0);

    const fingers: Array<[number, number, number]> = []; // x, y, angle (deg)
    for (let i = 0; i < 4; i++) {
      const deg = side * (-30 + i * 19) + side * 4;
      const a = Phaser.Math.DegToRad(deg);
      const len = i === 0 || i === 3 ? 80 : 90;
      fingers.push([x + Math.sin(a) * len, y + 18 - Math.cos(a) * len, deg]);
    }
    const parts: Array<[number, number, number, number, number]> = [ // x, y, w, h, angle
      ...fingers.map(([fx, fy, deg]): [number, number, number, number, number] => [fx, fy, FINGER_W, FINGER_H, deg]),
      [x, y + 28, PALM_W, PALM_H, 0],
    ];
    // Outline first (a bit bigger), then the pink on top, so it reads as one shape.
    for (const [px, py, w, h, deg] of parts) this.add.ellipse(px, py, w + 7, h + 7, OUTLINE).setAngle(deg);
    for (const [px, py, w, h, deg] of parts) this.add.ellipse(px, py, w, h, SKIN).setAngle(deg);
    this.add.ellipse(x, y + 36, PALM_W * 0.6, PALM_H * 0.55, SKIN_LIGHT, 0.6); // soft palm

    return () => {
      if (Math.random() < 0.3) {
        // Somewhere along a finger.
        const [fx, fy, deg] = Phaser.Utils.Array.GetRandom(fingers);
        const a = Phaser.Math.DegToRad(deg);
        const t = Phaser.Math.FloatBetween(-0.3, 0.25) * FINGER_H;
        return new Phaser.Math.Vector2(fx + Math.sin(a) * t, fy - Math.cos(a) * t);
      }
      // Somewhere on the palm (not right on the edge).
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random());
      return new Phaser.Math.Vector2(x + Math.cos(a) * d * PALM_W * 0.42, y + 28 + Math.sin(a) * d * PALM_H * 0.42);
    };
  }

  /** Add a dirt spot: of a few random points on the hand, take the one farthest from the other spots. */
  private addSpot(pick: () => Phaser.Math.Vector2): void {
    let best = pick();
    let bestGap = -1;
    for (let i = 0; i < 20; i++) {
      const c = i === 0 ? best : pick();
      const gap = Math.min(Infinity, ...this.spots.map((s) => Phaser.Math.Distance.Between(c.x, c.y, s.x, s.y)));
      if (gap > bestGap) {
        best = c;
        bestGap = gap;
      }
    }
    const { x, y } = best;
    const r = Phaser.Math.Between(10, 14);
    const dirt = this.add.container(x, y);
    dirt.add(this.add.circle(0, 0, r, DIRT[0], 0.95));
    for (let i = 0; i < 3; i++) {
      dirt.add(this.add.circle(Phaser.Math.Between(-r + 4, r - 4), Phaser.Math.Between(-r + 4, r - 4), Phaser.Math.Between(4, 8), Phaser.Utils.Array.GetRandom(DIRT), 0.95));
    }
    const foam = this.add.container(x, y);
    this.spots.push({ x, y, r, state: 'dirty', progress: 0, dirt, foam });
  }

  private addFoamBubble(s: Spot): void {
    const b = this.add.circle(Phaser.Math.Between(-s.r, s.r), Phaser.Math.Between(-s.r, s.r), Phaser.Math.Between(6, 11), 0xffffff, 0.92)
      .setStrokeStyle(2, 0xbfd3e3);
    b.setScale(0.2);
    s.foam.add(b);
    this.tweens.add({ targets: b, scale: 1, duration: 160, ease: 'Back.Out' });
  }

  private soapIcon(): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(OUTLINE, 1).fillRoundedRect(-31, -19, 62, 38, 12);
    g.fillStyle(SOAP, 1).fillRoundedRect(-28, -16, 56, 32, 10);
    g.fillStyle(0xffffff, 0.7).fillRoundedRect(-20, -11, 22, 7, 3);
    return this.add.container(0, 0, [g]);
  }

  private waterIcon(): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(OUTLINE, 1).fillCircle(0, 8, 19).fillTriangle(0, -30, -17, 0, 17, 0);
    g.fillStyle(WATER, 1).fillCircle(0, 8, 16).fillTriangle(0, -25, -14, 2, 14, 2);
    g.fillStyle(0xffffff, 0.7).fillCircle(-6, 6, 4);
    return this.add.container(0, 0, [g]);
  }

  private drop(x: number, y: number): void {
    const d = this.add.circle(x + Phaser.Math.Between(-12, 12), y + 10, Phaser.Math.Between(2, 4), WATER, 0.9).setDepth(49);
    this.tweens.add({ targets: d, y: d.y + Phaser.Math.Between(30, 60), alpha: 0, duration: 350, onComplete: () => d.destroy() });
  }

  private sparkle(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const star = this.add.star(x, y, 4, 2, 6, 0xfff8ee).setDepth(48);
      this.tweens.add({ targets: star, x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26, alpha: 0, duration: 450, onComplete: () => star.destroy() });
    }
  }

  // ── Result ────────────────────────────────────────────────

  private showResult(): void {
    const n = this.spots.length;
    const effects: Effects = {
      hygiene: WASH_HANDS.hygieneBase + WASH_HANDS.hygienePerSpot * n,
      happiness: WASH_HANDS.happiness,
    };
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    this.add.graphics().fillStyle(0x2b2340, 0.95).fillRoundedRect(cx - 260, cy - 90, 520, 220, 16);
    this.add.text(cx, cy - 60, 'Clean hands!', { fontFamily: UI.font, fontSize: '28px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    this.add.text(cx, cy - 20, `You washed off ${n} spot${n === 1 ? '' : 's'}.`, { fontFamily: UI.font, fontSize: '18px', color: UI.textSoft }).setOrigin(0.5, 0);
    this.add.text(cx, cy + 10, describeEffects(effects), { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
    this.button(cx, cy + 75, 'Done', () => this.finish({ effects, message: `${GameState.palName} washed up. Clean hands!` }));
  }
}
