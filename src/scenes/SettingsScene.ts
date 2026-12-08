import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { LEVELS, settings, type LevelKey, type SettingKey } from '@/systems/Settings';
import { Menu, type MenuItem } from '@/ui/Menu';
import { TEXT, UI, label } from '@/ui/theme';

/** Opened over the title or the pause menu, and returns to whichever it was. */
export class SettingsScene extends Phaser.Scene {
  private from = '';
  private menu!: Menu;

  constructor() {
    super(SCENES.SETTINGS);
  }

  create(data: { from: string }): void {
    this.from = data.from;
    this.scene.bringToTop();
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, UI.ink, 0.95).setOrigin(0).setInteractive();
    label(this, GAME.WIDTH / 2, 38, 'SETTINGS', { size: 'title', bold: true });

    this.menu = new Menu(
      this,
      [
        this.bar('music', 'Music', 'How loud the music is.'),
        this.bar('sfx', 'Sound effects', 'Jumps, coins, hacks and typing.'),
        this.toggle('muted', 'Mute everything', 'Silence. You can also press M at any time.'),
        this.percent('speed', 'Game speed', 'Slow everything down for more time to react.'),
        this.toggle('assist', 'Endless hearts', 'Hits and falls never cost a heart.'),
        this.toggle(
          'invincible',
          'No damage',
          'Enemies and spikes cannot hurt BIT. Pits still can.',
        ),
        this.toggle('fastRam', 'Fast RAM', 'RAM refills twice as fast, so you can hack more.'),
        this.percent('text', 'Text size', 'Bigger hints, messages and speech bubbles.'),
        this.toggle('reducedMotion', 'Reduced motion', 'No screen shake, flashes or flicker.'),
        {
          label: 'Controls',
          help: 'Change the keys, or see the gamepad buttons.',
          value: () => '>',
          onSelect: () => {
            this.scene.launch(SCENES.CONTROLS, { from: SCENES.SETTINGS });
            this.scene.sleep();
          },
        },
        { label: 'Back', help: 'Saved automatically.', onSelect: () => this.close() },
      ],
      { x: GAME.WIDTH / 2, y: 86, width: 480, gap: 37, helpY: 488 },
    );

    label(this, GAME.WIDTH / 2, 520, '↑ ↓  choose     ← →  change     ESC  back', {
      size: 'small',
      mono: true,
      color: TEXT.off,
    }).setDepth(DEPTH.overlay);
    this.input.keyboard?.on('keydown-ESC', () => this.close());
  }

  override update(): void {
    this.menu.refresh();
  }

  private bar(key: LevelKey, name: string, help: string): MenuItem {
    const { max } = LEVELS[key];
    return {
      label: name,
      help,
      value: () => '█'.repeat(settings.level(key)) + '░'.repeat(max - settings.level(key)),
      onAdjust: (direction) => settings.nudge(key, direction),
    };
  }

  private percent(key: LevelKey, name: string, help: string): MenuItem {
    return {
      label: name,
      help,
      value: () => `${settings.level(key)}%`,
      onAdjust: (direction) => settings.nudge(key, direction),
    };
  }

  private toggle(key: SettingKey, name: string, help: string): MenuItem {
    return {
      label: name,
      help,
      value: () => (settings.get(key) ? 'ON' : 'OFF'),
      onAdjust: () => settings.toggle(key),
    };
  }

  private close(): void {
    this.scene.wake(this.from);
    this.scene.stop();
  }
}
