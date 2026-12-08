import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { isAiConfigured } from '@/ai/client';
import { HACK_INFO } from '@/hack/commands';
import { PATCH_INFO, parseProgram, stepHelp } from '@/hack/program';
import { HACK_OPS, PATCHES, isPatch, type HackOp, type HackStep } from '@/hack/types';
import { input } from '@/systems/InputManager';

/**
 * Overlay terminal. Uses a real DOM input so typing never leaks into game keys.
 */
export class TerminalScene extends Phaser.Scene {
  /** Exposed for e2e live-preview checks. */
  previewOp: HackOp | null = null;

  private domInput: HTMLInputElement | null = null;
  private helpText!: Phaser.GameObjects.Text;
  private ramText!: Phaser.GameObjects.Text;
  private buttons = new Map<HackStep, Phaser.GameObjects.Rectangle>();
  private ram = 3;
  private ramMax = 3;
  private unsubscribers: Array<() => void> = [];
  private closing = false;

  constructor() {
    super(SCENES.TERMINAL);
  }

  create(): void {
    this.closing = false;
    this.previewOp = null;
    input.clearTransient();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.55)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1)
      .setInteractive();

    const panelY = GAME.HEIGHT - 184;
    this.add
      .rectangle(GAME.WIDTH / 2, panelY + 82, 860, 176, 0x0b1220, 0.94)
      .setStrokeStyle(2, 0x7ef2d0, 0.45)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    this.add
      .text(70, panelY + 8, 'ROOT TERMINAL', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#7ef2d0',
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH - 70, panelY + 8, 'ESC close', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    this.add
      .text(70, panelY + 36, '>', {
        fontFamily: GAME.MONO,
        fontSize: '18px',
        color: '#ffe9a8',
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    let x = 70;
    for (const op of HACK_OPS) {
      const info = HACK_INFO[op];
      const btn = this.add
        .rectangle(x + 54, panelY + 78, 108, 28, 0x16202e, 0.95)
        .setStrokeStyle(2, 0xffffff, 0.25)
        .setScrollFactor(0)
        .setDepth(DEPTH.overlay)
        .setInteractive({ useHandCursor: true });
      this.add
        .text(x + 54, panelY + 78, `${info.key} ${info.label}`, {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#dbe7ff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.overlay);
      btn.on('pointerdown', () => this.commitOp(op));
      this.buttons.set(op, btn);
      x += 118;
    }

    x = 70;
    for (const patch of PATCHES) {
      const info = PATCH_INFO[patch];
      const btn = this.add
        .rectangle(x + 78, panelY + 112, 156, 24, 0x2a2412, 0.95)
        .setStrokeStyle(2, 0xffd166, 0.25)
        .setScrollFactor(0)
        .setDepth(DEPTH.overlay)
        .setInteractive({ useHandCursor: true });
      this.add
        .text(x + 78, panelY + 112, info.example, {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#ffe9a8',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.overlay);
      btn.on('pointerdown', () => this.submitText(info.example));
      this.buttons.set(patch, btn);
      x += 165;
    }

    this.ramText = this.add
      .text(70, panelY + 142, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#7ef2d0',
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    this.helpText = this.add
      .text(280, panelY + 142, 'Press 1-5, or type what you want. Join two with "and".', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: '#c9d6e8',
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);

    this.mountInput();
    this.refreshRam();
    this.highlight([]);

    this.unsubscribers.push(
      bus.on('ram:changed', ({ ram, max }) => {
        this.ram = ram;
        this.ramMax = max;
        this.refreshRam();
      }),
    );

    this.scale.on('resize', this.repositionInput, this);
    this.input.keyboard?.on('keydown-ESC', () => this.close());

    this.events.once('shutdown', () => this.cleanup());
  }

  private mountInput(): void {
    const el = document.createElement('input');
    el.type = 'text';
    el.maxLength = 80;
    el.autocomplete = 'off';
    el.setAttribute('aria-label', 'Hack command');
    el.style.position = 'absolute';
    el.style.zIndex = '20';
    el.style.background = 'transparent';
    el.style.border = 'none';
    el.style.outline = 'none';
    el.style.color = '#ffe9a8';
    el.style.fontFamily = 'ui-monospace, Menlo, monospace';
    el.style.fontSize = '16px';
    el.style.caretColor = '#7ef2d0';
    el.value = '';
    document.body.appendChild(el);
    this.domInput = el;
    this.repositionInput();
    el.focus();

    el.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        this.submitText();
        return;
      }
      if (el.value.length === 0 && /^[1-5]$/.test(event.key)) {
        event.preventDefault();
        const op = HACK_OPS[Number(event.key) - 1];
        if (op) this.commitOp(op);
      }
    });

    el.addEventListener('input', () => this.onInputChanged());
  }

  private repositionInput = (): void => {
    if (!this.domInput) return;
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / GAME.WIDTH;
    const scaleY = rect.height / GAME.HEIGHT;
    const panelY = GAME.HEIGHT - 184;
    this.domInput.style.left = `${rect.left + 92 * scaleX}px`;
    this.domInput.style.top = `${rect.top + (panelY + 32) * scaleY}px`;
    this.domInput.style.width = `${700 * scaleX}px`;
    this.domInput.style.height = `${28 * scaleY}px`;
    this.domInput.style.fontSize = `${16 * Math.min(scaleX, scaleY)}px`;
  };

  private onInputChanged(): void {
    const text = this.domInput?.value ?? '';
    const steps = parseProgram(text);
    const first = steps?.[0];
    this.previewOp = first && !isPatch(first) ? first : null;
    this.highlight(steps ?? []);
    if (steps) {
      this.helpText.setText(`${steps.map(stepHelp).join('  +  ')}   (${steps.length} RAM)`);
    } else if (text.trim().length > 0) {
      this.helpText.setText(isAiConfigured() ? 'ENTER: ask ROOT' : 'Try one of these');
    } else {
      this.helpText.setText('Press 1-5, or type what you want. Join two with "and".');
    }
  }

  private highlight(steps: readonly HackStep[]): void {
    for (const [key, btn] of this.buttons) {
      const active = steps.includes(key);
      const idle = isPatch(key) ? 0x2a2412 : 0x16202e;
      btn.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.25);
      btn.setFillStyle(active ? 0x3a4a60 : idle, 0.95);
    }
  }

  private refreshRam(): void {
    const filled = '■'.repeat(this.ram);
    const empty = '□'.repeat(Math.max(0, this.ramMax - this.ram));
    this.ramText.setText(`RAM ${filled}${empty}`);
  }

  private submitText(text = this.domInput?.value ?? ''): void {
    this.resumeThen(() => bus.emit('hack:submit', { text }));
  }

  private commitOp(op: HackOp): void {
    this.resumeThen(() => bus.emit('hack:op', { op }));
  }

  private resumeThen(emit: () => void): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.resume(SCENES.GAME);
    emit();
    this.scene.stop();
  }

  private close(): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private cleanup(): void {
    this.unsubscribers.forEach((off) => off());
    this.unsubscribers = [];
    this.scale.off('resize', this.repositionInput, this);
    this.domInput?.remove();
    this.domInput = null;
    input.clearTransient();
  }
}
