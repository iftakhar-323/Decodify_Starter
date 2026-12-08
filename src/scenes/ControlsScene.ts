import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { ACTIONS, keyBindings, keyName, type Action } from '@/systems/KeyBindings';
import { Menu } from '@/ui/Menu';
import { TEXT, UI, label } from '@/ui/theme';

const NAMES: Record<Action, string> = {
  left: 'Move left',
  right: 'Move right',
  down: 'Drop down',
  jump: 'Jump',
  hack: 'Open terminal',
};

const READY = 'Pick an action, press ENTER, then press the new key.';

export class ControlsScene extends Phaser.Scene {
  private waiting: Action | null = null;
  private menu!: Menu;
  private status!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.CONTROLS);
  }

  create(): void {
    this.waiting = null;
    this.scene.bringToTop();
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, UI.ink, 1).setOrigin(0).setInteractive();
    label(this, GAME.WIDTH / 2, 46, 'CONTROLS', { size: 'title', bold: true });

    // Added before the menu, so the key that is being captured never reaches it.
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => this.onKey(event));
    this.menu = new Menu(
      this,
      [
        ...ACTIONS.map((action) => ({
          label: NAMES[action],
          value: () => (this.waiting === action ? '...' : keyName(keyBindings.key(action))),
          onSelect: () => this.capture(action),
        })),
        {
          label: 'Reset to default',
          onSelect: () => {
            keyBindings.reset();
            this.menu.refresh();
          },
        },
        { label: 'Back', onSelect: () => this.close() },
      ],
      { x: GAME.WIDTH / 2, y: 106, width: 420, gap: 46 },
    );
    this.status = label(this, GAME.WIDTH / 2, 432, READY, { color: TEXT.gold });
    label(
      this,
      GAME.WIDTH / 2,
      482,
      'The arrow keys always move.\nGamepad:  A jump / confirm    X hack    B back    START pause',
      { size: 'small', color: TEXT.soft, wrap: 700 },
    );
  }

  private capture(action: Action): void {
    this.waiting = action;
    this.menu.enabled = false;
    this.status.setText(`Press a key for "${NAMES[action]}". ESC cancels.`);
    this.menu.refresh();
  }

  private onKey(event: KeyboardEvent): void {
    if (!this.waiting) {
      if (event.code === 'Escape') this.close();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Escape') this.status.setText(READY);
    else if (keyBindings.rebind(this.waiting, event.code)) this.status.setText('Saved.');
    else {
      this.status.setText(`${keyName(event.code)} is already used by the game. Try another key.`);
      return;
    }
    this.waiting = null;
    this.menu.refresh();
    // Let this key press finish before the menu listens again.
    this.time.delayedCall(0, () => (this.menu.enabled = true));
  }

  private close(): void {
    this.scene.wake(SCENES.SETTINGS);
    this.scene.stop();
  }
}
