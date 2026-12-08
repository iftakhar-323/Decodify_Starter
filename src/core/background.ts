import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Cheap parallax backdrop. Circuit/core themes get a digital atmosphere.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const digital = theme.sky === 0x071a1f || theme.sky === 0x1a0710;
  if (digital) {
    drawCircuitBackdrop(scene, theme, widthPx);
    return;
  }

  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(0xffffff, 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 80);
  sun.fillStyle(0xffffff, 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}

function drawCircuitBackdrop(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  const gfx = scene.add.graphics().setScrollFactor(0.15).setDepth(DEPTH.hills);
  gfx.lineStyle(1, theme.accent, 0.25);
  for (let x = 0; x < widthPx + 200; x += 64) {
    gfx.lineBetween(x, 40, x + 40, 40);
    gfx.lineBetween(x + 40, 40, x + 40, 120);
    gfx.strokeCircle(x + 40, 120, 3);
  }

  const chars = '01{}<>/\\$#';
  for (let i = 0; i < 18; i++) {
    const text = scene.add
      .text(
        ((i * 97) % (GAME.WIDTH - 40)) + 20,
        ((i * 53) % (GAME.HEIGHT - 80)) + 20,
        chars[i % chars.length]!,
        { fontFamily: GAME.MONO, fontSize: '14px', color: '#ffffff44' },
      )
      .setScrollFactor(0.05)
      .setDepth(DEPTH.clouds);
    scene.tweens.add({
      targets: text,
      y: text.y + 180,
      alpha: 0.05,
      duration: 6000 + i * 200,
      repeat: -1,
      yoyo: false,
      onRepeat: () => {
        text.y = -20;
        text.setAlpha(0.35);
      },
    });
  }
}
