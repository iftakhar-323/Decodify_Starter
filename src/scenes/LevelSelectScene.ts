import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { PLAYER_SPEC } from '@/content/player';
import { nextSkin, skinAt, skinGoal } from '@/content/skins';
import { bus } from '@/core/EventBus';
import { createBackground } from '@/core/background';
import { WORLDS, allLevels } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { settings } from '@/systems/Settings';
import { TEXT, UI, label } from '@/ui/theme';
import { formatRunTime } from '@/utils/timeFormat';
import type { LevelDef } from '@/types';

interface Card {
  level: LevelDef;
  node: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  locked: boolean;
}

const NODE = 76;

/** The computer BIT is repairing, as a network. Each node is one level. */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;
  private hero!: Phaser.GameObjects.Sprite;
  private title!: Phaser.GameObjects.Text;
  private details!: Phaser.GameObjects.Text;
  private skinText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    createBackground(this, resolveTheme('circuit'), GAME.WIDTH);
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, UI.ink, 0.5).setOrigin(0);
    label(this, GAME.WIDTH / 2, 42, 'CHOOSE A SYSTEM TO REPAIR', { size: 'title', bold: true });

    this.drawNetwork();
    this.drawPanel();

    this.hero = this.add
      .sprite(0, 0, PLAYER_SPEC.texture, 0)
      .setScale(1.6)
      .setOrigin(0.5, 0.9)
      .play('player-idle');

    // Start on the newest open level, so "Play, Enter" continues the story.
    const open = this.cards.filter((card) => !card.locked);
    const fresh = open.findIndex((card) => !save.bestFor(card.level.id));
    this.selected = Math.max(0, fresh);
    this.moveHero(0);
    this.draw();
    this.bindKeys();
  }

  private drawNetwork(): void {
    const levels = allLevels();
    const spots = levels.map((_, i) => ({ x: 120 + i * 180, y: i % 2 === 0 ? 258 : 198 }));
    const wires = this.add.graphics();

    levels.forEach((level, i) => {
      const { x, y } = spots[i]!;
      const locked = !save.isUnlocked(level.id);
      const next = spots[i + 1];
      const after = levels[i + 1];
      if (next && after) {
        const live = save.isUnlocked(after.id);
        wires.lineStyle(live ? 6 : 3, live ? UI.mint : UI.line, live ? 0.9 : 0.6);
        wires.lineBetween(x, y, next.x, next.y);
        if (live) this.sendPacket({ x, y }, next, i);
      }

      const index = this.cards.length;
      const node = this.add
        .rectangle(x, y, NODE, NODE, UI.panel)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.select(index))
        .on('pointerdown', () => {
          this.select(index);
          this.startSelected();
        });
      label(this, x, y - 12, level.id, {
        size: 'large',
        bold: true,
        color: locked ? TEXT.off : TEXT.main,
      });
      const best = save.bestFor(level.id);
      const state = locked ? 'LOCKED' : best ? `${best.grade ?? '✓'}` : 'NEW';
      const fragment = save.hasFragment(level.id) ? ' ◆' : '';
      label(this, x, y + 16, state + fragment, {
        size: locked ? 'small' : 'body',
        mono: true,
        bold: true,
        color: locked ? TEXT.off : best ? TEXT.gold : TEXT.mint,
      });
      this.cards.push({ level, node, x, y, locked });
    });

    // Name each world under the middle of its own nodes.
    let first = 0;
    for (const world of WORLDS) {
      const last = first + world.levels.length - 1;
      const x = (spots[first]!.x + spots[last]!.x) / 2;
      label(this, x, 326, world.name, { mono: true, color: TEXT.gold });
      first = last + 1;
    }
  }

  /** A bit of data running along a repaired wire. */
  private sendPacket(
    from: { x: number; y: number },
    to: { x: number; y: number },
    i: number,
  ): void {
    if (settings.get('reducedMotion')) return;
    const packet = this.add.rectangle(from.x, from.y, 10, 10, UI.gold);
    this.tweens.add({
      targets: packet,
      x: to.x,
      y: to.y,
      duration: 1500,
      delay: i * 300,
      repeat: -1,
      repeatDelay: 600,
    });
  }

  private drawPanel(): void {
    this.add.rectangle(GAME.WIDTH / 2, 406, 760, 112, UI.ink, 0.92).setStrokeStyle(2, UI.mint, 0.6);
    this.title = label(this, GAME.WIDTH / 2, 374, '', { size: 'large', bold: true });
    this.details = label(this, GAME.WIDTH / 2, 404, '', { color: TEXT.soft, wrap: 720 });
    this.skinText = label(this, GAME.WIDTH / 2, 440, '', { mono: true, color: TEXT.gold })
      .setPadding(10, 4)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.changeSkin());

    label(
      this,
      GAME.WIDTH / 2,
      510,
      '← →  choose     ENTER  play     C  colour     U  unlock all',
      {
        size: 'small',
        mono: true,
        color: TEXT.soft,
      },
    );
    label(this, 60, 510, 'ESC  back', { size: 'small', mono: true, color: TEXT.soft })
      .setPadding(10, 10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start(SCENES.TITLE));
  }

  private bindKeys(): void {
    const keys = this.input.keyboard;
    for (const key of ['LEFT', 'A'])
      keys?.on(`keydown-${key}`, () => this.select(this.selected - 1));
    for (const key of ['RIGHT', 'D']) {
      keys?.on(`keydown-${key}`, () => this.select(this.selected + 1));
    }
    for (const key of ['ENTER', 'SPACE', 'Z', 'W', 'UP']) {
      keys?.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat) this.startSelected();
      });
    }
    keys?.on('keydown-C', () => this.changeSkin());
    keys?.on('keydown-U', () => {
      save.unlockAll(allLevels().map((level) => level.id));
      this.scene.restart();
    });
    keys?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    keys?.on('keydown', (event: KeyboardEvent) => {
      const digit = /^Digit([1-9])$/.exec(event.code)?.[1];
      const index = Number(digit) - 1;
      if (!digit || index >= this.cards.length) return;
      this.select(index);
      this.startSelected();
    });
  }

  private select(index: number): void {
    const next = (index + this.cards.length) % this.cards.length;
    if (next === this.selected) return;
    this.selected = next;
    bus.emit('sfx', { name: 'select' });
    this.moveHero(settings.get('reducedMotion') ? 0 : 180);
    this.draw();
  }

  private moveHero(duration: number): void {
    const card = this.cards[this.selected];
    if (!card) return;
    this.tweens.killTweensOf(this.hero);
    const spot = { x: card.x, y: card.y - NODE / 2 };
    if (duration === 0) this.hero.setPosition(spot.x, spot.y);
    else this.tweens.add({ targets: this.hero, ...spot, duration, ease: 'Sine.easeOut' });
  }

  private draw(): void {
    this.cards.forEach(({ node, locked }, i) => {
      const on = i === this.selected;
      node.setFillStyle(on ? UI.raised : UI.panel);
      node.setStrokeStyle(on ? 4 : 2, on ? UI.gold : locked ? UI.line : UI.mint);
    });

    const card = this.cards[this.selected];
    if (!card) return;
    this.title.setText(card.level.name);
    this.details.setText(this.describe(card));

    const coins = save.totalCoins;
    const skin = skinAt(save.skin, coins);
    this.hero.setTint(skin.tint);
    this.skinText.setText(`BIT colour: ${skin.name}  ·  ${skinGoal(coins)}`);
  }

  private describe(card: Card): string {
    if (card.locked) return 'Locked. Repair the system before it first.';
    const best = save.bestFor(card.level.id);
    if (!best) return 'Not repaired yet. Tap it or press ENTER to play.';
    const total = (card.level.objects ?? []).filter((object) => object.type === 'coin').length;
    const time = best.timeMs === undefined ? '' : `  ·  ${formatRunTime(best.timeMs)}`;
    const fragment = save.hasFragment(card.level.id) ? '◆ fragment found' : '◇ fragment hidden';
    return `Best: ${best.coins}/${total} coins${time}  ·  ${best.score} pts  ·  ${fragment}`;
  }

  private changeSkin(): void {
    save.setSkin(nextSkin(save.skin, save.totalCoins));
    bus.emit('sfx', { name: 'select' });
    this.draw();
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;
    if (card.locked) {
      bus.emit('sfx', { name: 'error' });
      if (!settings.get('reducedMotion')) this.cameras.main.shake(120, 0.004);
      return;
    }
    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id, respawn: false });
  }
}
