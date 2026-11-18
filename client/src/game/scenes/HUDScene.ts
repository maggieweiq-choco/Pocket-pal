// ─────────────────────────────────────────────────────────────
// HUD — runs on top of the room the whole time:
//   top bar    = the pal's face, mood and 4 stat bars
//   bottom bar = room name, hints/messages
//   pop-ups    = welcome card, welcome-back card, floating "+20"
// It also ticks the game clock (so stats drop even during mini games),
// saves the game-only data and re-reads the pet from the server now and then.
// ─────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import {
  AUTOSAVE_MS,
  BOTTOM_BAR_H,
  LOW_STAT,
  MOOD_TEXT,
  SCREEN_H,
  SCREEN_W,
  STAT_INFO,
  STAT_KEYS,
  StatKey,
  SYNC_MS,
  TOP_BAR_H,
  UI,
} from '../config';
import { OUTFIT_SLOTS, outfitLayers, outfitTexture } from '../data/outfits';
import { ROOMS } from '../data/rooms';
import { AwayReport, EV, GameState, OwnedOutfit } from '../state/GameState';
import { formatDuration } from '../systems/format';

const DEFAULT_HINT = 'Click or WASD to walk  ·  Click things (or walk up + E) to use them  ·  Hover for hints';
// Stat bars: no labels or numbers here (the website above the game shows them)
const BAR_H = 12;

