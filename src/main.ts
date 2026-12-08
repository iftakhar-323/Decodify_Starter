import Phaser from 'phaser';
// Side-effect import: registers every entity type used by level JSON.
import '@/content';

import { GAME } from '@/config/game';
import { TUNING } from '@/config/physics';
import { BootScene, PreloadScene, TitleScene } from '@/scenes/BootScene';
import { GameScene } from '@/scenes/GameScene';
import { HudScene } from '@/scenes/HudScene';
import { LevelSelectScene } from '@/scenes/LevelSelectScene';
import { PauseScene } from '@/scenes/PauseScene';
import { ResultScene } from '@/scenes/ResultScene';
import { ControlsScene } from '@/scenes/ControlsScene';
import { SettingsScene } from '@/scenes/SettingsScene';
import { TerminalScene } from '@/scenes/TerminalScene';
import { synth } from '@/audio/Synth';
import { GamepadKeys } from '@/systems/Gamepad';
import { settings } from '@/systems/Settings';
import { SCENES } from '@/config/game';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: '#0d1117',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    // index.html centres the canvas. Doing it here too pushes it off centre.
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: TUNING.gravity },
      // Flip this to true to see every collision body. Very useful.
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    TitleScene,
    LevelSelectScene,
    GameScene,
    HudScene,
    PauseScene,
    ResultScene,
    TerminalScene,
    SettingsScene,
    ControlsScene,
  ],
};

const game = new Phaser.Game(config);

declare global {
  interface Window {
    /** Exposed for Playwright and for poking at the game in devtools. */
    __DECODIFY__?: Phaser.Game;
  }
}

window.__DECODIFY__ = game;

// Phaser handles each key event at once but keeps it queued until the frame
// ends, then replays the queue on the next event. On a slow frame one quick
// press counted twice, so drop what was already handled before a new one comes.
for (const type of ['keydown', 'keyup']) {
  window.addEventListener(
    type,
    () => {
      // `queue` is public at runtime but missing from Phaser's type file.
      const keyboard = game.input?.keyboard as unknown as { queue: KeyboardEvent[] } | null;
      if (keyboard) keyboard.queue = [];
    },
    { capture: true },
  );
}
new GamepadKeys(game);

synth.mount();

window.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key !== 'm' && event.key !== 'M') return;
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
  const active = game.scene.getScenes(true);
  if (active.some((scene) => scene.scene.key === SCENES.TERMINAL)) return;
  settings.toggle('muted');
});

export default game;
