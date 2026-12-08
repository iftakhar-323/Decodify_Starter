import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { SIZE, UI } from '@/ui/theme';
import { input } from '@/systems/InputManager';

/**
 * On-screen controls for touch devices.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: Phaser.Scene,
    private onHack?: () => void,
  ) {
    scene.input.addPointer(3);

    const y = GAME.HEIGHT - 54;
    this.makeButton(62, y, 46, '◀', 'left');
    this.makeButton(170, y, 46, '▶', 'right');
    this.makeButton(278, y, 36, '▼', 'down');
    this.makeHackButton(GAME.WIDTH - 186, y);
    this.makeButton(GAME.WIDTH - 66, y, 50, '▲', 'jump');
  }

  private makeHackButton(x: number, y: number): void {
    const circle = this.scene.add
      .circle(x, y, 46, UI.mint, 0.3)
      .setStrokeStyle(3, UI.mint, 0.9)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true });

    const label = this.scene.add
      .text(x, y, 'HACK', {
        fontFamily: GAME.MONO,
        fontSize: `${SIZE.large}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    circle.on('pointerdown', () => this.onHack?.());
    this.objects.push(circle, label);
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'down' | 'jump',
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.8)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.34 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('down', false);
    input.setTouch('jump', false);
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
