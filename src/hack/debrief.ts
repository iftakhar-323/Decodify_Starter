import type { RunResult } from '@/types';

/** Longest line that fits the result panel. */
export const DEBRIEF_MAX_LENGTH = 64;

/** ROOT's offline comment on a run. The first matching rule wins. */
export function authoredDebrief(result: RunResult): string {
  if (result.outcome === 'gameover') return 'Crashing is just testing with feelings.';
  if ((result.hacks ?? 0) === 0) return 'No hacks? In this game? Suspicious.';
  if ((result.deaths ?? 0) === 0) return 'Zero crashes. I will need to see your logs.';
  if ((result.deaths ?? 0) >= 5) return 'You found every bug. With your face.';
  return 'It compiled. We do not ask questions.';
}

const NUMBER_WORDS = (
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen ' +
  'fifteen sixteen seventeen eighteen nineteen twenty'
).split(' ');

/**
 * True when every number in a model's line is a fact of this run.
 * A joke about nine hacks is not funny to someone who used three.
 */
export function numbersAreTrue(line: string, result: RunResult): boolean {
  const { coins, totalCoins = coins, deaths = 0, hacks = 0, timeMs = 0 } = result;
  const seconds = Math.round(timeMs / 1000);
  const byUnit: Array<[RegExp, number[]]> = [
    [/^hacks?$/, [hacks]],
    [/^(deaths?|crash(es)?)$/, [deaths]],
    [/^coins?$/, [coins, totalCoins, totalCoins - coins]],
    [/^seconds?$/, [seconds]],
  ];
  const anyFact = byUnit.flatMap(([, values]) => values);

  const words = line.toLowerCase().match(/[a-z]+|\d+/g) ?? [];
  return words.every((word, i) => {
    const value = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS.indexOf(word);
    if (value < 0) return true;
    const unit = byUnit.find(([name]) => name.test(words[i + 1] ?? ''));
    // "one" is usually a pronoun, so only check it in front of a unit.
    if (word === 'one' && !unit) return true;
    return (unit?.[1] ?? anyFact).includes(value);
  });
}
