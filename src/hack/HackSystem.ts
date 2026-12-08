import type { HackOp, HackResult, HackStep, PatchId, TimedHackOp } from '@/hack/types';

export const RAM_MAX = 3;
export const RAM_REGEN_MS = 4000;

export const HACK_DURATION: Record<TimedHackOp, number> = {
  freeze: 6000,
  bridge: 8000,
  float: 5000,
  disarm: 6000,
};

export const PATCH_DURATION = 6000;

export class HackSystem {
  private activePatch: { id: PatchId; left: number } | null = null;
  private _ram = RAM_MAX;
  private regenAcc = 0;
  private timers: Partial<Record<TimedHackOp, number>> = {};

  get ram(): number {
    return this._ram;
  }

  get patch(): PatchId | null {
    return this.activePatch?.id ?? null;
  }

  get patchRemaining(): number {
    return this.activePatch?.left ?? 0;
  }

  /** Check a whole program first, so it never runs halfway. */
  canRun(steps: readonly HackStep[], hasGate: boolean): HackResult {
    if (steps.includes('open') && !hasGate) return { ok: false, reason: 'no-target' };
    if (this._ram < steps.length) return { ok: false, reason: 'ram' };
    return { ok: true };
  }

  /** Start a patch. It replaces the current one. */
  applyPatch(id: PatchId): HackResult {
    if (this._ram < 1) return { ok: false, reason: 'ram' };
    this._ram -= 1;
    this.activePatch = { id, left: PATCH_DURATION };
    return { ok: true };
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

  /** 0 to 1: how far the next RAM block has refilled. */
  get regenProgress(): number {
    return this._ram >= RAM_MAX ? 0 : this.regenAcc / RAM_REGEN_MS;
  }

  addRam(): void {
    this._ram = Math.min(RAM_MAX, this._ram + 1);
  }

  /** `regen` above 1 refills RAM faster. Hack timers are not affected. */
  update(deltaMs: number, regen = 1): TimedHackOp[] {
    if (this._ram < RAM_MAX) {
      this.regenAcc += deltaMs * regen;
      while (this.regenAcc >= RAM_REGEN_MS && this._ram < RAM_MAX) {
        this.regenAcc -= RAM_REGEN_MS;
        this._ram += 1;
      }
      if (this._ram >= RAM_MAX) this.regenAcc = 0;
    }

    if (this.activePatch) {
      this.activePatch.left -= deltaMs;
      if (this.activePatch.left <= 0) this.activePatch = null;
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
