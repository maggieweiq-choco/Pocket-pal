// PLANT CARE — opens when a garden plant shows a "!". What you do depends on
// what it needs:
//   water — hold the mouse button with the watering can over the plant
//   trim  — snip the brown (damaged) leaves, leave the green ones
//   music — listen to a short tune, then play it back on the keys
// Doing it makes the plant grow one stage (GameState.carePlant).
import Phaser from 'phaser';
import { CARE_EFFECTS, UI } from '../config';
import { GameState, PlantNeed } from '../state/GameState';
import { describeEffects } from '../systems/format';
import { MiniGameScene } from './MiniGameScene';

const SCALE = 5;
const TITLES: Record<PlantNeed, [string, string]> = {
  water: ['Water the plant', 'Hold the mouse button with the watering can over the plant until the meter is full.'],
  trim: ['Trim the damaged leaves', 'Click the brown leaves to snip them off. Leave the green ones!'],
  music: ['Play a song for your plant', 'Listen to the tune, then play it back by clicking the keys in the same order.'],
};
const GROWN = ['It sprouted!', 'It grew into a young plant!', 'Tomatoes! Go pick them.', 'Tomatoes! Go pick them.'];
const NOTES = [
  { color: 0xff9e9e, freq: 523 },
  { color: 0xf2b84b, freq: 587 },
  { color: 0x6cc79a, freq: 659 },
  { color: 0x6fb7e9, freq: 784 },
];

export class PlantCareScene extends MiniGameScene {
  private plot = 0;
  private need: PlantNeed = 'water';
  private stage = 0;
  private done = false;
  /** Plant image + its bush area (screen coords) for the tasks. */
  private plantArea!: Phaser.Geom.Rectangle;
  private hint!: Phaser.GameObjects.Text;
  /** Per-frame work for the current task (water). */
  private tick: ((delta: number) => void) | null = null;

  constructor() {
    super('PlantCare');
  }

  init(data: { itemName?: string; plot?: number; need?: PlantNeed; stage?: number }): void {
    super.init(data);
    this.plot = data?.plot ?? 0;
    this.need = data?.need ?? 'water';
    this.stage = data?.stage ?? 0;
    this.done = false;
  }

  create(): void {
    this.tick = null;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.setDefaultCursor('default'));
    const [title, sub] = TITLES[this.need];
    const area = this.makePanel(title, sub);

    // The plant, big, in its bed.
    const cx = area.centerX;
    const bottom = area.bottom - (this.need === 'music' ? 110 : 20);
    const left = cx - 16 * SCALE;
    this.add.image(left, bottom, 'plot').setOrigin(0, 1).setScale(SCALE);
    this.add.image(left, bottom, `plant_${this.stage}`).setOrigin(0, 1).setScale(SCALE);
    // Bush area: roughly the leafy part of the plant sprite (rows 4..34 of 48, cols 6..26).
    this.plantArea = new Phaser.Geom.Rectangle(left + 6 * SCALE, bottom - 44 * SCALE, 20 * SCALE, 30 * SCALE);

    this.hint = this.add.text(area.x + 10, area.y, '', { fontFamily: UI.font, fontSize: '18px', fontStyle: 'bold', color: UI.accentText });

