import type { HackOp, HackResult, TimedHackOp } from '@/hack/types';

export const RAM_MAX = 3;
export const RAM_REGEN_MS = 4000;

export const HACK_DURATION: Record<TimedHackOp, number> = {
  freeze: 6000,
  bridge: 8000,
  float: 5000,
  disarm: 6000,
};

export class HackSystem {
  private _ram = RAM_MAX;
  private regenAcc = 0;
  private timers: Partial<Record<TimedHackOp, number>> = {};

  get ram(): number {
    return this._ram;
  }

  execute(op: HackOp, hasTarget: boolean): HackResult {
    if (op === 'open' && !hasTarget) return { ok: false, reason: 'no-target' };
    if (this._ram < 1) return { ok: false, reason: 'ram' };

    this._ram -= 1;
    if (op !== 'open') {
      this.timers[op] = HACK_DURATION[op];
    }
    return { ok: true };
  }

  isActive(op: TimedHackOp): boolean {
    return (this.timers[op] ?? 0) > 0;
  }

  remaining(op: TimedHackOp): number {
    return this.timers[op] ?? 0;
  }

  addRam(): void {
    this._ram = Math.min(RAM_MAX, this._ram + 1);
  }

  update(deltaMs: number): TimedHackOp[] {
    if (this._ram < RAM_MAX) {
      this.regenAcc += deltaMs;
      while (this.regenAcc >= RAM_REGEN_MS && this._ram < RAM_MAX) {
        this.regenAcc -= RAM_REGEN_MS;
        this._ram += 1;
      }
      if (this._ram >= RAM_MAX) this.regenAcc = 0;
    }

    const ended: TimedHackOp[] = [];
    for (const op of Object.keys(this.timers) as TimedHackOp[]) {
      const left = (this.timers[op] ?? 0) - deltaMs;
      if (left <= 0) {
        delete this.timers[op];
        ended.push(op);
      } else {
        this.timers[op] = left;
      }
    }
    return ended;
  }
}
