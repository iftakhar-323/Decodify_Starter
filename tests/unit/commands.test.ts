import { describe, expect, it } from 'vitest';
import { parseCommand } from '@/hack/commands';

describe('parseCommand', () => {
  it('matches exact and keyword phrases', () => {
    expect(parseCommand('FREEZE')).toBe('freeze');
    expect(parseCommand('stun the bugs!')).toBe('freeze');
    expect(parseCommand('build a floor')).toBe('bridge');
    expect(parseCommand('unlock that door')).toBe('open');
    expect(parseCommand('moon gravity please')).toBe('float');
    expect(parseCommand('kill the spikes')).toBe('disarm');
  });

  it('returns null for ambiguous, negated, empty or unknown text', () => {
    expect(parseCommand('open a path')).toBeNull();
    expect(parseCommand("don't freeze")).toBeNull();
    expect(parseCommand('')).toBeNull();
    expect(parseCommand('hello')).toBeNull();
    expect(parseCommand('reopen')).toBeNull();
    expect(parseCommand('opne')).toBeNull();
    expect(parseCommand('right')).toBeNull();
  });

  it('accepts small typos on freeze/bridge/float/disarm', () => {
    expect(parseCommand('frezee')).toBe('freeze');
    expect(parseCommand('brigde')).toBe('bridge');
    expect(parseCommand('disram')).toBe('disarm');
    expect(parseCommand('flot')).toBe('float');
  });
});
