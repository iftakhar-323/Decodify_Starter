import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { HACK_DURATION, PATCH_DURATION, RAM_MAX, type HackSystem } from '@/hack/HackSystem';
import { labelFor } from '@/hack/lexicon';
import type { HackFailure, TimedHackOp } from '@/hack/types';
import { getLevel } from '@/levels/worlds';
import { COINS_PER_HEART, MAX_LIVES, gameState } from '@/systems/GameState';
import { keyBindings, keyName } from '@/systems/KeyBindings';
import { settings } from '@/systems/Settings';
import { TouchControls } from '@/ui/TouchControls';
import { SIZE, TEXT, UI, isTouch, label } from '@/ui/theme';

const FAIL_TOAST: Record<HackFailure, string> = {
  ram: 'Not enough RAM. It refills over time, or stomp an enemy for +1.',
  'no-target': 'No gate in range.',
};

const RAM_BLOCK = { width: 34, height: 18, gap: 6 } as const;
const TIMER = { width: 176, height: 24, gap: 5 } as const;
/** Timers blink for this long before a hack ends. */
const WARNING_MS = 1500;

interface TimerRow {
  box: Phaser.GameObjects.Container;
  fill: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
}

/** Heads-up display, running as a parallel scene above the game. */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private ramBlocks: Phaser.GameObjects.Rectangle[] = [];
  private timers: TimerRow[] = [];
  private toast!: Phaser.GameObjects.Text;
  private toastHide?: Phaser.Time.TimerEvent;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string; intro?: boolean; note?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add.rectangle(0, 0, GAME.WIDTH, 48, UI.ink, 0.72).setOrigin(0);
    this.livesText = label(this, 18, 24, '', { size: 'large', color: '#ff9db3' }).setOrigin(0, 0.5);
    this.add.image(118, 24, TEX.coin);
    this.coinsText = label(this, 134, 24, '', { mono: true, color: TEXT.gold }).setOrigin(0, 0.5);
    this.scoreText = label(this, 232, 24, '', { mono: true, color: TEXT.soft }).setOrigin(0, 0.5);
    label(this, GAME.WIDTH / 2, 24, level?.name ?? '', { size: 'large', bold: true });

    this.drawRam();
    this.drawTimers();

    label(this, GAME.WIDTH - 30, 24, '❚❚', { mono: true })
      .setPadding(12, 10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = label(this, GAME.WIDTH / 2, 92, '', { wrap: 560, scales: true })
      .setBackgroundColor('#0b1220ee')
      .setPadding(16, 10)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();
    this.unsubscribers.push(
      bus.on('coins:changed', () => {
        this.refreshStats();
        this.pop(this.coinsText);
      }),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => {
        this.refreshStats();
        this.pop(this.livesText);
      }),
      bus.on('toast', ({ text }) => this.showToast(text)),
      bus.on('hack:failed', ({ reason }) => {
        this.showToast(FAIL_TOAST[reason]);
        this.ramBlocks.forEach((block) => this.pop(block));
      }),
    );

    if (data.intro && level) {
      this.showIntro(level.id, level.name);
      const hint = level.id === '1-1' ? controlsHint() : level.hint;
      if (hint) this.time.delayedCall(1100, () => this.showToast(hint));
    } else if (data.note) {
      this.showToast(data.note);
    }

    if (isTouch()) {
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

  override update(time: number): void {
    const game = this.scene.get(SCENES.GAME) as { hack?: { system: HackSystem } } | undefined;
    const system = game?.hack?.system;
    if (!system) return;

    this.ramBlocks.forEach((fill, i) => {
      const part = i < system.ram ? 1 : i === system.ram ? system.regenProgress : 0;
      fill.width = RAM_BLOCK.width * part;
      fill.setFillStyle(UI.mint, part === 1 ? 1 : 0.5);
    });

    const active = (Object.keys(HACK_DURATION) as TimedHackOp[])
      .filter((op) => system.isActive(op))
      .map((op) => ({
        step: op,
        left: system.remaining(op),
        total: HACK_DURATION[op],
        patch: false,
      }));
    const rows: Array<{ name: string; left: number; total: number; patch: boolean }> = active.map(
      ({ step, ...rest }) => ({ name: labelFor(step), ...rest }),
    );
    if (system.patch) {
      rows.push({
        name: labelFor(system.patch),
        left: system.patchRemaining,
        total: PATCH_DURATION,
        patch: true,
      });
    }
    const blink = !settings.get('reducedMotion') && Math.floor(time / 140) % 2 === 0;
    this.timers.forEach((timer, i) => {
      const row = rows[i];
      timer.box.setVisible(row !== undefined);
      if (!row) return;
      const colour = row.left < WARNING_MS ? UI.red : row.patch ? UI.gold : UI.mint;
      timer.fill.width = (TIMER.width * row.left) / row.total;
      timer.fill.setFillStyle(colour, row.left < WARNING_MS && blink ? 0.35 : 0.75);
      timer.text.setText(`${row.name}  ${Math.ceil(row.left / 1000)}s`);
    });
  }

  private drawRam(): void {
    this.ramBlocks = [];
    const step = RAM_BLOCK.width + RAM_BLOCK.gap;
    const left = GAME.WIDTH - 62 - RAM_MAX * step;
    label(this, left - 8, 24, 'RAM', { mono: true, bold: true, color: TEXT.mint }).setOrigin(
      1,
      0.5,
    );
    for (let i = 0; i < RAM_MAX; i++) {
      const x = left + i * step;
      this.add
        .rectangle(x, 24, RAM_BLOCK.width, RAM_BLOCK.height, UI.panel)
        .setOrigin(0, 0.5)
        .setStrokeStyle(2, UI.mint, 0.8);
      this.ramBlocks.push(
        this.add.rectangle(x, 24, RAM_BLOCK.width, RAM_BLOCK.height, UI.mint).setOrigin(0, 0.5),
      );
    }
  }

  private drawTimers(): void {
    const count = Object.keys(HACK_DURATION).length + 1;
    this.timers = Array.from({ length: count }, (_, i) => {
      const { width, height, gap } = TIMER;
      const back = this.add.rectangle(0, 0, width, height, UI.ink, 0.85).setOrigin(0);
      const fill = this.add.rectangle(0, 0, width, height, UI.mint).setOrigin(0);
      const text = label(this, 8, height / 2, '', {
        size: 'small',
        mono: true,
        bold: true,
        outline: true,
      }).setOrigin(0, 0.5);
      const box = this.add
        .container(GAME.WIDTH - width - 14, 58 + i * (height + gap), [back, fill, text])
        .setVisible(false);
      return { box, fill, text };
    });
  }

  private pop(target: Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle): void {
    if (settings.get('reducedMotion')) return;
    this.tweens.killTweensOf(target);
    target.setScale(1);
    this.tweens.add({ targets: target, scale: 1.25, duration: 80, yoyo: true });
  }

  /** A short boot message. It never blocks input. */
  private showIntro(id: string, name: string): void {
    const card = this.add
      .text(GAME.WIDTH / 2 - 170, 150, '', {
        fontFamily: GAME.MONO,
        fontSize: `${SIZE.large}px`,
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
    const { coins, score, lives } = gameState;
    this.livesText.setText('♥'.repeat(lives) + '♡'.repeat(Math.max(0, MAX_LIVES - lives)));
    // While hurt, show how close the next heart is.
    const goal = (Math.floor(coins / COINS_PER_HEART) + 1) * COINS_PER_HEART;
    this.coinsText.setText(lives < MAX_LIVES ? `${coins}/${goal} ♥` : `${coins}`);
    this.scoreText.setText(`SCORE ${score}`);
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

function controlsHint(): string {
  if (isTouch()) return 'Use the buttons to move and jump. Tap HACK to change the rules.';
  const key = (action: 'left' | 'right' | 'jump' | 'hack'): string =>
    keyName(keyBindings.key(action));
  return `Move: ${key('left')} / ${key('right')}    Jump: ${key('jump')}    Hack the game: ${key('hack')}`;
}
