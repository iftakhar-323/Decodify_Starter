import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { isAiConfigured } from '@/ai/client';
import { HACK_INFO } from '@/hack/commands';
import { RAM_MAX } from '@/hack/HackSystem';
import { commandsFor, completions, labelFor, phraseFor } from '@/hack/lexicon';
import { parseProgram, stepHelp } from '@/hack/program';
import { HACK_OPS, isPatch, type HackOp, type HackStep } from '@/hack/types';
import type { GameScene } from '@/scenes/GameScene';
import { input } from '@/systems/InputManager';
import { SIZE, TEXT, UI, isTouch, label } from '@/ui/theme';

const PANEL = { x: 40, width: GAME.WIDTH - 80, height: 232 } as const;
const HISTORY_LIMIT = 20;
/** Past commands, newest last. Kept between openings and levels. */
const history: string[] = [];
/** The last thing ROOT said, shown when the terminal opens again. */
let lastReply = 'Say it in your own words. I will try to understand.';
bus.on('toast', ({ text }) => {
  if (text.startsWith('ROOT: ')) lastReply = text.slice(6);
});

/**
 * Overlay terminal. Uses a real DOM input so typing never leaks into game keys.
 */
export class TerminalScene extends Phaser.Scene {
  /** Exposed for e2e live-preview checks. */
  previewOp: HackOp | null = null;

  private domInput: HTMLInputElement | null = null;
  private planText!: Phaser.GameObjects.Text;
  private ghost!: Phaser.GameObjects.Text;
  private ramBlocks: Phaser.GameObjects.Rectangle[] = [];
  private chips = new Map<HackStep, Phaser.GameObjects.Rectangle>();
  private phrases: string[] = [];
  private historyIndex = 0;
  /** Lines Tab is cycling through, until the player types again. */
  private cycle: { lines: string[]; index: number } | null = null;
  /** At the top, so BIT, the targets and a phone keyboard all stay clear. */
  private readonly top = 58;
  private ram = RAM_MAX;
  private closing = false;

  constructor() {
    super(SCENES.TERMINAL);
  }

  create(): void {
    this.closing = false;
    this.previewOp = null;
    this.cycle = null;
    this.historyIndex = history.length;
    this.chips.clear();
    this.ramBlocks = [];
    input.clearTransient();

    const game = this.scene.get(SCENES.GAME) as GameScene;
    this.ram = game.hack.system.ram;
    const commands = commandsFor(game.levelDef.id);
    this.phrases = commands.map(({ step }) => phraseFor(step));
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, UI.ink, 0.25)
      .setOrigin(0)
      .setInteractive()
      .on('pointerup', () => this.domInput?.focus());
    this.add
      .rectangle(PANEL.x, this.top, PANEL.width, PANEL.height, UI.ink, 0.96)
      .setOrigin(0)
      .setStrokeStyle(2, UI.mint, 0.7);

    this.drawHeader();
    this.add
      .rectangle(PANEL.x + 14, this.top + 36, PANEL.width - 28, 36, UI.panel, 1)
      .setOrigin(0)
      .setStrokeStyle(1, UI.line);
    this.leftLabel(PANEL.x + 26, this.top + 54, '>', TEXT.mint);
    this.ghost = this.leftLabel(PANEL.x + 46, this.top + 54, '', TEXT.off);

    this.drawChips(commands);
    this.planText = this.leftLabel(PANEL.x + 18, this.top + 182, '', TEXT.soft);

    this.leftLabel(PANEL.x + 18, this.top + 210, `ROOT: ${lastReply}`, TEXT.off);

    this.mountInput();
    this.onInputChanged();