    if (this.need === 'water') this.waterTask(area);
    else if (this.need === 'trim') this.trimTask();
    else this.musicTask(cx, area.bottom - 50);
  }

  // ── Water: hold the can over the plant ──
  private waterTask(area: Phaser.Geom.Rectangle): void {
    let amount = 0;
    const meterBg = this.add.rectangle(area.right - 40, area.bottom - 20, 24, area.height - 30, 0x3a3052).setOrigin(0.5, 1);
    const meter = this.add.rectangle(area.right - 52, area.bottom - 20, 24, 0, 0x6fb7e9).setOrigin(0);
    this.add.text(area.right - 40, area.y + 2, 'Water', { fontFamily: UI.font, fontSize: '15px', color: UI.textSoft }).setOrigin(0.5, 0);
    const can = this.add.image(area.centerX + 140, area.y + 120, 'watering_can').setScale(4).setDepth(10);
    const drops = this.add
      .particles(0, 0, 'water_drop', { speedY: { min: 160, max: 220 }, speedX: { min: -20, max: 10 }, lifespan: 600, frequency: 30, scale: 2, emitting: false })
      .setDepth(9);
    this.input.setDefaultCursor('none');
    let pouring = false;
    this.input.on('pointerdown', () => (pouring = true));
    this.input.on('pointerup', () => (pouring = false));
    this.tick = (delta: number) => {
      if (this.done) return;
      const p = this.input.activePointer;
      can.setPosition(p.x, p.y);
      const spoutX = p.x - 34;
      const spoutY = p.y - 14;
      const over = spoutX > this.plantArea.x - 30 && spoutX < this.plantArea.right + 30 && spoutY < this.plantArea.bottom;
      can.setAngle(pouring ? -30 : 0);
      drops.emitting = pouring;
      drops.setPosition(spoutX, spoutY);
      if (pouring && over) amount = Math.min(1, amount + (delta / 1000) * 0.5);
      meter.height = meterBg.height * amount; // grows up from the bottom
      meter.y = area.bottom - 20 - meter.height;
      this.hint.setText(pouring && !over ? 'Move the can over the plant!' : '');
      if (amount >= 1) {
        drops.emitting = false;
        can.setVisible(false);
        this.input.setDefaultCursor('default');
        this.success('Nice and watered!');
      }
    };
  }

  update(_time: number, delta: number): void {
    this.tick?.(delta);
  }

  // ── Trim: click the brown leaves ──
  private trimTask(): void {
    const a = this.plantArea;
    let left = 4;
    const spots = Phaser.Utils.Array.Shuffle([
      [0.05, 0.25], [0.95, 0.3], [0.15, 0.65], [0.85, 0.7], [0.5, 0.05], [0.3, 0.9], [0.75, 0.05], [0.05, 0.9],
    ]) as number[][];
    spots.forEach(([fx, fy], i) => {
      const damaged = i < 4;
      const x = a.x + fx * a.width;
      const y = a.y + fy * a.height;
      const leaf = this.add.container(x, y).setSize(46, 30).setInteractive({ useHandCursor: true });
      const g = this.add.graphics();
      g.fillStyle(0x2b2340, 1).fillEllipse(0, 0, 44, 26);
      g.fillStyle(damaged ? 0xb07a4f : 0x6cc79a, 1).fillEllipse(0, 0, 38, 20);
      g.fillStyle(damaged ? 0xf2b84b : 0x9ee0bf, 1).fillEllipse(-6, -3, 12, 6);
      if (damaged) g.fillStyle(0x6b4229, 1).fillCircle(8, 3, 3);
      leaf.add(g);
      leaf.setAngle(Phaser.Math.Between(-40, 40));
      leaf.on('pointerdown', () => {
        if (this.done) return;
        if (!damaged) {
          this.hint.setText("That leaf is healthy — leave it!");
          this.tweens.add({ targets: leaf, angle: leaf.angle + 10, duration: 80, yoyo: true, repeat: 1 });
          return;
        }
        leaf.disableInteractive();
        this.hint.setText('Snip!');
        this.tweens.add({ targets: leaf, y: y + 120, angle: leaf.angle + 120, alpha: 0, duration: 600, onComplete: () => leaf.destroy() });
        if (--left === 0) this.success('All the damaged leaves are gone!');
      });
    });
  }

  // ── Music: Simon-says with 4 notes ──
  private musicTask(cx: number, y: number): void {
    const keys = NOTES.map((n, i) => {
      const x = cx + (i - 1.5) * 96;
      const key = this.add.rectangle(x, y, 84, 70, n.color).setStrokeStyle(4, 0x2b2340).setInteractive({ useHandCursor: true });
      this.add.image(x, y, 'icon_music').setScale(3);
      return key;
    });
    const tune = Array.from({ length: 4 }, () => Phaser.Math.Between(0, 3));
    let pos = 0;
    let listening = false;
    const flash = (i: number) => {
      this.tone(NOTES[i].freq);
      this.tweens.add({ targets: keys[i], scale: 1.15, duration: 120, yoyo: true });
      keys[i].setFillStyle(0xffffff);
      this.time.delayedCall(240, () => keys[i].setFillStyle(NOTES[i].color));
    };
    const playTune = () => {
      listening = false;
      this.hint.setText('Listen…');
      tune.forEach((n, i) => this.time.delayedCall(500 + i * 520, () => flash(n)));
      this.time.delayedCall(500 + tune.length * 520, () => {
        listening = true;
        pos = 0;
        this.hint.setText('Your turn! Play it back.');
      });
    };
    keys.forEach((key, i) =>
      key.on('pointerdown', () => {
        if (!listening || this.done) return;
        flash(i);
        if (i !== tune[pos]) {
          this.hint.setText('Oops — listen again.');
          this.time.delayedCall(600, playTune);
          listening = false;
          return;
        }
        if (++pos === tune.length) {
          listening = false;
          this.time.delayedCall(300, () => this.success('The plant loved your song!'));
        }
      }),
    );
    playTune();
  }

  /** A short note (WebAudio). Silent if audio isn't available. */
  private tone(freq: number): void {
    try {
      const ctx = (this.sound as unknown as { context?: AudioContext }).context;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {
      /* no audio — that's fine */
    }
  }

  private success(line: string): void {
    if (this.done) return;
    this.done = true;
    GameState.carePlant(this.plot);
    const grown = GROWN[Math.min(3, this.stage)];
    const effects = { ...CARE_EFFECTS };
    // Happy notes float up from the plant.
    for (let i = 0; i < 5; i++) {
      const n = this.add.image(this.plantArea.centerX + Phaser.Math.Between(-60, 60), this.plantArea.centerY, 'icon_sparkle').setScale(3);
      this.tweens.add({ targets: n, y: n.y - 120, alpha: 0, duration: 1000, delay: i * 120 });
    }
    this.time.delayedCall(700, () => {
      const cx = this.scale.width / 2;
      const cy = this.scale.height / 2;
      const card = this.add.graphics();
      card.fillStyle(0x2b2340, 0.95).fillRoundedRect(cx - 260, cy - 90, 520, 220, 16);
      this.add.text(cx, cy - 66, line, { fontFamily: UI.font, fontSize: '26px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
      this.add.text(cx, cy - 24, grown, { fontFamily: UI.font, fontSize: '20px', color: UI.text }).setOrigin(0.5, 0);
      this.add.text(cx, cy + 8, describeEffects(effects), { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
      this.button(cx, cy + 74, 'Done', () => this.finish({ effects, message: `${line} ${grown}` }));
    });
  }
}
