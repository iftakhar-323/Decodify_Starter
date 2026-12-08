import type { StorageLike } from '@/systems/SaveManager';

export type { StorageLike };

export type SettingKey = 'muted' | 'assist' | 'invincible' | 'fastRam' | 'reducedMotion';

const STORAGE_KEY = 'decodify.settings.v1';

/** Stepped settings with their limits. Volumes are 0 to 10; speed and text are percent. */
export const LEVELS = {
  music: { min: 0, max: 10, step: 1, initial: 7 },
  sfx: { min: 0, max: 10, step: 1, initial: 7 },
  speed: { min: 60, max: 100, step: 10, initial: 100 },
  text: { min: 100, max: 140, step: 20, initial: 100 },
} as const;
export type LevelKey = keyof typeof LEVELS;

type SettingsData = Record<SettingKey, boolean> & Record<LevelKey, number>;

function readLevel(key: LevelKey, value: unknown): number {
  const { min, max, initial } = LEVELS[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : initial;
}

function defaultReducedMotion(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function defaults(): SettingsData {
  return {
    muted: false,
    assist: false,
    invincible: false,
    fastRam: false,
    reducedMotion: defaultReducedMotion(),
    music: LEVELS.music.initial,
    sfx: LEVELS.sfx.initial,
    speed: LEVELS.speed.initial,
    text: LEVELS.text.initial,
  };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export class Settings {
  private data: SettingsData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SettingsData {
    const base = defaults();
    if (!this.storage) return base;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw) as Partial<SettingsData>;
      return {
        muted: Boolean(parsed.muted),
        assist: Boolean(parsed.assist),
        invincible: Boolean(parsed.invincible),
        fastRam: Boolean(parsed.fastRam),
        reducedMotion:
          typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : base.reducedMotion,
        music: readLevel('music', parsed.music),
        sfx: readLevel('sfx', parsed.sfx),
        speed: readLevel('speed', parsed.speed),
        text: readLevel('text', parsed.text),
      };
    } catch {
      return base;
    }
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore quota / private mode
    }
  }

  get(key: SettingKey): boolean {
    return this.data[key];
  }

  level(key: LevelKey): number {
    return this.data[key];
  }

  /** Move a stepped setting by one step, staying inside its limits. */
  nudge(key: LevelKey, direction: 1 | -1): number {
    this.data[key] = readLevel(key, this.data[key] + LEVELS[key].step * direction);
    this.persist();
    return this.data[key];
  }

  toggle(key: SettingKey): boolean {
    this.data[key] = !this.data[key];
    this.persist();
    return this.data[key];
  }
}

export const settings = new Settings();