    this.scale.on('resize', this.repositionInput, this);
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.events.once('shutdown', () => this.cleanup());
  }

  private leftLabel(x: number, y: number, text: string, color: string): Phaser.GameObjects.Text {
    return label(this, x, y, text, { mono: true, color }).setOrigin(0, 0.5).setDepth(DEPTH.overlay);
  }

  private drawHeader(): void {
    const y = this.top + 18;
    const mode = isAiConfigured() ? 'AI online' : 'offline brain';
    label(this, PANEL.x + 18, y, `ROOT TERMINAL  ·  ${mode}`, {
      size: 'small',
      mono: true,
      bold: true,
      color: TEXT.mint,
    }).setOrigin(0, 0.5);
    label(this, GAME.WIDTH / 2 + 60, y, 'RAM', { size: 'small', mono: true, color: TEXT.soft });
    for (let i = 0; i < RAM_MAX; i++) {
      this.ramBlocks.push(this.add.rectangle(GAME.WIDTH / 2 + 92 + i * 26, y, 22, 14, UI.mint));
    }
    label(this, PANEL.x + PANEL.width - 18, y, 'ESC  close', {
      size: 'small',
      mono: true,
      color: TEXT.soft,
    })
      .setOrigin(1, 0.5)
      .setPadding(10, 6)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.close());
  }

  private drawChips(commands: ReturnType<typeof commandsFor>): void {
    const gap = 8;
    const width = (PANEL.width - 28 - gap * 4) / 5;
    let hacks = 0;
    let patches = 0;
    for (const { step, isNew } of commands) {
      const patch = isPatch(step);
      const x = PANEL.x + 14 + (patch ? patches++ : hacks++) * (width + gap);
      const y = this.top + (patch ? 124 : 82);
      const chip = this.add
        .rectangle(x, y, width, 34, UI.panel)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.choose(step));
      const text = isPatch(step) ? phraseFor(step) : `${HACK_INFO[step].key}  ${labelFor(step)}`;
      label(this, x + width / 2, y + 17, text, {
        size: 'small',
        mono: true,
        color: patch ? TEXT.gold : TEXT.main,
      });
      if (isNew) {
        this.add.rectangle(x + width - 18, y, 36, 14, UI.gold);
        label(this, x + width - 18, y, 'NEW', { size: 'small', bold: true, color: '#0b1220' });
      }
      this.chips.set(step, chip);
    }
  }

  private mountInput(): void {
    const el = document.createElement('input');
    el.type = 'text';
    el.maxLength = 80;
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('aria-label', 'Hack command');
    Object.assign(el.style, {
      position: 'absolute',
      zIndex: '20',
      padding: '0',
      background: 'transparent',
      border: 'none',
      outline: 'none',
      color: TEXT.gold,
      fontFamily: GAME.MONO,
      caretColor: TEXT.mint,
    });
    document.body.appendChild(el);
    this.domInput = el;
    this.repositionInput();
    // On a phone the chips come first. Tapping the line opens the keyboard.
    if (!isTouch()) el.focus();

    el.addEventListener('keydown', (event) => this.onKey(event));
    el.addEventListener('input', () => {
      this.cycle = null;
      bus.emit('sfx', { name: 'key' });
      this.onInputChanged();
    });
  }

  private onKey(event: KeyboardEvent): void {
    event.stopPropagation();
    const el = this.domInput;
    if (!el) return;
    if (el.value === '' && /^[1-5]$/.test(event.key)) {
      event.preventDefault();
      const op = HACK_OPS[Number(event.key) - 1];
      if (op) this.choose(op);
      return;
    }
    const actions: Record<string, () => void> = {
      Escape: () => this.close(),
      Enter: () => this.submitText(el.value),
      Tab: () => this.complete(event.shiftKey ? -1 : 1),
      ArrowUp: () => this.recall(-1),
      ArrowDown: () => this.recall(1),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  private complete(direction: 1 | -1): void {
    if (this.cycle) {
      const { lines, index } = this.cycle;
      this.cycle.index = (index + direction + lines.length) % lines.length;
    } else {
      const lines = completions(this.domInput?.value ?? '', this.phrases);
      if (lines.length === 0) return;
      this.cycle = { lines, index: direction === 1 ? 0 : lines.length - 1 };
    }
    this.setLine(this.cycle.lines[this.cycle.index] ?? '');
  }

  private recall(direction: 1 | -1): void {
    this.historyIndex = Phaser.Math.Clamp(this.historyIndex + direction, 0, history.length);
    this.cycle = null;
    this.setLine(history[this.historyIndex] ?? '');
  }

  private setLine(text: string): void {
    if (!this.domInput) return;
    this.domInput.value = text;
    this.domInput.setSelectionRange(text.length, text.length);
    bus.emit('sfx', { name: 'key' });
    this.onInputChanged();
  }

  private repositionInput = (): void => {
    if (!this.domInput) return;
    const rect = this.game.canvas.getBoundingClientRect();
    const scale = rect.width / GAME.WIDTH;
    Object.assign(this.domInput.style, {
      left: `${rect.left + (PANEL.x + 46) * scale}px`,
      top: `${rect.top + (this.top + 38) * scale}px`,
      width: `${(PANEL.width - 80) * scale}px`,
      height: `${32 * scale}px`,
      fontSize: `${SIZE.body * scale}px`,
    });
  };

  private onInputChanged(): void {
    const text = this.domInput?.value ?? '';
    const steps = parseProgram(text) ?? [];
    const first = steps[0];
    this.previewOp = first && !isPatch(first) ? first : null;
    this.drawSelection(steps);
    this.ghost.setText(this.ghostFor(text));
    this.drawPlan(text, steps);
    bus.emit('hack:preview', { steps });
  }

  /** Grey text behind the caret: the line Tab would complete to. */
  private ghostFor(text: string): string {
    if (text === '') return 'say what you want the game to do...';
    if (text.endsWith(' ')) return '';
    const line = completions(text, this.phrases)[0];
    return line ? ' '.repeat(text.length) + line.slice(text.length) : '';
  }

  private drawPlan(text: string, steps: readonly HackStep[]): void {
    if (steps.length > this.ram) {
      this.planText
        .setText(`Needs ${steps.length} RAM, you have ${this.ram}. It refills as you play.`)
        .setColor(TEXT.red);
    } else if (steps.length > 0) {
      const game = this.scene.get(SCENES.GAME) as GameScene;
      const target = game.hack.describeTarget(steps);
      const plan = steps.length === 1 ? stepHelp(steps[0]!) : steps.map(labelFor).join('  >  ');
      this.planText.setText(`PLAN  ${plan}    ${target.text}`);
      this.planText.setColor(target.found ? TEXT.mint : TEXT.red);
    } else if (text.trim() !== '') {
      this.planText.setText('ENTER: let ROOT work out what you mean').setColor(TEXT.gold);
    } else {
      this.planText
        .setText(
          isTouch()
            ? 'Tap a command, or tap the line to type.'
            : '1-5 quick hack    TAB complete    ↑ last command    "and" joins two',
        )
        .setColor(TEXT.soft);
    }
  }

  private drawSelection(steps: readonly HackStep[]): void {
    for (const [step, chip] of this.chips) {
      const on = steps.includes(step);
      chip.setFillStyle(on ? UI.raised : UI.panel);
      chip.setStrokeStyle(on ? 3 : 1, on ? UI.gold : UI.line);
    }
    // Blocks this program would spend turn gold.
    const left = this.ram - steps.length;
    this.ramBlocks.forEach((block, i) => {
      const colour = i >= this.ram ? UI.panel : i >= left ? UI.gold : UI.mint;
      block.setFillStyle(colour).setStrokeStyle(1, UI.line);
    });
  }

  private submitText(text: string): void {
    const line = text.trim();
    if (line === '') {
      this.close();
      return;
    }
    if (history[history.length - 1] !== line) history.push(line);
    if (history.length > HISTORY_LIMIT) history.shift();
    this.close(() => bus.emit('hack:submit', { text: line }));
  }

  private choose(step: HackStep): void {
    if (isPatch(step)) this.submitText(phraseFor(step));
    else this.close(() => bus.emit('hack:op', { op: step }));
  }

  private close(then?: () => void): void {
    if (this.closing) return;
    this.closing = true;
    bus.emit('hack:preview', { steps: [] });
    this.scene.resume(SCENES.GAME);
    then?.();
    this.scene.stop();
  }

  private cleanup(): void {
    this.scale.off('resize', this.repositionInput, this);
    this.domInput?.remove();
    this.domInput = null;
    input.clearTransient();
  }
}
