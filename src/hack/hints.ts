import type { DeathRecord, SpawnSpec } from '@/types';

const MAX_DEATH_DISTANCE = 6;
const OBJECT_RADIUS_TILES = 12;

function phantomNear(tileX: number, objects: SpawnSpec[]): boolean {
  for (const obj of objects) {
    if (obj.type !== 'phantom') continue;
    const px = obj.x;
    const width = typeof obj.w === 'number' ? obj.w : 1;
    const left = px;
    const right = px + width;
    if (tileX >= left - OBJECT_RADIUS_TILES && tileX <= right + OBJECT_RADIUS_TILES) {
      return true;
    }
  }
  return false;
}

/** Adaptive hint from the last two deaths on this level. */
export function pickHint(log: DeathRecord[], objects: SpawnSpec[]): string | null {
  if (log.length < 2) return null;

  const prev = log[log.length - 2]!;
  const latest = log[log.length - 1]!;
  if (prev.cause !== latest.cause) return null;
  if (Math.abs(prev.tileX - latest.tileX) > MAX_DEATH_DISTANCE) return null;

  switch (latest.cause) {
    case 'pit':
      return phantomNear(latest.tileX, objects)
        ? 'Those outlines are real code. Try BRIDGE.'
        : 'Run up first, and hold jump for the full distance.';
    case 'spike':
      return 'Spikes obey commands too. Try DISARM or FLOAT.';
    case 'enemy':
      return 'Too fast? FREEZE makes them harmless.';
    default:
      return null;
  }
}
