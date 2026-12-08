import Phaser from 'phaser';
import { aiDebrief } from '@/ai/interpret';
import { authoredDebrief } from '@/hack/debrief';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel, WORLDS } from '@/levels/worlds';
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
    const timeLabel = data.timeMs !== undefined ? formatRunTime(data.timeMs) : formatRunTime(0);

    createBackground(this, resolveTheme(complete ? 'circuit' : 'core'), GAME.WIDTH);
    this.add
      .rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 620, GAME.HEIGHT, 0x0b1220, 0.82)
      .setDepth(DEPTH.tiles);

    this.add
      .text(GAME.WIDTH / 2, 64, complete ? 'LEVEL COMPLETE' : 'GAME OVER', {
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
        .text(GAME.WIDTH / 2, 116, `GRADE  ${grade}`, {
          fontFamily: GAME.FONT,
          fontSize: '34px',
          color: '#ffd166',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    this.add
      .text(GAME.WIDTH / 2, 152, level?.name ?? data.levelId, {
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
          `Source fragment   ${save.hasFragment(data.levelId) ? '◆ found' : '◇ still hidden'}`,
        ]
      : [`Coins collected   ${data.coins}`, `Score             ${data.score}`];

    this.add
      .text(GAME.WIDTH / 2, 178, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#dbe7ff',
        align: 'left',
        lineSpacing: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      const bestTime = best.timeMs !== undefined ? `  ·  ${formatRunTime(best.timeMs)}` : '';
      this.add
        .text(
          GAME.WIDTH / 2,
          334,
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

    const debrief = this.add
      .text(GAME.WIDTH / 2, complete ? 356 : 270, `ROOT: ${authoredDebrief(data)}`, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    // The authored line is already on screen. Swap it only if AI answers in time.
    if (!(complete && data.levelId === '2-3')) {
      void aiDebrief(data, level?.name ?? data.levelId).then((line) => {
        if (line && debrief.active) debrief.setText(`ROOT: ${line}`);
      });
    }

    if (complete && data.levelId === '2-3') {
      debrief.setVisible(false);
      const readAll = WORLDS.every((w) => w.levels.every((l) => save.hasFragment(l.id)));
      const ending = readAll
        ? 'ROOT: You read my source. Nobody reads the source.'
        : 'ROOT: You were never the bug.';
      this.add
        .text(GAME.WIDTH / 2, 362, 'SYSTEM RESTORED', {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#7ef2d0',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
      this.add
        .text(GAME.WIDTH / 2, 384, ending, {
          fontFamily: GAME.FONT,
          fontSize: '15px',
          color: '#e8fff8',
          align: 'center',
          wordWrap: { width: 700 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    const buttonY = complete && data.levelId === '2-3' ? 426 : 396;

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, buttonY, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, buttonY + 54, 'Retry this level', {
        onClick: () => this.retry(),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, buttonY, complete ? 'Back to level select' : 'Try again', {
        primary: true,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(
        this,
        GAME.WIDTH / 2,
        buttonY + 50,
        complete ? 'Retry this level' : 'Level select',
        {
          onClick: () => (complete ? this.retry() : this.toSelect()),
        },
      );
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 26,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : complete
            ? 'ENTER / ESC  level select      R  retry'
            : 'ENTER / R  try again      ESC  level select',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else if (complete) this.toSelect();
      else this.retry();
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
