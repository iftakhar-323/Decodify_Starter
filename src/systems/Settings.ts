import type { StorageLike } from '@/systems/SaveManager';

export type { StorageLike };

export type SettingKey = 'muted' | 'assist' | 'reducedMotion';

const STORAGE_KEY = 'decodify.settings.v1';

type SettingsData = Record<SettingKey, boolean>;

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
    reducedMotion: defaultReducedMotion(),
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
        reducedMotion:
          typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : base.reducedMotion,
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

  toggle(key: SettingKey): boolean {
    this.data[key] = !this.data[key];
    this.persist();
    return this.data[key];
  }
}

export const settings = new Settings();
