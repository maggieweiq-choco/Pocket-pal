// ─────────────────────────────────────────────────────────────
// MINI GAME BASE — every mini game extends this.
//
// How a mini game works:
//   1. An item in src/data/items.ts has  minigame: 'YourSceneKey'
//   2. When the pal uses that item, the room pauses and your scene opens on top.
//   3. When the game is over, call  this.finish({ effects, message })
//      and the room resumes and adds the effects to the pal's stats.
//
// Copy WashDishesScene.ts to start a new one, then add it to src/minigames/index.ts.
// ─────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { SCREEN_H, SCREEN_W, UI } from '../config';
import type { Effects } from '../data/items';
import { EV, GameState } from '../state/GameState';

export interface MiniGameResult {
  /** Stat changes to give the pal, e.g. { happiness: 10 }. */
  effects: Effects;
  /** Short line shown in the bottom bar afterwards. */
  message: string;
}

export abstract class MiniGameScene extends Phaser.Scene {
  /** Name of the item that opened this game (e.g. "Kitchen sink"). */
  protected itemName = '';
  private finished = false;

  init(data: { itemName?: string }): void {
    this.itemName = data?.itemName ?? '';
    this.finished = false;
  }

  /** End the mini game and hand the reward back to the room. Call it once. */
  protected finish(result: MiniGameResult): void {
    if (this.finished) return;
    this.finished = true;
    this.scene.stop();
    GameState.emit(EV.MINIGAME_DONE, result);
  }

  /**
   * Dims the screen and draws a centered card with a title.
   * Returns the play area (screen coordinates) below the title.
   */
  protected makePanel(title: string, subtitle: string, w = 760, h = 520): Phaser.Geom.Rectangle {
    // Full-screen blocker so clicks don't reach the HUD underneath.
    this.add.rectangle(0, 0, SCREEN_W, SCREEN_H, 0x1c1729, 0.7).setOrigin(0).setInteractive();

    const x = (SCREEN_W - w) / 2;
    const y = (SCREEN_H - h) / 2;
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 1).fillRoundedRect(x, y, w, h, 18);
    g.lineStyle(3, 0x9b86c9, 1).strokeRoundedRect(x, y, w, h, 18);

    this.add.text(x + w / 2, y + 22, title, { fontFamily: UI.font, fontSize: '30px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    this.add.text(x + w / 2, y + 64, subtitle, { fontFamily: UI.font, fontSize: '17px', color: UI.textSoft, align: 'center', wordWrap: { width: w - 60 } }).setOrigin(0.5, 0);

    return new Phaser.Geom.Rectangle(x + 24, y + 110, w - 48, h - 134);
  }

  /** A simple clickable button. */
  protected button(cx: number, cy: number, label: string, onClick: () => void, w = 200, h = 50): void {
    const g = this.add.graphics();
    const draw = (hover: boolean) => {
      g.clear();
      g.fillStyle(hover ? 0xf59a76 : UI.accent, 1).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);
    };
    draw(false);
    this.add.text(cx, cy, label, { fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: '#2b2340' }).setOrigin(0.5);
    const zone = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => draw(true));
    zone.on('pointerout', () => draw(false));
    zone.on('pointerdown', onClick);
  }
}
