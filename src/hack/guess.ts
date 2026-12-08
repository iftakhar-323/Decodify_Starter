import { hasNegation, wordsOf } from '@/hack/commands';
import type { HackReply, HackStep } from '@/hack/types';

/**
 * ROOT's offline brain. It runs only when the exact parser gives up and the
 * model is off, slow or wrong, so a plain sentence still does something useful.
 *
 * Each hit scores 2. A matching object near the hero adds 1, which lets the
 * same words mean different things in different places.
 */
interface Intent {
  step: HackStep;
  words: readonly string[];
  near: readonly string[];
  line: string;
}

const INTENTS: readonly Intent[] = [
  {
    step: 'freeze',
    words: [
      'stop',
      'halt',
      'hold',
      'wait',
      'scare',
      'scared',
      'scary',
      'monster',
      'monsters',
      'purple',
      'chasing',
      'hunting',
      'follow',
      'following',
      'ghost',
      'off',
    ],
    near: ['enemy.walker', 'enemy.leak', 'enemy.tracer'],
    line: 'They will wait.',
  },
  {
    step: 'bridge',
    words: [
      'stand',
      'walk',
      'cross',
      'gap',
      'hole',
      'pit',
      'ground',
      'outline',
      'outlines',
      'solid',
      'real',
      'fall',
    ],
    near: ['phantom'],
    line: 'Floor deployed.',
  },
  {
    step: 'open',
    words: [
      'wall',
      'barrier',
      'through',
      'pass',
      'red',
      'beam',
      'blocked',
      'stuck',
      'laser',
      'let',
    ],
    near: ['gate'],
    line: 'Port opened.',
  },
  {
    step: 'float',
    words: ['higher', 'high', 'up', 'climb', 'jump', 'space', 'feather', 'sky', 'reach', 'tall'],
    near: [],
    line: 'Gravity is a suggestion.',
  },
  {
    step: 'disarm',
    words: ['sharp', 'pointy', 'needles', 'ouch', 'hurt', 'hurts', 'stab', 'thorns'],
    near: ['spike'],
    line: 'Pointy things retracted.',
  },
  {
    step: 'hero.big',
    words: [
      'strong',
      'stronger',
      'boss',
      'smash',
      'crush',
      'tank',
      'powerful',
      'invincible',
      'fight',
    ],
    near: [],
    line: 'Resizing your ego.',
  },
  {
    step: 'hero.fast',
    words: ['run', 'hurry', 'sprint', 'rush', 'late', 'zoom', 'sonic'],
    near: [],
    line: 'Overclocked. Mind the edges.',
  },
];

const MIN_SCORE = 2;

/** Best single guess, or null when nothing fits or two intents tie. */
export function guessIntent(text: string, nearby: readonly string[]): HackReply | null {
  const words = wordsOf(text);
  if (words.length === 0 || hasNegation(words)) return null;

  const scored = INTENTS.map((intent) => {
    const hits = new Set(words.filter((word) => intent.words.includes(word))).size;
    const near = hits > 0 && intent.near.some((type) => nearby.includes(type)) ? 1 : 0;
    return { intent, score: hits * 2 + near };
  }).sort((a, b) => b.score - a.score);

  const [best, second] = scored;
  if (!best || best.score < MIN_SCORE || best.score === second?.score) return null;
  return { steps: [best.intent.step], line: best.intent.line };
}

const ADVICE: ReadonlyArray<{ near: string; line: string }> = [
  { near: 'gate', line: 'I see a firewall. Try OPEN.' },
  { near: 'phantom', line: 'I see unfinished floor. Try BRIDGE.' },
  { near: 'spike', line: 'I see spikes. Try DISARM.' },
  { near: 'enemy.tracer', line: 'Something is copying you. Try FREEZE.' },
  { near: 'enemy.leak', line: 'Those Leaks are growing. Try FREEZE.' },
  { near: 'enemy.walker', line: 'I see bugs. Try FREEZE, or make me giant.' },
];

/** What ROOT says when even the guess fails: useful, and about this place. */
export function offlineAdvice(nearby: readonly string[]): string {
  const match = ADVICE.find((entry) => nearby.includes(entry.near));
  return `ROOT: Not a word I know. ${match?.line ?? 'Try FLOAT, or make me fast.'}`;
}
