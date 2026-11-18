import Phaser from 'phaser';
import { GameState } from './state/GameState';
import { SCREEN_H, SCREEN_W } from './config';
import { MINIGAME_SCENES } from './minigames';
import { BootScene } from './scenes/BootScene';
import { DiaryScene } from './scenes/DiaryScene';
import { HUDScene } from './scenes/HUDScene';
import { RoomScene } from './scenes/RoomScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1c1729',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: SCREEN_W,
    height: SCREEN_H,
  },
  // Order matters: later scenes draw on top (Room → HUD → mini games).
  scene: [BootScene, RoomScene, HUDScene, ...MINIGAME_SCENES, DiaryScene],
  // The diary uses real HTML (a text box) on top of the canvas.
  dom: { createContainer: true },
  banner: false,
});

// Handy for debugging in the browser console: window.game, window.GameState
Object.assign(window, { game, GameState });
