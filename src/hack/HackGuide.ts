import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { Gate } from '@/entities/Gate';
import { RAM_MAX } from '@/hack/HackSystem';
import { labelFor, commandsFor } from '@/hack/lexicon';
import type { HackOp, HackStep } from '@/hack/types';
import type { GameScene } from '@/scenes/GameScene';
import { keyBindings, keyName } from '@/systems/KeyBindings';
import { TEXT, UI, isTouch, label } from '@/ui/theme';

const PROMPT_RANGE = 6 * GAME.TILE_SIZE;
/** Hacks the player has used since the page loaded. No more prompts for those. */
const learned = new Set<HackOp>();

type Box = Phaser.GameObjects.GameObject & { getBounds(): Phaser.Geom.Rectangle };

/**
 * Shows what a hack would touch: gold frames while typing, and one short
 * "press E" prompt the first time a new kind of obstacle comes close.
 */
export class HackGuide {
  private frames: Phaser.GameObjects.Graphics;
  /** Three small lights over BIT, one per RAM block. */
  private lights: Phaser.GameObjects.Rectangle[];
  private prompt: Phaser.GameObjects.Text;
  private lessons: HackOp[];
  private offs: Array<() => void>;

  constructor(
    private scene: GameScene,
    private nearestGate: () => Gate | null,
  ) {
    this.frames = scene.add.graphics().setDepth(DEPTH.effects);
    this.prompt = label(scene, 0, 0, '', {
      bold: true,
      color: TEXT.gold,
      outline: true,
      scales: true,
    })
      .setDepth(DEPTH.effects)
      .setVisible(false);
    this.lights = Array.from({ length: RAM_MAX }, () =>
      scene.add.rectangle(0, 0, 5, 4, UI.mint).setDepth(DEPTH.player + 1),
    );
    const fresh = commandsFor(scene.levelDef.id).filter((entry) => entry.isNew);
    this.lessons = (['open', 'bridge', 'disarm'] as const).filter((op) =>
      fresh.some(({ step }) => step === op),
    );
    this.offs = [
      bus.on('hack:preview', ({ steps }) => this.drawFrames(steps)),
      bus.on('hack:run', ({ op }) => void learned.add(op)),
    ];
  }

  update(ram: number): void {
    const { player } = this.scene;
    const top = player.getBounds().top - 5;
    this.lights.forEach((light, i) => {
      light.setPosition(player.x + (i - 1) * 8, top).setFillStyle(i < ram ? UI.mint : UI.line);
    });
    const op = this.lessons.find(
      (lesson) =>
        !learned.has(lesson) &&
        this.targets(lesson).some(
          (target) => Math.abs(target.getBounds().centerX - player.x) < PROMPT_RANGE,
        ),
    );
    this.prompt.setVisible(op !== undefined);
    if (!op) return;
    const key = isTouch() ? 'Tap HACK' : `Press ${keyName(keyBindings.key('hack'))}`;
    this.prompt.setText(`${key}: ${labelFor(op)}`).setPosition(player.x, player.y - 42);
  }

  destroy(): void {
    this.offs.forEach((off) => off());
  }

  private targets(step: HackStep): Box[] {
    const { groups, player } = this.scene;
    const list = (group: { getChildren(): Phaser.GameObjects.GameObject[] }): Box[] =>
      group.getChildren() as Box[];
    switch (step) {
      case 'open': {
        const gate = this.nearestGate();
        return gate ? [gate] : [];
      }
      case 'bridge':
        return list(groups.phantoms);
      case 'disarm':
        return list(groups.hazards);
      case 'freeze':
        return [...list(groups.enemies), ...list(groups.tracers)];
      case 'enemies.slow':
      case 'enemies.big':
      case 'enemies.fast':
        return list(groups.enemies);
      case 'float':
      case 'hero.big':
      case 'hero.fast':
        return [player];
    }
  }

  private drawFrames(steps: readonly HackStep[]): void {
    this.frames.clear().lineStyle(3, UI.gold, 1);
    const view = this.scene.cameras.main.worldView;
    for (const target of steps.flatMap((step) => this.targets(step))) {
      const box = target.getBounds();
      if (!Phaser.Geom.Intersects.RectangleToRectangle(box, view)) continue;
      this.frames.strokeRect(box.x - 4, box.y - 4, box.width + 8, box.height + 8);
    }
  }
}
