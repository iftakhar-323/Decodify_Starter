import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { synth } from '@/audio/Synth';
import { settings, type SettingKey } from '@/systems/Settings';
import { Button } from '@/ui/Button';
import { input } from '@/systems/InputManager';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';
  private toggleLabels = new Map<SettingKey, Phaser.GameObjects.Text>();

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();
    synth.setPaused(true);
    this.scene.bringToTop();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 108, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 188, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    }).setDepth(DEPTH.overlay);
    new Button(this, GAME.WIDTH / 2, 242, 'Restart level', {
      onClick: () => this.restart(),
    }).setDepth(DEPTH.overlay);
    new Button(this, GAME.WIDTH / 2, 296, 'Quit to level select', {
      onClick: () => this.quit(),
    }).setDepth(DEPTH.overlay);

    this.addSettingToggle('muted', 354, 'Sound');
    this.addSettingToggle('assist', 402, 'Assist');
    this.addSettingToggle('reducedMotion', 450, 'Reduced motion');

    this.add
      .text(GAME.WIDTH / 2, 506, 'ESC / P  resume      R  restart      Q  quit      M  mute', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());

    this.events.once('shutdown', () => synth.setPaused(false));
  }

  private addSettingToggle(key: SettingKey, y: number, label: string): void {
    const row = this.add
      .rectangle(GAME.WIDTH / 2, y, 360, 36, 0x16202e, 0.95)
      .setStrokeStyle(2, 0xffffff, 0.2)
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2 - 150, y, label, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#dbe7ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.overlay);

    const state = this.add
      .text(GAME.WIDTH / 2 + 150, y, '', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#7ef2d0',
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.overlay);

    this.toggleLabels.set(key, state);
    this.refreshToggle(key);

    row.on('pointerdown', () => {
      settings.toggle(key);
      this.refreshToggle(key);
    });
  }

  private refreshToggle(key: SettingKey): void {
    const label = this.toggleLabels.get(key);
    if (!label) return;
    const on = settings.get(key);
    if (key === 'muted') label.setText(on ? 'OFF' : 'ON');
    else label.setText(on ? 'ON' : 'OFF');
  }

  private resume(): void {
    input.clearTransient();
    synth.setPaused(false);
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId, respawn: false });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
