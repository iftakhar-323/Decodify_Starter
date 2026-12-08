import Phaser from 'phaser';
import { aiDebrief } from '@/ai/interpret';
import { authoredDebrief } from '@/hack/debrief';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { allLevels, getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { settings } from '@/systems/Settings';
import { Menu, type MenuItem } from '@/ui/Menu';
import { TEXT, UI, label } from '@/ui/theme';
import { gradeRun, nextGradeTip } from '@/utils/grade';
import { formatRunTime } from '@/utils/timeFormat';
import type { RunResult } from '@/types';

const FINAL_LEVEL = '2-3';

/** End-of-level / game-over screen. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const x = GAME.WIDTH / 2;

    createBackground(this, resolveTheme(complete ? 'circuit' : 'core'), GAME.WIDTH);
    this.add.rectangle(x, GAME.HEIGHT / 2, 660, GAME.HEIGHT, UI.ink, 0.9);
    label(this, x, 44, complete ? 'SYSTEM REPAIRED' : 'GAME OVER', {
      size: 'title',
      bold: true,
      color: complete ? TEXT.mint : TEXT.red,
    });
    label(this, x, 78, getLevel(data.levelId)?.name ?? data.levelId, {
      size: 'large',
      color: TEXT.soft,
    });

    if (complete) this.drawReport(data);
    else this.drawEncouragement(data);
    this.drawRoot(data, complete ? 342 : 250);

    const next = complete ? nextLevel(data.levelId) : undefined;
    new Menu(this, this.choices(complete, next), { x, y: 392, gap: 46 });
    label(this, x, 522, 'ENTER  choose     R  retry     ESC  level select', {
      size: 'small',
      mono: true,
      color: TEXT.off,
    });

    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private choices(complete: boolean, next?: { id: string; name: string }): MenuItem[] {
    const retry = {
      label: complete ? 'Retry this level' : 'Try again',
      onSelect: () => this.retry(),
    };
    const select = { label: 'Level select', onSelect: () => this.toSelect() };
    if (next) {
      return [
        { label: `Next: ${next.name}`, onSelect: () => this.startNext(next.id) },
        retry,
        select,
      ];
    }
    if (complete) return [select, retry];
    const help = {
      label: 'Make it easier (Settings)',
      onSelect: () => {
        this.scene.launch(SCENES.SETTINGS, { from: SCENES.RESULT });
        this.scene.sleep();
      },
    };
    return [retry, help, select];
  }

  private drawReport(data: RunResult): void {
    const x = GAME.WIDTH / 2;
    const run = {
      deaths: data.deaths ?? 0,
      coins: data.coins,
      totalCoins: data.totalCoins ?? 0,
    };

    this.add.rectangle(x - 210, 190, 130, 150, UI.panel).setStrokeStyle(3, UI.gold);
    const grade = label(this, x - 210, 180, gradeRun(run), {
      size: 'hero',
      bold: true,
      color: TEXT.gold,
    });
    label(this, x - 210, 242, 'GRADE', { size: 'small', mono: true, color: TEXT.soft });
    if (!settings.get('reducedMotion')) {
      grade.setScale(2.4).setAlpha(0);
      this.tweens.add({ targets: grade, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    }

    const found = save.hasFragment(data.levelId);
    const rows: Array<[string, string]> = [
      ['Coins', `${run.coins} / ${run.totalCoins}`],
      ['Deaths', `${run.deaths}`],
      ['Time', formatRunTime(data.timeMs ?? 0)],
      ['Hacks used', `${data.hacks ?? 0}`],
      ['Score', `${data.score}`],
      ['Source fragment', found ? '◆ found' : '◇ hidden'],
    ];
    rows.forEach(([name, value], i) => {
      const y = 122 + i * 27;
      label(this, x - 110, y, name, { color: TEXT.soft }).setOrigin(0, 0.5);
      label(this, x + 290, y, value, { mono: true }).setOrigin(1, 0.5);
    });
    label(this, x, 302, nextGradeTip(run), { bold: true, color: TEXT.gold });
  }

  private drawEncouragement(data: RunResult): void {
    const x = GAME.WIDTH / 2;
    label(this, x, 142, `Score ${data.score}   ·   ${data.coins} coins`, { mono: true });
    label(
      this,
      x,
      192,
      'Too hard? Settings can slow the game down, refill RAM faster or turn damage off.',
      { color: TEXT.gold, wrap: 560 },
    );
  }

  private drawRoot(data: RunResult, y: number): void {
    const text = label(this, GAME.WIDTH / 2, y, '', { mono: true, color: TEXT.mint, wrap: 620 });
    if (data.outcome === 'complete' && data.levelId === FINAL_LEVEL) {
      const readAll = allLevels().every((level) => save.hasFragment(level.id));
      text.setText(
        readAll
          ? 'ROOT: You read my source. Nobody reads the source.'
          : 'ROOT: You were never the bug.',
      );
      return;
    }
    // The authored line is already on screen. Swap it only if AI answers in time.
    text.setText(`ROOT: ${authoredDebrief(data)}`);
    const name = getLevel(data.levelId)?.name ?? data.levelId;
    void aiDebrief(data, name).then((line) => {
      if (line && text.active) text.setText(`ROOT: ${line}`);
    });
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
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
