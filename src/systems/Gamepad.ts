import type Phaser from 'phaser';
import { SCENES } from '@/config/game';
import { keyBindings } from '@/systems/KeyBindings';

const KEY_CODES: Record<string, number> = {
  Tab: 9,
  Enter: 13,
  Escape: 27,
  Space: 32,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
};

const STICK = 0.5;

/**
 * Turns a standard gamepad into key presses, so every menu, the terminal and
 * the hero work with a controller without knowing that it exists.
 */
export class GamepadKeys {
  /** The key each held button pressed, so its release always matches. */
  private held = new Map<string, string>();

  constructor(private game: Phaser.Game) {
    game.events.on('step', () => this.poll());
  }

  private poll(): void {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = [...pads].find((p) => p?.connected);
    if (!pad) {
      for (const button of [...this.held.keys()]) this.set(button, false, '');
      return;
    }
    const playing = this.game.scene.isActive(SCENES.GAME);
    const typing = document.activeElement instanceof HTMLInputElement;
    const pressed = (index: number): boolean => pad.buttons[index]?.pressed === true;
    const x = pad.axes[0] ?? 0;
    const y = pad.axes[1] ?? 0;

    this.set('A', pressed(0), playing ? keyBindings.key('jump') : 'Enter');
    this.set('B', pressed(1) && !playing, 'Escape');
    this.set('X', pressed(2) || pressed(3), playing ? keyBindings.key('hack') : '');
    this.set('start', pressed(9), 'Escape');
    this.set('left', pressed(14) || x < -STICK, typing ? 'shift+Tab' : 'ArrowLeft');
    this.set('right', pressed(15) || x > STICK, typing ? 'Tab' : 'ArrowRight');
    // Pushing the stick up must not jump by accident.
    this.set('up', pressed(12) || (!playing && y < -STICK), 'ArrowUp');
    this.set('down', pressed(13) || y > STICK, 'ArrowDown');
  }

  private set(button: string, down: boolean, key: string): void {
    const current = this.held.get(button);
    if (down === (current !== undefined)) return;
    if (down) {
      this.held.set(button, key);
      this.send('keydown', key);
    } else {
      this.held.delete(button);
      this.send('keyup', current ?? '');
    }
  }

  private send(type: 'keydown' | 'keyup', key: string): void {
    if (key === '') return;
    const code = key.replace('shift+', '');
    const keyCode = KEY_CODES[code] ?? code.charCodeAt(code.length - 1);
    const event = new KeyboardEvent(type, {
      code,
      key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code,
      shiftKey: key !== code,
      bubbles: true,
      cancelable: true,
    });
    // Phaser still reads the old keyCode field, which the constructor ignores.
    Object.defineProperty(event, 'keyCode', { value: keyCode });
    const target = document.activeElement;
    (target instanceof HTMLInputElement ? target : window).dispatchEvent(event);
  }
}
