import { HACK_INFO } from '@/hack/commands';
import { PATCH_INFO } from '@/hack/program';
import { HACK_OPS, PATCHES, isPatch, type HackStep } from '@/hack/types';

/** The level that introduces each command. The terminal lists only these. */
const INTRODUCED: Record<HackStep, string> = {
  open: '1-1',
  freeze: '1-1',
  'hero.big': '1-1',
  bridge: '1-2',
  float: '1-2',
  'hero.fast': '1-2',
  'enemies.slow': '2-1',
  disarm: '2-2',
  'enemies.big': '2-2',
  'enemies.fast': '2-3',
};

export interface LexiconEntry {
  step: HackStep;
  isNew: boolean;
}

/**
 * Commands to show on a level, so a new player meets three, not ten.
 * Hidden ones still work when typed: experimenting is the point of the game.
 */
export function commandsFor(levelId: string): LexiconEntry[] {
  return [...HACK_OPS, ...PATCHES]
    .filter((step) => INTRODUCED[step] <= levelId)
    .map((step) => ({ step, isNew: INTRODUCED[step] === levelId }));
}

export function phraseFor(step: HackStep): string {
  return isPatch(step) ? PATCH_INFO[step].example : step;
}

export function labelFor(step: HackStep): string {
  return isPatch(step) ? PATCH_INFO[step].label : HACK_INFO[step].label;
}

/**
 * Complete the part being typed, after any "and" / "then".
 * Returns every full line that fits, so Tab can cycle through them.
 */
export function completions(text: string, phrases: readonly string[]): string[] {
  const match = /^(.*(?:\b(?:and|then)\s+|[,;&]\s*))?(.*)$/i.exec(text);
  const head = match?.[1] ?? '';
  const tail = (match?.[2] ?? '').trimStart().toLowerCase();
  if (head === '' && tail === '') return [...phrases];
  return phrases
    .filter((phrase) => phrase.startsWith(tail) && phrase !== tail)
    .filter((phrase) => !head.toLowerCase().includes(phrase))
    .map((phrase) => head + phrase);
}
