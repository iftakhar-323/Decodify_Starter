import { describe, expect, it } from 'vitest';
import { KeyBindings, keyName } from '@/systems/KeyBindings';

function storageWith(value: string | null) {
  let data = value;
  return {
    getItem: () => data,
    setItem: (_key: string, next: string) => void (data = next),
    removeItem: () => void (data = null),
  };
}

describe('KeyBindings', () => {
  it('saves a new key and drops the old one', () => {
    const storage = storageWith(null);
    expect(new KeyBindings(storage).rebind('hack', 'KeyF')).toBe(true);
    expect(new KeyBindings(storage).codes('hack')).toEqual(['KeyF']);
  });

  it('swaps when the key is already taken', () => {
    const keys = new KeyBindings(null);
    keys.rebind('jump', 'KeyE');
    expect(keys.key('jump')).toBe('KeyE');
    expect(keys.key('hack')).toBe('Space');
  });

  it('takes a spare key away from its old action', () => {
    const keys = new KeyBindings(null);
    keys.rebind('hack', 'KeyW');
    expect(keys.codes('jump')).not.toContain('KeyW');
  });

  it('refuses keys the game needs', () => {
    const keys = new KeyBindings(null);
    for (const code of ['Escape', 'Enter', 'KeyR', 'F5', '']) {
      expect(keys.rebind('hack', code)).toBe(false);
    }
  });

  it.each(['{bad', 'null', '{"left":"KeyD"}', '{"hack":7}'])('recovers from %j', (raw) => {
    const keys = new KeyBindings(storageWith(raw));
    expect(keys.key('left')).toBe('KeyA');
    expect(keys.key('hack')).toBe('KeyE');
  });

  it('names keys for people', () => {
    expect([keyName('KeyA'), keyName('ArrowLeft'), keyName('Digit1')]).toEqual(['A', '←', '1']);
  });
});
