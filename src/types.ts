/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

import type { HackFailure, HackOp, HackStep, PatchId, TimedHackOp } from '@/hack/types';

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
}

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'circuit' | 'core';

/** Theme colours + which tile textures to draw. */
export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
  tileTop: string;
  tileLight: string;
  tileBody: string;
  /** Circuit-board look instead of hills and clouds. */
  digital?: boolean;
}

export type DeathCause = 'pit' | 'spike' | 'enemy';

export interface DeathRecord {
  cause: DeathCause;
  tileX: number;
}

export interface Checkpoint {
  x: number;
  y: number;
  coins: number;
  score: number;
  levelCoins: number;
  consumed: number[];
}

export type SfxName =
  | 'jump'
  | 'coin'
  | 'stomp'
  | 'hurt'
  | 'spring'
  | 'hack'
  | 'error'
  | 'checkpoint'
  | 'key'
  | 'select'
  | 'heart'
  | 'win';

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'game:over': { levelId: string; coins: number; score: number };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };
  checkpoint: { x: number; y: number };
  sfx: { name: SfxName };
  'hack:preview': { steps: HackStep[] };
  'hack:submit': { text: string };
  'hack:op': { op: HackOp };
  'hack:run': { op: HackOp };
  'hack:failed': { reason: HackFailure | 'unknown' };
  'hack:ended': { op: TimedHackOp };
  'patch:changed': { patch: PatchId | null };
  'ram:changed': { ram: number; max: number };
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  deaths?: number;
  hacks?: number;
  timeMs?: number;
  totalCoins?: number;
}
