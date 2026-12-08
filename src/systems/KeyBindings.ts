import type { StorageLike } from '@/systems/SaveManager';

export const ACTIONS = ['left', 'right', 'down', 'jump', 'hack'] as const;
export type Action = (typeof ACTIONS)[number];

const STORAGE_KEY = 'decodify.keys.v1';

const DEFAULTS: Record<Action, string> = {
  left: 'KeyA',
  right: 'KeyD',
  down: 'KeyS',
  jump: 'Space',
  hack: 'KeyE',
};

/** These always work too, unless the player gives the key another job. */
const EXTRAS: Record<Action, readonly string[]> = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  down: ['ArrowDown'],
  jump: ['ArrowUp', 'KeyW', 'KeyZ'],
  hack: [],
};

/** Keys with a fixed job in the game or the browser. */
const RESERVED =
  /^(Escape|Enter|NumpadEnter|Tab|Backquote|KeyM|KeyP|KeyR|F\d+|Meta.*|Control.*|Alt.*)$/;

function detectStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export class KeyBindings {
  private keys: Record<Action, string>;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.keys = this.load();
  }

  key(action: Action): string {
    return this.keys[action];
  }

  /** Every key code that triggers an action. */
  codes(action: Action): string[] {
    const taken = Object.values(this.keys);
    return [this.keys[action], ...EXTRAS[action].filter((code) => !taken.includes(code))];
  }

  /** Give an action a new key. If another action had it, the two swap. */
  rebind(action: Action, code: string): boolean {
    if (code === '' || RESERVED.test(code)) return false;
    const owner = ACTIONS.find((other) => this.keys[other] === code);
    if (owner) this.keys[owner] = this.keys[action];
    this.keys[action] = code;
    this.persist();
    return true;
  }

  reset(): void {
    this.keys = { ...DEFAULTS };
    this.persist();
  }

  private load(): Record<Action, string> {
    try {
      const saved = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? '{}') as Record<
        string,
        unknown
      >;
      const keys = { ...DEFAULTS };
      for (const action of ACTIONS) {
        const code = saved[action];
        if (typeof code === 'string' && code !== '' && !RESERVED.test(code)) keys[action] = code;
      }
      // A damaged save could put two actions on one key, so check the result.
      return new Set(Object.values(keys)).size === ACTIONS.length ? keys : { ...DEFAULTS };
    } catch {
      return { ...DEFAULTS };
    }
  }

  private persist(): void {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.keys));
    } catch {
      // Private mode or full storage: the keys still work until reload.
    }
  }
}

const NAMES: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'SPACE',
};

/** "KeyA" to "A", "Digit1" to "1", for showing on screen. */
export function keyName(code: string): string {
  return NAMES[code] ?? code.replace(/^(Key|Digit)/, '').toUpperCase();
}

export const keyBindings = new KeyBindings();
