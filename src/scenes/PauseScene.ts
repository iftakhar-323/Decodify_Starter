import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { synth } from '@/audio/Synth';
import { input } from '@/systems/InputManager';
import { Menu } from '@/ui/Menu';
import { TEXT, UI, label } from '@/ui/theme';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();
    synth.setPaused(true);
    this.scene.bringToTop();

    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, UI.ink, 0.8).setOrigin(0).setInteractive();
    label(this, GAME.WIDTH / 2, 120, 'PAUSED', { size: 'title', bold: true });

    new Menu(
      this,
      [
        { label: 'Resume', onSelect: () => this.resume() },
        { label: 'Restart level', onSelect: () => this.restart() },
        { label: 'Settings', onSelect: () => this.openSettings() },
        { label: 'Quit to level select', onSelect: () => this.leaveTo(SCENES.LEVEL_SELECT) },
      ],
      { x: GAME.WIDTH / 2, y: 196, gap: 56 },
    );

    label(this, GAME.WIDTH / 2, 470, 'ESC  resume     R  restart     Q  quit     M  mute', {
      size: 'small',
      mono: true,
      color: TEXT.soft,
    });

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.leaveTo(SCENES.LEVEL_SELECT));

    this.events.once('shutdown', () => synth.setPaused(false));
  }

  private openSettings(): void {
    this.scene.launch(SCENES.SETTINGS, { from: SCENES.PAUSE });
    this.scene.sleep();
  }

  private resume(): void {
    input.clearTransient();
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    this.leaveTo(SCENES.GAME, { levelId: this.levelId, respawn: false });
  }

  private leaveTo(key: string, data?: object): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(key, data);
  }
}
