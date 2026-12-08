import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import { gradeRun } from '@/utils/grade';
import { formatRunTime } from '@/utils/timeFormat';
import type { RunResult } from '@/types';

/** End-of-level / game-over screen. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);

    const deaths = data.deaths ?? 0;
    const hacks = data.hacks ?? 0;
    const totalCoins = data.totalCoins ?? 0;
    const grade = complete ? gradeRun({ deaths, coins: data.coins, totalCoins }) : null;
    const timeLabel =
      data.timeMs !== undefined ? formatRunTime(data.timeMs) : formatRunTime(0);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x10251c : 0x26141a, 0.92)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    this.add
      .text(GAME.WIDTH / 2, 96, complete ? 'LEVEL COMPLETE' : 'GAME OVER', {
        fontFamily: GAME.FONT,
        fontSize: '50px',
        fontStyle: 'bold',
        color: complete ? '#b7f0c8' : '#ffb4b4',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (grade) {
      this.add
        .text(GAME.WIDTH / 2, 148, `GRADE  ${grade}`, {
          fontFamily: GAME.FONT,
          fontSize: '34px',
          color: '#ffd166',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    this.add
      .text(GAME.WIDTH / 2, 182, level?.name ?? data.levelId, {
        fontFamily: GAME.FONT,
        fontSize: '18px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const lines = complete
      ? [
          `Time              ${timeLabel}`,
          `Deaths            ${deaths}`,
          `Hacks used        ${hacks}`,
          `Level coins       ${data.coins} / ${totalCoins}`,
          `Score             ${data.score}`,
          `Lives remaining   ${data.lives}`,
        ]
      : [`Coins collected   ${data.coins}`, `Score             ${data.score}`];

    this.add
      .text(GAME.WIDTH / 2, 214, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#dbe7ff',
        align: 'center',
        lineSpacing: 7,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      const bestTime =
        best.timeMs !== undefined ? `  ·  ${formatRunTime(best.timeMs)}` : '';
      this.add
        .text(
          GAME.WIDTH / 2,
          340,
          `best on this level   ${best.coins} coins  ·  ${best.score} pts${bestTime}`,
          {
            fontFamily: GAME.MONO,
            fontSize: '13px',
            color: '#9fb4cc',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && data.levelId === '2-3') {
      this.add
        .text(GAME.WIDTH / 2, 372, 'SYSTEM RESTORED', {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#7ef2d0',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
      this.add
        .text(GAME.WIDTH / 2, 396, 'ROOT: You were never the bug.', {
          fontFamily: GAME.FONT,
          fontSize: '15px',
          color: '#e8fff8',
          align: 'center',
          wordWrap: { width: 700 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    const buttonY = complete && data.levelId === '2-3' ? 438 : 400;

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, buttonY, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, buttonY + 60, 'Retry this level', {
        onClick: () => this.retry(),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, buttonY, complete ? 'Back to level select' : 'Try again', {
        primary: !complete,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, buttonY + 60, 'Level select', {
        onClick: () => this.toSelect(),
      });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 26,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER / ESC  level select      R  retry',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    this.scene.start(SCENES.GAME, { levelId, respawn: false });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId, respawn: false });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}