import { interpretWithAi, type HackContext } from '@/ai/interpret';
import { isAiConfigured } from '@/ai/client';
import { bus } from '@/core/EventBus';
import { GAME } from '@/config/game';
import { parseProgram } from '@/hack/program';
import { HackSystem, RAM_MAX } from '@/hack/HackSystem';
import { guessIntent, offlineAdvice } from '@/hack/guess';
import { HackGuide } from '@/hack/HackGuide';
import { secretReply } from '@/hack/secrets';
import {
  HACK_OPS,
  isPatch,
  type HackOp,
  type HackReply,
  type HackResult,
  type HackStep,
  type PatchId,
  type TimedHackOp,
} from '@/hack/types';
import type { Gate } from '@/entities/Gate';
import type { Phantom } from '@/entities/Phantom';
import type { RamChip } from '@/entities/RamChip';
import type { Enemy } from '@/entities/Enemy';
import type { Spikes } from '@/entities/Spikes';
import type { Tracer } from '@/entities/enemies/Tracer';
import { settings } from '@/systems/Settings';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';
const OPEN_RANGE_TILES = 10;
const NEARBY_TILES = 12;

export class HackController {
  readonly system = new HackSystem();
  private unsubscribers: Array<() => void> = [];
  private requestGen = 0;
  private guide: HackGuide;

  constructor(private scene: GameScene) {
    this.guide = new HackGuide(scene, () => this.nearestClosedGate());
    this.unsubscribers.push(
      bus.on('hack:submit', ({ text }) => this.submit(text)),
      bus.on('hack:op', ({ op }) => {
        this.run(op);
      }),
    );
    this.emitRam();
  }

  get gravityScale(): number {
    return this.system.isActive('float') ? 0.45 : 1;
  }

  run(op: HackOp): HackResult {
    const hasTarget = op !== 'open' || this.nearestClosedGate() !== null;
    const result = this.system.execute(op, hasTarget);
    if (!result.ok) {
      bus.emit('hack:failed', { reason: result.reason });
      bus.emit('sfx', { name: 'error' });
      this.emitRam();
      return result;
    }

    gameState.hacks += 1;
    this.apply(op);
    bus.emit('hack:run', { op });
    bus.emit('sfx', { name: 'hack' });
    this.emitRam();
    return result;
  }

  /** Run one or two steps, or none at all if the program cannot finish. */
  runProgram(steps: readonly HackStep[]): HackResult {
    const check = this.system.canRun(steps, this.nearestClosedGate() !== null);
    if (!check.ok) {
      bus.emit('hack:failed', { reason: check.reason });
      bus.emit('sfx', { name: 'error' });
      return check;
    }
    for (const step of steps) {
      if (isPatch(step)) this.runPatch(step);
      else this.run(step);
    }
    return check;
  }

  /** Defeating an enemy pays back 1 RAM. */
  refundRam(): void {
    this.system.addRam();
    this.emitRam();
  }

  private runPatch(patch: PatchId): void {
    if (!this.system.applyPatch(patch).ok) return;
    gameState.hacks += 1;
    this.showPatch(patch);
    bus.emit('sfx', { name: 'hack' });
    this.emitRam();
  }

  private showPatch(patch: PatchId | null): void {
    this.scene.player.setGiant(patch === 'hero.big');
    this.scene.player.speedScale = patch === 'hero.fast' ? 1.35 : 1;
    this.forEnemies((enemy) => enemy.setPatch(patch));
    bus.emit('patch:changed', { patch });
  }

  submit(text: string): void {
    const secret = secretReply(text);
    if (secret) {
      bus.emit('toast', { text: secret });
      return;
    }
    // Any new command replaces an AI request that is still in flight.
    const req = ++this.requestGen;
    const program = parseProgram(text);
    if (program) {
      this.runProgram(program);
      return;
    }

    const ctx = this.buildContext();
    if (!isAiConfigured()) {
      this.runGuess(text, ctx.nearby);
      return;
    }

    bus.emit('toast', { text: 'ROOT is compiling...' });
    void interpretWithAi(text, ctx).then((reply) => {
      if (req !== this.requestGen) return;
      if (reply) this.runReply(reply);
      else this.runGuess(text, ctx.nearby);
    });
  }

  private runReply(reply: HackReply): void {
    if (this.runProgram(reply.steps).ok) bus.emit('toast', { text: `ROOT: ${reply.line}` });
  }

  /** No model, or no usable answer from it: fall back to ROOT's own brain. */
  private runGuess(text: string, nearby: readonly string[]): void {
    const guess = guessIntent(text, nearby);
    if (guess) {
      this.runReply(guess);
      return;
    }
    bus.emit('toast', { text: offlineAdvice(nearby) });
    bus.emit('sfx', { name: 'error' });
  }

  update(deltaMs: number): void {
    this.guide.update(this.system.ram);
    const before = this.system.ram;
    const patchBefore = this.system.patch;
    const ended = this.system.update(deltaMs, settings.get('fastRam') ? 2 : 1);
    if (patchBefore !== this.system.patch) this.showPatch(this.system.patch);
    for (const op of ended) {
      this.end(op);
      bus.emit('hack:ended', { op });
    }
    if (ended.length > 0 || this.system.ram !== before) this.emitRam();
  }

