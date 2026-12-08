import { bus } from '@/core/EventBus';
import { parseCommand } from '@/hack/commands';
import { HackSystem, RAM_MAX } from '@/hack/HackSystem';
import type { HackOp, HackResult, TimedHackOp } from '@/hack/types';
import type { Gate } from '@/entities/Gate';
import type { Phantom } from '@/entities/Phantom';
import type { RamChip } from '@/entities/RamChip';
import type { Enemy } from '@/entities/Enemy';
import type { Spikes } from '@/entities/Spikes';
import type { Tracer } from '@/entities/enemies/Tracer';
import { GAME } from '@/config/game';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

const OPEN_RANGE_TILES = 10;

export class HackController {
  readonly system = new HackSystem();
  private unsubscribers: Array<() => void> = [];

  constructor(private scene: GameScene) {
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

  submit(text: string): void {
    const op = parseCommand(text);
    if (!op) {
      bus.emit('hack:failed', { reason: 'unknown' });
      bus.emit('sfx', { name: 'error' });
      bus.emit('toast', { text: 'Unknown command. Try 1-5 or words like open, freeze…' });
      return;
    }
    this.run(op);
  }

  update(deltaMs: number): void {
    const before = this.system.ram;
    const ended = this.system.update(deltaMs);
    for (const op of ended) {
      this.end(op);
      bus.emit('hack:ended', { op });
    }
    if (ended.length > 0 || this.system.ram !== before) this.emitRam();
  }

  destroy(): void {
    this.unsubscribers.forEach((off) => off());
    this.unsubscribers = [];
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
}
