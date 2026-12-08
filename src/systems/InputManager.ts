import { ACTIONS, keyBindings, type Action } from '@/systems/KeyBindings';

/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same four intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`.
 */

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private touch = { left: false, right: false, down: false, jump: false };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLInputElement) return;
    if (!ACTIONS.some((action) => keyBindings.codes(action).includes(event.code))) return;
    // Only block Space scrolling. Do not preventDefault on movement keys —
    // Phaser ignores defaultPrevented keyboard events, which breaks Level Select.
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    if (keyBindings.codes('jump').includes(event.code)) this.jumpQueued = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.held.clear();
    this.jumpQueued = false;
    this.touch = { left: false, right: false, down: false, jump: false };
  };

  private isHeld(action: Action): boolean {
    return keyBindings.codes(action).some((code) => this.held.has(code));
  }

  get left(): boolean {
    return this.touch.left || this.isHeld('left');
  }

  get right(): boolean {
    return this.touch.right || this.isHeld('right');
  }

  get down(): boolean {
    return this.touch.down || this.isHeld('down');
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || this.isHeld('jump');
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  /** Called by on-screen touch buttons. */
  setTouch(action: 'left' | 'right' | 'down' | 'jump', down: boolean): void {
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
  }

  /** Drop transient state between levels so a held key does not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
