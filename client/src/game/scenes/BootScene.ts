// Boot: load the art, set up animations, load the pet from the server, start the game.
import Phaser from 'phaser';
import { SCREEN_H, SCREEN_W, UI, WALK_FPS } from '../config';
import { ART } from '../art/manifest';
import { Painter } from '../art/Painter';
import { PLACEHOLDERS } from '../art/placeholders';
import { createPalAnimations } from '../objects/Pal';
import { GameState } from '../state/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const [key, entry] of Object.entries(ART)) {
      const url = `assets/sprites/${entry.file}`;
      if (entry.frame) {
        this.load.spritesheet(key, url, { frameWidth: entry.frame[0], frameHeight: entry.frame[1] });
      } else {
        this.load.image(key, url);
      }
    }
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.warn(`[art] Could not load ${file.src} — "${file.key}" will use a fallback.`);
    });
  }

  create(): void {
    // Warn about PNGs with the wrong size (helps when swapping art).
    for (const [key, entry] of Object.entries(ART)) {
      if (!this.textures.exists(key)) continue;
      const img = this.textures.get(key).getSourceImage();
      const [w, h] = entry.size;
      if (img.width !== w || img.height !== h) {
        console.warn(`[art] ${entry.file} is ${img.width}x${img.height} but should be ${w}x${h}.`);
      }
    }

    // Code-drawn fallbacks for anything that didn't load.
    for (const [key, ph] of Object.entries(PLACEHOLDERS)) {
      if (this.textures.exists(key)) continue;
      const tex = this.textures.createCanvas(key, ph.w, ph.h);
      if (!tex) continue;
      ph.draw(new Painter(tex.getContext()));
      tex.refresh();
    }

    // The pet lives on the server: load it before the house is drawn.
    // Its character decides which walk sheet the animations use.
    const status = this.add
      .text(SCREEN_W / 2, SCREEN_H / 2, 'Loading your pal…', { fontFamily: UI.font, fontSize: '28px', color: UI.text, align: 'center' })
      .setOrigin(0.5);
    GameState.load()
      .then(() => {
        createPalAnimations(this, WALK_FPS);
        this.scene.start('Room', { roomId: GameState.room });
        this.scene.launch('HUD');
      })
      .catch((error: Error) => status.setText(`Couldn't load your pal.\n${error.message}`).setFontSize(22));
  }
}
