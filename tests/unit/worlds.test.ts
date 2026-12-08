import { beforeEach, describe, expect, it } from 'vitest';
import { nextLevel, registerLevel, WORLDS } from '@/levels/worlds';
import type { LevelDef } from '@/types';

const lastAuthoredId = WORLDS.flatMap((w) => w.levels).at(-1)!.id;

const runtimeStub: LevelDef = {
  id: 'ai-1',
  world: 99,
  name: 'Runtime',
  theme: 'meadow',
  playerStart: { x: 1, y: 1 },
  legend: { '#': 'solid' },
  map: ['##', '##'],
  objects: [],
};

describe('nextLevel', () => {
  beforeEach(() => {
    // registerLevel replaces by id; use a unique id each time is fine
  });

  it('does not return runtime levels after the last authored level', () => {
    registerLevel(runtimeStub);
    expect(nextLevel(lastAuthoredId)).toBeUndefined();
  });
});
