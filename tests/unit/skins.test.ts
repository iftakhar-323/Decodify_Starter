import { describe, expect, it } from 'vitest';
import { SKINS, nextSkin, skinAt, skinGoal } from '@/content/skins';
import { allLevels } from '@/levels/worlds';

describe('skins', () => {
  it('can all be earned with the coins in the game', () => {
    const total = allLevels()
      .flatMap((level) => level.objects ?? [])
      .filter((object) => object.type === 'coin').length;
    expect(Math.max(...SKINS.map((skin) => skin.coins))).toBeLessThanOrEqual(total);
  });

  it('never gives out a locked or unknown skin', () => {
    expect(skinAt(1, 19).name).toBe('Classic');
    expect(skinAt(1, 20).name).toBe('Mint');
    expect(skinAt(99, 999).name).toBe('Classic');
  });

  it('cycles only through unlocked skins', () => {
    expect(nextSkin(0, 0)).toBe(0);
    expect(nextSkin(0, 50)).toBe(1);
    expect(nextSkin(2, 50)).toBe(0);
    expect(skinGoal(10)).toBe('Mint in 10 coins');
  });
});
