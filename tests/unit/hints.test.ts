import { describe, expect, it } from 'vitest';
import { pickHint } from '@/hack/hints';
import type { DeathRecord, SpawnSpec } from '@/types';

describe('pickHint', () => {
  it('returns null with only one death', () => {
    const log: DeathRecord[] = [{ cause: 'pit', tileX: 10 }];
    expect(pickHint(log, [])).toBeNull();
  });

  it('returns a pit hint when two deaths share a cause within 6 tiles', () => {
    const log: DeathRecord[] = [
      { cause: 'pit', tileX: 8 },
      { cause: 'pit', tileX: 12 },
    ];
    const hint = pickHint(log, []);
    expect(hint).toBe('Run up first, and hold jump for the full distance.');
  });

  it('suggests BRIDGE when a phantom is near the latest pit death', () => {
    const log: DeathRecord[] = [
      { cause: 'pit', tileX: 5 },
      { cause: 'pit', tileX: 10 },
    ];
    const objects: SpawnSpec[] = [{ type: 'phantom', x: 18, y: 8, w: 3 }];
    expect(pickHint(log, objects)).toBe('Those outlines are real code. Try BRIDGE.');
  });

  it('returns null when the last two deaths are far apart', () => {
    const log: DeathRecord[] = [
      { cause: 'spike', tileX: 2 },
      { cause: 'spike', tileX: 32 },
    ];
    expect(pickHint(log, [])).toBeNull();
  });

  it('returns spike hint for repeated spike deaths', () => {
    const log: DeathRecord[] = [
      { cause: 'spike', tileX: 4 },
      { cause: 'spike', tileX: 6 },
    ];
    expect(pickHint(log, [])).toBe('Spikes obey commands too. Try DISARM or FLOAT.');
  });

  it('returns enemy hint for repeated enemy deaths', () => {
    const log: DeathRecord[] = [
      { cause: 'enemy', tileX: 20 },
      { cause: 'enemy', tileX: 22 },
    ];
    expect(pickHint(log, [])).toBe('Too fast? FREEZE makes them harmless.');
  });
});
