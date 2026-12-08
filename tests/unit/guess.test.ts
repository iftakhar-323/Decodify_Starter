import { describe, expect, it } from 'vitest';
import { guessIntent, offlineAdvice } from '@/hack/guess';
import { parseProgram } from '@/hack/program';

describe('guessIntent', () => {
  it.each([
    ['those purple things scare me', ['enemy.walker'], 'freeze'],
    ['I need somewhere to stand', ['phantom'], 'bridge'],
    ['get me through that red beam', ['gate'], 'open'],
    ['I want to climb higher', [], 'float'],
    ['ouch, so pointy', ['spike'], 'disarm'],
    ['I want to smash everything', ['enemy.walker'], 'hero.big'],
  ])('reads %j', (text, nearby, step) => {
    // Only sentences the exact parser rejects reach the guesser.
    expect(parseProgram(text)).toBeNull();
    expect(guessIntent(text, nearby)?.steps).toEqual([step]);
  });

  it('uses what is nearby to break a tie', () => {
    expect(guessIntent('stop this red', [])).toBeNull();
    expect(guessIntent('stop this red', ['gate'])?.steps).toEqual(['open']);
  });

  it.each(['', 'banana', "don't stop them", 'what is love'])('gives up on %j', (text) => {
    expect(guessIntent(text, ['gate'])).toBeNull();
  });

  it('advises about the closest problem', () => {
    expect(offlineAdvice(['enemy.walker', 'gate'])).toContain('OPEN');
    expect(offlineAdvice([])).toContain('FLOAT');
  });
});
