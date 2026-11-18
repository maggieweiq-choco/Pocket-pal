// EXAMPLE MINI GAME — "Wash the dishes": pop soap bubbles for 10 seconds.
// Copy this file to make a new mini game.
import Phaser from 'phaser';
import { UI } from '../config';
import { describeEffects } from '../systems/format';
import { MiniGameScene } from './MiniGameScene';

const GAME_SECONDS = 10;
const SPAWN_EVERY_MS = 520;

export class WashDishesScene extends MiniGameScene {
  private score = 0;
  private timeLeft = GAME_SECONDS;
  private bubbles!: Phaser.GameObjects.Group;
  private spawner?: Phaser.Time.TimerEvent;

  constructor() {
    super('WashDishes'); // ← this key goes in the item's  minigame: 'WashDishes'
  }

  create(): void {
    this.score = 0;
    this.timeLeft = GAME_SECONDS;
    const area = this.makePanel('Wash the dishes!', `Pop the soap bubbles before they float away. You have ${GAME_SECONDS} seconds!`);

    // Sink basin to play in.
    const basin = this.add.graphics();
    basin.fillStyle(0xa9d0e8, 1).fillRoundedRect(area.x, area.y, area.width, area.height - 20, 14);
    basin.fillStyle(0xbfe3f7, 1).fillRoundedRect(area.x + 8, area.y + 8, area.width - 16, area.height - 36, 10);

    const scoreText = this.add.text(area.x + 16, area.y + 14, 'Bubbles: 0', { fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: '#2b2340' });
    const timeText = this.add.text(area.right - 16, area.y + 14, `${GAME_SECONDS}s`, { fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: '#2b2340' }).setOrigin(1, 0);

    this.bubbles = this.add.group();

    this.spawner = this.time.addEvent({
      delay: SPAWN_EVERY_MS,
      loop: true,
      callback: () => this.spawnBubble(area, scoreText),
    });

    this.time.addEvent({
      delay: 1000,
      repeat: GAME_SECONDS - 1,
      callback: () => {
        this.timeLeft--;
        timeText.setText(`${this.timeLeft}s`);
        if (this.timeLeft <= 0) this.endGame();
      },
    });
  }

  private spawnBubble(area: Phaser.Geom.Rectangle, scoreText: Phaser.GameObjects.Text): void {
    const r = Phaser.Math.Between(18, 30);
    const x = Phaser.Math.Between(area.x + 40, area.right - 40);
    const y = Phaser.Math.Between(area.y + 90, area.bottom - 50);
    const bubble = this.add.circle(x, y, r, 0xffffff, 0.8).setStrokeStyle(3, 0x6fb7e9, 1);
    bubble.setScale(0.2);
    bubble.setInteractive(new Phaser.Geom.Circle(r, r, r), Phaser.Geom.Circle.Contains);
    this.input.setDefaultCursor('pointer');
    this.bubbles.add(bubble);

    this.tweens.add({ targets: bubble, scale: 1, duration: 180, ease: 'Back.Out' });
    // Float up and pop on its own if you miss it.
    this.tweens.add({
      targets: bubble,
      y: y - 70,
      duration: 2600,
      onComplete: () => bubble.destroy(),
    });

    bubble.once('pointerdown', () => {
      this.score++;
      scoreText.setText(`Bubbles: ${this.score}`);
      bubble.disableInteractive();
      this.tweens.killTweensOf(bubble);
      this.tweens.add({ targets: bubble, scale: 1.5, alpha: 0, duration: 150, onComplete: () => bubble.destroy() });
    });
  }

  private endGame(): void {
    this.spawner?.remove();
    this.tweens.killAll();
    this.bubbles.clear(true, true);
    this.input.setDefaultCursor('default');

    const effects = { happiness: Math.min(25, this.score * 2), hygiene: this.score >= 6 ? 5 : 0 };
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const card = this.add.graphics();
    card.fillStyle(0x2b2340, 0.95).fillRoundedRect(cx - 260, cy - 90, 520, 220, 16);
    this.add.text(cx, cy - 60, `You popped ${this.score} bubbles!`, { fontFamily: UI.font, fontSize: '28px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    this.add.text(cx, cy - 14, describeEffects(effects) || 'No reward this time — try again!', { fontFamily: UI.font, fontSize: '20px', color: UI.accentText }).setOrigin(0.5, 0);
    this.button(cx, cy + 70, 'Done', () =>
      this.finish({ effects, message: `Dishes done! ${this.score} bubbles popped.` }),
    );
  }
}