export class HUDScene extends Phaser.Scene {
  private moodText!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics;
  private barPos = {} as Record<StatKey, { x: number; y: number; w: number }>;
  private roomText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private hover: string | null = null;
  private message: string | null = null;
  private messageUntil = 0;
  private modal: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('HUD');
  }

  create(): void {
    this.drawBars();
    this.buildTopBar();
    this.buildBottomBar();

    const listeners: Array<[string, (...args: any[]) => void]> = [
      [EV.HOVER, (text: string | null) => (this.hover = text)],
      [EV.MESSAGE, (text: string) => this.showMessage(text)],
      [EV.FLOAT, (f: { x: number; y: number; text: string; color: string; delay?: number }) => this.floatText(f)],
      [EV.AWAY, (r: AwayReport) => this.showAwayCard(r)],
      [EV.CLOSET, () => this.showCloset()],
    ];
    for (const [ev, fn] of listeners) GameState.on(ev, fn);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => listeners.forEach(([ev, fn]) => GameState.off(ev, fn)));

    // Hidden tab → save right away (closing the tab is handled in GameState.load).
    this.game.events.on(Phaser.Core.Events.HIDDEN, () => GameState.flush());
    this.time.addEvent({ delay: AUTOSAVE_MS, loop: true, callback: () => GameState.save() });
    // Changes made on the website (another tab, the fridge) show up here.
    this.time.addEvent({ delay: SYNC_MS, loop: true, callback: () => GameState.sync() });

    if (GameState.isNewGame) this.showWelcomeCard();
    else if (GameState.pendingAway) this.showAwayCard(GameState.pendingAway);
  }

  update(): void {
    GameState.tick();
    this.redrawStats();

    const mood = GameState.mood();
    this.moodText.setText(`${MOOD_TEXT[mood]}`);
    this.roomText.setText(ROOMS[GameState.room].name);

    const now = this.time.now;
    if (this.message && now < this.messageUntil) {
      this.hintText.setText(this.message).setColor(UI.accentText);
    } else {
      this.message = null;
      this.hintText.setText(this.hover ?? DEFAULT_HINT).setColor(this.hover ? UI.text : UI.textSoft);
    }

  }

  // ── Top bar ───────────────────────────────────────────────

  private drawBars(): void {
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 1).fillRect(0, 0, SCREEN_W, TOP_BAR_H);
    g.fillStyle(UI.panel, 1).fillRect(0, SCREEN_H - BOTTOM_BAR_H, SCREEN_W, BOTTOM_BAR_H);
    g.fillStyle(UI.accent, 1).fillRect(0, TOP_BAR_H - 3, SCREEN_W, 3);
    g.fillStyle(UI.accent, 1).fillRect(0, SCREEN_H - BOTTOM_BAR_H, SCREEN_W, 3);
  }

  /** Compact top bar: portrait, name + mood, then 4 plain bars with their icons. */
  private buildTopBar(): void {
    const mid = (TOP_BAR_H - 3) / 2; // the accent line takes the last 3px
    this.add.circle(38, mid, 26, UI.panelLight);
    // Portrait: the top of the pal's first frame (its head), shown 1.5x.
    this.add.image(38, mid, GameState.palSheet, 0).setCrop(0, 0, 32, 30).setScale(1.5).setOrigin(0.5, 0.36);
    this.add.text(74, mid - 23, GameState.palName, { fontFamily: UI.font, fontSize: '21px', fontStyle: 'bold', color: UI.text });
    this.moodText = this.add.text(74, mid + 3, '', { fontFamily: UI.font, fontSize: '15px', color: UI.textSoft });

    const startX = 320;
    const cellW = (SCREEN_W - 24 - startX) / STAT_KEYS.length;
    STAT_KEYS.forEach((k, i) => {
      const x = startX + i * cellW;
      this.add.image(x + 12, mid, `icon_${k}`).setScale(2);
      this.barPos[k] = { x: x + 32, y: mid - BAR_H / 2, w: cellW - 52 };
    });
    this.bars = this.add.graphics();
  }

  private redrawStats(): void {
    const g = this.bars.clear();
    const blink = Math.sin(this.time.now / 180) > 0;
    for (const k of STAT_KEYS) {
      const v = GameState.stats[k];
      const { x, y, w: barW } = this.barPos[k];
      const low = v < LOW_STAT;
      g.fillStyle(UI.panelLight, 1).fillRoundedRect(x, y, barW, BAR_H, BAR_H / 2);
      const w = Math.max(0, (barW * v) / 100);
      if (w > 1) g.fillStyle(STAT_INFO[k].color, low && blink ? 0.55 : 1).fillRoundedRect(x, y, Math.max(w, BAR_H), BAR_H, BAR_H / 2);
    }
  }

  // ── Bottom bar ────────────────────────────────────────────

  private buildBottomBar(): void {
    const y0 = SCREEN_H - BOTTOM_BAR_H;
    this.roomText = this.add.text(24, y0 + 9, '', { fontFamily: UI.font, fontSize: '18px', fontStyle: 'bold', color: UI.text });
    this.hintText = this.add.text(24, y0 + 32, DEFAULT_HINT, {
      fontFamily: UI.font,
      fontSize: '14px',
      color: UI.textSoft,
      wordWrap: { width: SCREEN_W - 48 },
    });
  }

  private showMessage(text: string): void {
    this.message = text;
    this.messageUntil = this.time.now + 3500;
  }

  // ── Floating "+20 Hunger" ─────────────────────────────────

  private floatText(f: { x: number; y: number; text: string; color: string; delay?: number }): void {
    const t = this.add
      .text(f.x, f.y, f.text, { fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: f.color, stroke: '#2b2340', strokeThickness: 5 })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({
      targets: t,
      y: f.y - 46,
      alpha: { from: 1, to: 0 },
      delay: f.delay ?? 0,
      duration: 1500,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  // ── Cards (pop-ups) ───────────────────────────────────────

  private openCard(title: string, lines: string[], buttonLabel: string, onClose?: () => void): void {
    this.closeCard();
    GameState.modalOpen = true;
    GameState.emit(EV.HOVER, null);

    const w = 600;
    const lineH = 30;
    const h = 150 + lines.length * lineH;
    const cx = SCREEN_W / 2;
    const top = (SCREEN_H - h) / 2;

    const dim = this.add.rectangle(0, 0, SCREEN_W, SCREEN_H, 0x1c1729, 0.6).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 1).fillRoundedRect(cx - w / 2, top, w, h, 18);
    g.lineStyle(3, UI.accent, 1).strokeRoundedRect(cx - w / 2, top, w, h, 18);
    const titleText = this.add.text(cx, top + 22, title, { fontFamily: UI.font, fontSize: '30px', fontStyle: 'bold', color: UI.text }).setOrigin(0.5, 0);
    const body = lines.map((line, i) =>
      this.add.text(cx, top + 76 + i * lineH, line, { fontFamily: UI.font, fontSize: '18px', color: UI.textSoft, align: 'center' }).setOrigin(0.5, 0),
    );

    const by = top + h - 42;
    const btnG = this.add.graphics();
    const drawBtn = (hover: boolean) => {
      btnG.clear().fillStyle(hover ? 0xf59a76 : UI.accent, 1).fillRoundedRect(cx - 100, by - 24, 200, 48, 12);
    };
    drawBtn(false);
    const btnText = this.add.text(cx, by, buttonLabel, { fontFamily: UI.font, fontSize: '20px', fontStyle: 'bold', color: '#2b2340' }).setOrigin(0.5);
    const zone = this.add.zone(cx, by, 200, 48).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => drawBtn(true));
    zone.on('pointerout', () => drawBtn(false));
    zone.on('pointerdown', () => {
      this.closeCard();
      onClose?.();
    });

    this.modal = this.add.container(0, 0, [dim, g, titleText, ...body, btnG, btnText, zone]);
    this.modal.setAlpha(0);
    this.tweens.add({ targets: this.modal, alpha: 1, duration: 180 });
  }

  private closeCard(): void {
    if (!this.modal) return;
    this.modal.destroy(true);
    this.modal = null;
    GameState.modalOpen = false;
    this.input.setDefaultCursor('default');
  }

  // ── Closet (outfit picker) ────────────────────────────────

  /** Ask the server which clothes the pet owns, then open the picker. */
  private showCloset(): void {
    GameState.modalOpen = true;
    GameState.emit(EV.HOVER, null);
    GameState.emit(EV.MESSAGE, 'Opening the closet…');
    GameState.ownedOutfits()
      .then((owned) => this.openCloset(owned))
      .catch((error: Error) => {
        GameState.modalOpen = false;
        GameState.emit(EV.MESSAGE, `Couldn't open the closet: ${error.message}`);
      });
  }

  private openCloset(owned: OwnedOutfit[]): void {
    this.closeCard();
    GameState.modalOpen = true;
    const before = JSON.stringify(GameState.outfit);

    const w = 820;
    const h = 470;
    const left = (SCREEN_W - w) / 2;
    const top = (SCREEN_H - h) / 2;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const font = { fontFamily: UI.font, color: UI.text };

    parts.push(this.add.rectangle(0, 0, SCREEN_W, SCREEN_H, 0x1c1729, 0.6).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(UI.panel, 1).fillRoundedRect(left, top, w, h, 18);
    g.lineStyle(3, UI.accent, 1).strokeRoundedRect(left, top, w, h, 18);
    g.fillStyle(UI.panelLight, 1).fillRoundedRect(left + 32, top + 80, 200, 280, 14);
    parts.push(g);
    parts.push(this.add.text(left + w / 2, top + 22, 'Closet', { ...font, fontSize: '30px', fontStyle: 'bold' }).setOrigin(0.5, 0));

    // Preview: the pal + clothes, 5x.
    const preview = this.add.container(left + 132, top + 340);
    parts.push(preview);
    const drawPreview = () => {
      preview.removeAll(true);
      preview.add(this.add.image(0, 0, GameState.palSheet, 0).setOrigin(0.5, 1).setScale(5));
      for (const id of outfitLayers(GameState.outfit)) {
        if (this.textures.exists(outfitTexture(id))) preview.add(this.add.image(0, 0, outfitTexture(id), 0).setOrigin(0.5, 1).setScale(5));
      }
    };
    drawPreview();

    // One row of choices per slot: the clothes the pet owns (bought in the website's Shop).
    const chips: Array<{ draw: () => void }> = [];
    if (owned.length === 0) {
      parts.push(
        this.add
          .text(left + 270, top + 340, 'No clothes yet. Buy some in the Shop on the website!', { ...font, fontSize: '16px', color: UI.textSoft })
          .setOrigin(0, 0.5),
      );
    }
    OUTFIT_SLOTS.forEach(({ slot, label }, i) => {
      const y = top + 110 + i * 92;
      parts.push(this.add.text(left + 270, y, label, { ...font, fontSize: '18px', fontStyle: 'bold', color: UI.textSoft }));
      const options: Array<OwnedOutfit | null> = [null, ...owned.filter((o) => o.slot === slot)];
      options.forEach((choice, j) => {
        const id = choice?.outfitId ?? null;
        const cx = left + 340 + j * 160;
        const cy = y + 46;
        const bg = this.add.graphics();
        const text = this.add.text(cx, cy, choice ? choice.name : 'None', { ...font, fontSize: '16px', fontStyle: 'bold' }).setOrigin(0.5);
        const zone = this.add.zone(cx, cy, 148, 44).setInteractive({ useHandCursor: true });
        let hover = false;
        const draw = () => {
          const on = GameState.outfit[slot] === id;
          bg.clear().fillStyle(on ? UI.accent : hover ? 0x4a3f66 : UI.panelLight, 1).fillRoundedRect(cx - 74, cy - 22, 148, 44, 10);
          text.setColor(on ? '#2b2340' : UI.text);
        };
        zone.on('pointerover', () => ((hover = true), draw()));
        zone.on('pointerout', () => ((hover = false), draw()));
        zone.on('pointerdown', () => {
          if (GameState.outfit[slot] === id) return;
          GameState.wear(slot, choice);
          chips.forEach((c) => c.draw());
          drawPreview();
        });
        draw();
        chips.push({ draw });
        parts.push(bg, text, zone);
      });
    });

    // Done button.
    const by = top + h - 48;
    const btnG = this.add.graphics();
    const drawBtn = (hover: boolean) => btnG.clear().fillStyle(hover ? 0xf59a76 : UI.accent, 1).fillRoundedRect(left + w / 2 - 100, by - 24, 200, 48, 12);
    drawBtn(false);
    const btnText = this.add.text(left + w / 2, by, 'Done', { ...font, fontSize: '20px', fontStyle: 'bold', color: '#2b2340' }).setOrigin(0.5);
    const zone = this.add.zone(left + w / 2, by, 200, 48).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => drawBtn(true));
    zone.on('pointerout', () => drawBtn(false));
    zone.on('pointerdown', () => {
      this.closeCard();
      if (JSON.stringify(GameState.outfit) !== before) {
        GameState.apply({ happiness: 5 }, 'closet');
        GameState.emit(EV.MESSAGE, `New look! ${GameState.palName} loves it. (+5 Happiness)`);
      }
    });
    parts.push(btnG, btnText, zone);

    this.modal = this.add.container(0, 0, parts);
    this.modal.setAlpha(0);
    this.tweens.add({ targets: this.modal, alpha: 1, duration: 180 });
  }

  private showWelcomeCard(): void {
    const name = GameState.palName;
    this.openCard(
      `Meet ${name}!`,
      [
        'Click the floor (or use WASD) to walk. Click things to use them.',
        'Keep Hunger, Happiness, Energy and Hygiene up.',
        `When a bar gets low, ${name} shows you what it needs.`,
        'Café food waits in the fridge. Shop clothes are in the closet.',
      ],
      "Let's go!",
      () => {
        GameState.isNewGame = false;
        GameState.save();
      },
    );
  }

  private showAwayCard(report: AwayReport): void {
    const lines: string[] = [`You were away ${formatDuration(report.ms)}. ${GameState.palName} missed you!`];
    for (const k of STAT_KEYS) {
      const d = report.deltas[k];
      if (d < 0) lines.push(`${STAT_INFO[k].label}: ${Math.round(GameState.stats[k] - d)} → ${Math.round(GameState.stats[k])}  (${d})`);
    }
    if (report.fishHungry) lines.push('The fish are hungry too — check the aquarium.');
    this.openCard('Welcome back!', lines, 'OK', () => (GameState.pendingAway = null));
  }
}
