import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEXT, UI, label } from '@/ui/theme';

export interface MenuItem {
  label: string;
  /** Current value, shown on the right. */
  value?: () => string;
  /** One plain sentence about the selected item. */
  help?: string;
  onSelect?: () => void;
  /** Left / Right on this row. Rows without `onSelect` also step on Enter. */
  onAdjust?: (direction: 1 | -1) => void;
}

interface MenuOptions {
  x: number;
  y: number;
  width?: number;
  gap?: number;
  /** Where to show `help`. Omit to hide it. */
  helpY?: number;
  /** Up on the first row confirms it, as the starter's title screen did. */
  upConfirms?: boolean;
}

/** Ignore Space this long, so a jump held from play cannot press a button. */
const SPACE_GRACE_MS = 500;

/** A vertical list that works the same with keyboard, mouse and touch. */
export class Menu {
  index = 0;
  /** Off while a screen is waiting for a raw key press. */
  enabled = true;
  private rows: Array<{
    box: Phaser.GameObjects.Rectangle;
    value?: Phaser.GameObjects.Text;
  }> = [];
  private readonly upConfirms: boolean;
  private help?: Phaser.GameObjects.Text;

  constructor(
    private scene: Phaser.Scene,
    private items: MenuItem[],
    options: MenuOptions,
  ) {
    const { x, y, width = 320, gap = 50 } = options;
    this.upConfirms = options.upConfirms ?? false;
    items.forEach((item, i) => {
      const rowY = y + i * gap;
      const box = scene.add
        .rectangle(x, rowY, width, gap - 8, UI.panel, 0.96)
        .setDepth(DEPTH.overlay)
        .setInteractive({ useHandCursor: true });
      const name = label(scene, x, rowY, item.label).setDepth(DEPTH.overlay);
      let value: Phaser.GameObjects.Text | undefined;
      if (item.value) {
        name.setOrigin(0, 0.5).setX(x - width / 2 + 18);
        value = label(scene, x + width / 2 - 18, rowY, '', { mono: true, color: TEXT.mint })
          .setOrigin(1, 0.5)
          .setDepth(DEPTH.overlay);
      }
      box.on('pointerover', () => {
        if (this.enabled) this.select(i);
      });
      box.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (!this.enabled) return;
        this.select(i);
        if (item.onAdjust) this.adjust(pointer.x < x ? -1 : 1);
        else this.activate();
      });
      this.rows.push({ box, value });
    });

    if (options.helpY !== undefined) {
      this.help = label(scene, x, options.helpY, '', {
        color: TEXT.soft,
        wrap: 620,
        scales: true,
      }).setDepth(DEPTH.overlay);
    }
    this.bindKeys();
    this.draw();
  }

  /** Re-read every value, for example after M changes the sound. */
  refresh(): void {
    this.rows.forEach((row, i) => row.value?.setText(this.items[i]?.value?.() ?? ''));
  }

  private bindKeys(): void {
    const openedAt = performance.now();
    this.scene.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!this.enabled) return;
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          if (!this.upConfirms || this.index > 0) return this.select(this.index - 1);
          break;
        case 'ArrowDown':
        case 'KeyS':
          return this.select(this.index + 1);
        case 'ArrowLeft':
        case 'KeyA':
          return this.adjust(-1);
        case 'ArrowRight':
        case 'KeyD':
          return this.adjust(1);
        case 'Space':
          if (performance.now() - openedAt < SPACE_GRACE_MS) return;
          break;
        case 'Enter':
        case 'NumpadEnter':
          break;
        default:
          return;
      }
      if (!event.repeat) this.activate();
    });
  }

  private select(index: number): void {
    const next = (index + this.items.length) % this.items.length;
    if (next === this.index) return;
    this.index = next;
    bus.emit('sfx', { name: 'select' });
    this.draw();
  }

  private activate(): void {
    const item = this.items[this.index];
    if (item?.onSelect) item.onSelect();
    else this.adjust(1);
  }

  private adjust(direction: 1 | -1): void {
    const item = this.items[this.index];
    if (!item?.onAdjust) return;
    item.onAdjust(direction);
    bus.emit('sfx', { name: 'select' });
    this.refresh();
  }

  private draw(): void {
    this.rows.forEach(({ box }, i) => {
      const on = i === this.index;
      box.setFillStyle(on ? UI.raised : UI.panel, 0.96);
      box.setStrokeStyle(on ? 3 : 1, on ? UI.gold : UI.line, 1);
    });
    this.help?.setText(this.items[this.index]?.help ?? '');
    this.refresh();
  }
}