  destroy(): void {
    this.requestGen += 1;
    this.guide.destroy();
    this.unsubscribers.forEach((off) => off());
    this.unsubscribers = [];
  }

  private buildContext(): HackContext {
    const player = this.scene.player;
    const tileX = player ? Math.floor(player.x / GAME.TILE_SIZE) : 0;
    const nearby = new Set<string>();
    (this.scene.levelDef.objects ?? []).forEach((obj, index) => {
      // Skip opened gates and defeated enemies, so ROOT never talks about them.
      if (Math.abs(obj.x - tileX) > NEARBY_TILES || gameState.isConsumed(index)) return;
      nearby.add(obj.type);
    });
    if (this.spikesNear(player?.x ?? 0)) nearby.add('spike');

    const active = HACK_OPS.filter(
      (op) => op !== 'open' && this.system.isActive(op as TimedHackOp),
    );

    return {
      levelName: this.scene.levelDef.name,
      nearby: [...nearby],
      active,
      patch: this.system.patch,
      ram: this.system.ram,
    };
  }

  private apply(op: HackOp): void {
    switch (op) {
      case 'freeze':
        this.forEnemies((e) => e.setFrozen(true));
        this.forTracers((t) => t.setFrozen(true));
        break;
      case 'bridge':
        this.forPhantoms((p) => p.setSolid(true));
        break;
      case 'open': {
        const gate = this.nearestClosedGate();
        gate?.open();
        break;
      }
      case 'float':
        break;
      case 'disarm':
        this.forSpikes((s) => s.setArmed(false));
        break;
    }
  }

  private end(op: TimedHackOp): void {
    switch (op) {
      case 'freeze':
        this.forEnemies((e) => e.setFrozen(false));
        this.forTracers((t) => t.setFrozen(false));
        break;
      case 'bridge':
        this.forPhantoms((p) => p.setSolid(false));
        break;
      case 'float':
        break;
      case 'disarm':
        this.forSpikes((s) => s.setArmed(true));
        break;
    }
  }

  /** One short phrase for the terminal: what this program would hit. */
  describeTarget(steps: readonly HackStep[]): { text: string; found: boolean } {
    if (!steps.includes('open')) return { text: `COST ${steps.length} RAM`, found: true };
    const gate = this.nearestClosedGate();
    if (!gate) return { text: 'NO GATE IN RANGE', found: false };
    const tiles = Math.round(Math.abs(gate.x - this.scene.player.x) / GAME.TILE_SIZE);
    return { text: `COST ${steps.length} RAM   GATE ${tiles} tiles away`, found: true };
  }

  private nearestClosedGate(): Gate | null {
    const player = this.scene.player;
    if (!player) return null;
    let best: Gate | null = null;
    let bestDist = OPEN_RANGE_TILES * GAME.TILE_SIZE;
    for (const child of this.scene.groups.gates.getChildren()) {
      const gate = child as Gate;
      if (gate.isOpen) continue;
      const dist = Math.abs(gate.x - player.x);
      if (dist <= bestDist) {
        bestDist = dist;
        best = gate;
      }
    }
    return best;
  }

  private forEnemies(fn: (e: Enemy) => void): void {
    for (const child of this.scene.groups.enemies.getChildren()) fn(child as Enemy);
  }

  private forTracers(fn: (t: Tracer) => void): void {
    for (const child of this.scene.groups.tracers.getChildren()) fn(child as Tracer);
  }

  private forPhantoms(fn: (p: Phantom) => void): void {
    for (const child of this.scene.groups.phantoms.getChildren()) fn(child as Phantom);
  }

  /** Keep phantom flicker in sync without relying on Arcade preUpdate. */
  tickPhantoms(time: number): void {
    for (const child of this.scene.groups.phantoms.getChildren()) {
      const phantom = child as Phantom;
      if (typeof phantom.tickFlicker === 'function') phantom.tickFlicker(time);
    }
  }

  private forSpikes(fn: (s: Spikes) => void): void {
    for (const child of this.scene.groups.hazards.getChildren()) {
      const spike = child as Spikes;
      if (typeof spike.setArmed === 'function') fn(spike);
    }
  }

  private spikesNear(x: number): boolean {
    return this.scene.groups.hazards
      .getChildren()
      .some((child) => Math.abs((child as Spikes).x - x) <= NEARBY_TILES * GAME.TILE_SIZE);
  }

  tryCollectChip(chip: RamChip): void {
    chip.tryCollect(() => {
      if (this.system.ram >= RAM_MAX) return false;
      this.system.addRam();
      this.emitRam();
      return true;
    });
  }

  private emitRam(): void {
    bus.emit('ram:changed', { ram: this.system.ram, max: RAM_MAX });
  }

  hasActiveHack(): boolean {
    return (
      this.system.patch !== null || HACK_OPS.some((op) => op !== 'open' && this.system.isActive(op))
    );
  }
}
