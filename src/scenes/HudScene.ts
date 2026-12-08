import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { HACK_DURATION, PATCH_DURATION, type HackSystem } from '@/hack/HackSystem';
import { PATCH_INFO } from '@/hack/program';
import { HACK_INFO } from '@/hack/commands';
import type { HackFailure, TimedHackOp } from '@/hack/types';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

const FAIL_TOAST: Record<HackFailure | 'unknown', string> = {
  ram: 'Not enough RAM. It refills every 4 seconds.',
  'no-target': 'No gate in range.',
  unknown: 'ROOT did not understand. Try FREEZE, BRIDGE, OPEN, FLOAT or DISARM.',
};

/**
 * Heads-up display, running as a parallel scene above the game.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private ramText!: Phaser.GameObjects.Text;
  private hackBars = new Map<
    TimedHackOp,
    {
      bg: Phaser.GameObjects.Rectangle;
      fill: Phaser.GameObjects.Rectangle;
      label: Phaser.GameObjects.Text;
    }
  >();
  private toast!: Phaser.GameObjects.Text;
  private toastHide?: Phaser.Time.TimerEvent;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private patchText!: Phaser.GameObjects.Text;
  private patchFill!: Phaser.GameObjects.Rectangle;
  private patchLabel = '';
  private ram = 3;
  private ramMax = 3;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string; intro?: boolean }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.ramText = this.add
      .text(GAME.WIDTH - 160, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#7ef2d0' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, 92, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.hackBars.clear();
    this.patchLabel = '';
    this.patchText = this.add
      .text(GAME.WIDTH - 125, 64, '', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#ffe9a8',
        stroke: '#0b1220',
        strokeThickness: 4,
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);
    this.patchFill = this.add
      .rectangle(GAME.WIDTH - 120, 64, 90, 10, 0xffd166, 0.9)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud)
      .setVisible(false);

    this.refreshStats();
    this.refreshRam();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
      bus.on('ram:changed', ({ ram, max }) => {
        this.ram = ram;
        this.ramMax = max;
        this.refreshRam();
      }),
      bus.on('hack:run', ({ op }) => {
        if (op !== 'open') this.ensureHackBar(op);
      }),
      bus.on('patch:changed', ({ patch }) => {
        this.patchLabel = patch ? PATCH_INFO[patch].label : '';
      }),
      bus.on('hack:ended', ({ op }) => this.clearHackBar(op)),
      bus.on('hack:failed', ({ reason }) => this.showToast(FAIL_TOAST[reason])),
    );

    if (data.intro && level) this.showIntro(level.id, level.name);
    // After a respawn the player has read the level hint already.
    if (level?.hint && data.intro) {
      this.time.delayedCall(1100, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this, () => {
        const game = this.scene.get(SCENES.GAME) as { openTerminal?: () => void } | undefined;
        game?.openTerminal?.();
      });
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private updatePatchBar(remaining: number, slot: number): void {
    const label = remaining > 0 ? this.patchLabel : '';
    const y = 64 + slot * 18;
    this.patchText.setText(label).setY(y);
    this.patchFill.setY(y).setVisible(label !== '');
    this.patchFill.width = 90 * (remaining / PATCH_DURATION);
  }

  override update(): void {
    const game = this.scene.get(SCENES.GAME) as { hack?: { system: HackSystem } } | undefined;
    if (!game?.hack) return;
    let index = 0;
    for (const op of Object.keys(HACK_DURATION) as TimedHackOp[]) {
      if (!game.hack.system.isActive(op)) {
        this.clearHackBar(op);
        continue;
      }
      this.ensureHackBar(op, index);
      const bar = this.hackBars.get(op);
      if (!bar) continue;
      const remaining = game.hack.system.remaining(op);
      const ratio = Math.max(0, remaining / HACK_DURATION[op]);
      bar.fill.width = 90 * ratio;
      const y = 64 + index * 18;
      bar.bg.setY(y);
      bar.fill.setY(y);
      bar.label.setY(y);
      index += 1;
    }
    this.updatePatchBar(game.hack.system.patchRemaining, index);
  }

  private ensureHackBar(op: TimedHackOp, slot = this.hackBars.size): void {
    if (this.hackBars.has(op)) return;
    const y = 64 + slot * 18;
    const bg = this.add
      .rectangle(GAME.WIDTH - 120, y, 90, 10, 0x16202e, 0.8)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    const fill = this.add
      .rectangle(GAME.WIDTH - 120, y, 90, 10, 0x7ef2d0, 0.9)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    const label = this.add
      .text(GAME.WIDTH - 125, y, HACK_INFO[op].label, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#dbe7ff',
        stroke: '#0b1220',
        strokeThickness: 4,
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.hackBars.set(op, { bg, fill, label });
  }

  private clearHackBar(op: TimedHackOp): void {
    const bar = this.hackBars.get(op);
    if (!bar) return;
    bar.bg.destroy();
    bar.fill.destroy();
    bar.label.destroy();
    this.hackBars.delete(op);
  }

  /** A short boot message. It never blocks input. */
  private showIntro(id: string, name: string): void {
    const card = this.add
      .text(GAME.WIDTH / 2 - 170, 150, '', {
        fontFamily: GAME.MONO,
        fontSize: '20px',
        color: '#7ef2d0',
        backgroundColor: '#0b1220dd',
        padding: { x: 16, y: 12 },
        lineSpacing: 6,
      })
      .setDepth(DEPTH.hud);
    const line = `> load ${id} "${name}"`;
    const step = Math.ceil(line.length / 12);
    let shown = 0;
    // The fade starts only once typing is done, so a slow frame can never
    // leave the timer writing to a destroyed card.
    const typing = this.time.addEvent({
      delay: 40,
      loop: true,
      callback: () => {
        shown = Math.min(line.length, shown + step);
        if (shown < line.length) {
          card.setText(`${line.slice(0, shown)}_`);
          return;
        }
        typing.remove();
        card.setText(`${line}\n> ok`);
        this.tweens.add({
          targets: card,
          alpha: 0,
          delay: 500,
          duration: 250,
          onComplete: () => card.destroy(),
        });
      },
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private refreshRam(): void {
    const filled = '■'.repeat(this.ram);
    const empty = '□'.repeat(Math.max(0, this.ramMax - this.ram));
    this.ramText.setText(`RAM ${filled}${empty}`);
  }

  private showToast(text: string): void {
    if (!text) {
      this.tweens.killTweensOf(this.toast);
      this.toast.setAlpha(0);
      return;
    }
    this.tweens.killTweensOf(this.toast);
    this.toastHide?.remove(false);
    this.toastHide = undefined;
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastHide = this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
          this.toastHide = undefined;
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    if (this.scene.isActive(SCENES.TERMINAL)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
