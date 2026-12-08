import { describe, expect, it } from 'vitest';
import { DEBRIEF_MAX_LENGTH, authoredDebrief, numbersAreTrue } from '@/hack/debrief';
import type { RunResult } from '@/types';

const run = (over: Partial<RunResult>): RunResult => ({
  outcome: 'complete',
  levelId: '1-1',
  coins: 0,
  score: 0,
  lives: 3,
  hacks: 2,
  deaths: 1,
  ...over,
});

describe('authoredDebrief', () => {
  it.each([
    [{ outcome: 'gameover' as const, hacks: 0 }, 'Crashing is just testing with feelings.'],
    [{ hacks: 0, deaths: 0 }, 'No hacks? In this game? Suspicious.'],
    [{ deaths: 0 }, 'Zero crashes. I will need to see your logs.'],
    [{ deaths: 5 }, 'You found every bug. With your face.'],
    [{ deaths: 4 }, 'It compiled. We do not ask questions.'],
  ])('%j', (over, line) => {
    expect(authoredDebrief(run(over))).toBe(line);
    expect(line.length).toBeLessThanOrEqual(DEBRIEF_MAX_LENGTH);
  });
});

describe('numbersAreTrue', () => {
  const played = run({ hacks: 3, deaths: 0, coins: 7, totalCoins: 32, timeMs: 8500 });

  it.each([
    'Three hacks? Jumping is free, you know.',
    'You left 25 coins. Rude.',
    'Zero crashes. Suspicious.',
    'No one saw that.',
    'It compiled.',
  ])('accepts %j', (line) => expect(numbersAreTrue(line, played)).toBe(true));

  it.each([
    'Nine hacks? Jumping is free, you know.',
    '7 hacks!',
    'One crash.',
    'Six. Very thorough.',
  ])('rejects %j', (line) => expect(numbersAreTrue(line, played)).toBe(false));
});
