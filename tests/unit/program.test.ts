import { describe, expect, it } from 'vitest';
import { HackSystem, PATCH_DURATION } from '@/hack/HackSystem';
import { PATCH_INFO, parseProgram } from '@/hack/program';
import { PATCHES } from '@/hack/types';

describe('parseProgram', () => {
  it.each([
    ['make me giant', ['hero.big']],
    ['slow the enemies', ['enemies.slow']],
    ['make enemies fast', ['enemies.fast']],
    ['freeze', ['freeze']],
    ['slow the enemies and float', ['enemies.slow', 'float']],
    ['slow them then let me fly', ['enemies.slow', 'float']],
    ['open the door, make me fast', ['open', 'hero.fast']],
    ['freeze the big bugs', ['freeze']],
    ['freeze and freeze', ['freeze']],
  ])('compiles %s', (text, steps) => {
    expect(parseProgram(text)).toEqual(steps);
  });

  it.each([
    'freeze and dance',
    'slow me',
    'freeze and float and open',
    'make me giant and make enemies fast',
    "don't make me giant",
    'and',
    '',
  ])('leaves %j to the AI', (text) => {
    expect(parseProgram(text)).toBeNull();
  });

  it('understands every example shown in the terminal', () => {
    for (const patch of PATCHES) expect(parseProgram(PATCH_INFO[patch].example)).toEqual([patch]);
  });
});

describe('patches in HackSystem', () => {
  it('costs RAM, expires and replaces the current patch', () => {
    const system = new HackSystem();
    expect(system.applyPatch('hero.big')).toEqual({ ok: true });
    expect(system.ram).toBe(2);
    system.update(PATCH_DURATION - 1);
    expect(system.patch).toBe('hero.big');
    system.applyPatch('enemies.slow');
    expect(system.patch).toBe('enemies.slow');
    expect(system.patchRemaining).toBe(PATCH_DURATION);
    system.update(PATCH_DURATION);
    expect(system.patch).toBeNull();
  });

  it('refuses a program it cannot finish', () => {
    const system = new HackSystem();
    expect(system.canRun(['freeze', 'open'], false)).toEqual({ ok: false, reason: 'no-target' });
    system.execute('freeze', false);
    system.execute('float', false);
    expect(system.canRun(['bridge', 'hero.big'], true)).toEqual({ ok: false, reason: 'ram' });
    expect(system.ram).toBe(1);
  });
});
