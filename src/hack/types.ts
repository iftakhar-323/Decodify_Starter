export const HACK_OPS = ['freeze', 'bridge', 'open', 'float', 'disarm'] as const;
export type HackOp = (typeof HACK_OPS)[number];
export type TimedHackOp = Exclude<HackOp, 'open'>;
export type HackFailure = 'ram' | 'no-target';
export type HackResult = { ok: true } | { ok: false; reason: HackFailure };
export interface HackReply {
  op: HackOp;
  line: string;
}
