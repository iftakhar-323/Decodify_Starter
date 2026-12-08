import { describe, expect, it } from 'vitest';
import { Trail } from '@/utils/trail';

describe('Trail', () => {
  it('samples delayed positions and clears', () => {
    const trail = new Trail(1500);
    trail.push(0, 0, 0);
    trail.push(1000, 100, 0);
    expect(trail.sample(1499)).toBeNull();
    expect(trail.sample(1500)).toEqual({ x: 0, y: 0 });
    expect(trail.sample(2500)).toEqual({ x: 100, y: 0 });
    trail.clear();
    expect(trail.sample(2500)).toBeNull();
  });
});
