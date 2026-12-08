export const HACK_OPS = ['freeze', 'bridge', 'open', 'float', 'disarm'] as const;
export type HackOp = (typeof HACK_OPS)[number];
export type TimedHackOp = Exclude<HackOp, 'open'>;

/** Property changes: one is active at a time. */
export const PATCHES = [
  'hero.big',
  'hero.fast',
  'enemies.slow',
  'enemies.big',
  'enemies.fast',
] as const;
export type PatchId = (typeof PATCHES)[number];

/** One instruction in a player program. */
export type HackStep = HackOp | PatchId;
export const MAX_STEPS = 2;

export type HackFailure = 'ram' | 'no-target';
export type HackResult = { ok: true } | { ok: false; reason: HackFailure };

export interface HackReply {
  steps: HackStep[];
  line: string;
}

export function isPatch(step: HackStep): step is PatchId {
  return (PATCHES as readonly string[]).includes(step);
}

export function isHackStep(value: unknown): value is HackStep {
  return (
    typeof value === 'string' && ([...HACK_OPS, ...PATCHES] as readonly string[]).includes(value)
  );
}
