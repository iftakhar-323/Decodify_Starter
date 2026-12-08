import { SAVE_KEY } from '@/config/game';
import { betterGrade, type Grade } from '@/utils/grade';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  grade?: Grade;
  coins: number;
  score: number;
  timeMs?: number;
}

export interface SaveData {
  version: 1;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
  /** Level ids where a source fragment was collected and the level completed. */
  fragments?: string[];
  /** Index into SKINS. */
  skin?: number;
}

const DEFAULT_UNLOCKED = ['1-1'];

function defaultSave(): SaveData {
  return { version: 1, unlocked: [...DEFAULT_UNLOCKED], best: {}, fragments: [] };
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

/**
 * Progress persistence. Deliberately boring: one JSON blob, one version field.
 *
 * If you add fields later, bump `version` and extend `migrate()` so old saves
 * keep working instead of silently resetting a participant's progress.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.migrate(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: Partial<SaveData>): SaveData {
    if (raw.version !== 1) return defaultSave();
    return {
      version: 1,
      unlocked:
        Array.isArray(raw.unlocked) && raw.unlocked.length > 0
          ? [...new Set([...DEFAULT_UNLOCKED, ...raw.unlocked])]
          : [...DEFAULT_UNLOCKED],
      best: raw.best && typeof raw.best === 'object' ? raw.best : {},
      fragments: Array.isArray(raw.fragments) ? [...raw.fragments] : [],
      skin: typeof raw.skin === 'number' ? raw.skin : 0,
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
      fragments: [...(this.data.fragments ?? [])],
    };
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    let timeMs = previous?.timeMs;
    if (entry.timeMs !== undefined) {
      timeMs = timeMs === undefined ? entry.timeMs : Math.min(timeMs, entry.timeMs);
    }
    const grade = betterGrade(previous?.grade, entry.grade);
    this.data.best[levelId] = {
      ...(grade ? { grade } : {}),
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
      ...(timeMs !== undefined ? { timeMs } : {}),
    };
    this.persist();
  }

  recordFragment(levelId: string): void {
    if (!this.data.fragments) this.data.fragments = [];
    if (this.data.fragments.includes(levelId)) return;
    this.data.fragments.push(levelId);
    this.persist();
  }

  hasFragment(levelId: string): boolean {
    return (this.data.fragments ?? []).includes(levelId);
  }

  allFragments(): boolean {
    return (this.data.fragments ?? []).length >= 5;
  }

  /** Best coins of every level added up, so replaying cannot farm it. */
  get totalCoins(): number {
    return Object.values(this.data.best).reduce((sum, entry) => sum + (entry.coins || 0), 0);
  }

  get skin(): number {
    return this.data.skin ?? 0;
  }

  setSkin(index: number): void {
    this.data.skin = index;
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
