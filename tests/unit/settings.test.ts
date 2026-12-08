import { describe, expect, it, vi } from 'vitest';
import { Settings, type StorageLike } from '@/systems/Settings';

function memoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe('Settings', () => {
  it('defaults muted, assist and reducedMotion to false in Node', () => {
    const settings = new Settings(null);
    expect(settings.get('muted')).toBe(false);
    expect(settings.get('assist')).toBe(false);
    expect(settings.get('reducedMotion')).toBe(false);
  });

  it('persists toggles across instances', () => {
    const storage = memoryStorage();
    const first = new Settings(storage);
    first.toggle('assist');
    expect(first.get('assist')).toBe(true);

    const second = new Settings(storage);
    expect(second.get('assist')).toBe(true);
  });

  it('recovers from corrupt JSON', () => {
    const storage = memoryStorage();
    storage.setItem('decodify.settings.v1', '{bad');
    const settings = new Settings(storage);
    expect(settings.get('muted')).toBe(false);
  });

  it('works with null storage', () => {
    const settings = new Settings(null);
    settings.toggle('muted');
    expect(settings.get('muted')).toBe(true);
  });

  it('clamps, steps and persists volumes and speed', () => {
    const storage = memoryStorage();
    const settings = new Settings(storage);
    expect(settings.level('music')).toBe(7);
    for (let i = 0; i < 20; i++) settings.nudge('music', -1);
    expect(settings.level('music')).toBe(0);
    settings.nudge('speed', 1);
    expect(settings.level('speed')).toBe(100);
    expect(new Settings(storage).level('music')).toBe(0);
  });

  it('keeps old saves and repairs bad numbers', () => {
    const storage = memoryStorage();
    storage.setItem('decodify.settings.v1', '{"assist":true,"music":"loud","speed":5}');
    const settings = new Settings(storage);
    expect(settings.get('assist')).toBe(true);
    expect(settings.level('music')).toBe(7);
    expect(settings.level('speed')).toBe(60);
  });
});
