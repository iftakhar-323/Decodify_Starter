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
