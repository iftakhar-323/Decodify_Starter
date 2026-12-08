import { describe, expect, it } from 'vitest';
import { HackSystem, RAM_MAX } from '@/hack/HackSystem';

describe('HackSystem', () => {
  it('starts at max RAM and rejects a fourth hack', () => {
    const sys = new HackSystem();
    expect(sys.ram).toBe(RAM_MAX);
    expect(sys.execute('freeze', true).ok).toBe(true);
    expect(sys.execute('bridge', true).ok).toBe(true);
    expect(sys.execute('float', true).ok).toBe(true);
    expect(sys.ram).toBe(0);
    expect(sys.execute('disarm', true)).toEqual({ ok: false, reason: 'ram' });
  });

  it('open without a target costs nothing', () => {
    const sys = new HackSystem();
    expect(sys.execute('open', false)).toEqual({ ok: false, reason: 'no-target' });
    expect(sys.ram).toBe(3);
  });

  it('regenerates RAM over time without exceeding the max', () => {
    const sys = new HackSystem();
    sys.execute('freeze', true);
    sys.update(4000);
    expect(sys.ram).toBe(3);
    sys.update(60000);
    expect(sys.ram).toBe(3);
  });

  it('ends timed hacks and reports them from update', () => {
    const sys = new HackSystem();
    sys.execute('freeze', false);
    expect(sys.isActive('freeze')).toBe(true);
    expect(sys.update(5999)).toEqual([]);
    expect(sys.isActive('freeze')).toBe(true);
    expect(sys.update(1)).toEqual(['freeze']);
    expect(sys.isActive('freeze')).toBe(false);
  });

  it('re-running bridge resets duration and spends RAM after regen', () => {
    const sys = new HackSystem();
    sys.execute('bridge', true);
    sys.update(5000);
    // 4000 ms regenerated +1 → ram back to 3, then execute spends 1 → 2
    expect(sys.execute('bridge', true).ok).toBe(true);
    expect(sys.remaining('bridge')).toBe(8000);
    expect(sys.ram).toBe(2);
  });
});
