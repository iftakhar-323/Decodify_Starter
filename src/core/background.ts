import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { settings } from '@/systems/Settings';
import type { Theme } from '@/types';
import { seededRandom } from '@/utils/math';

/**
 * Cheap parallax backdrop. Circuit/core themes get a digital atmosphere.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  if (theme.digital) {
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
  const rand = seededRandom(theme.sky);

  // Soft horizon light behind the chip towers.
  const horizon = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  horizon.fillGradientStyle(theme.sky, theme.sky, theme.hillNear, theme.hillNear, 1);
  horizon.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);

  drawCodeRain(scene, theme, rand);
  drawTowers(scene, theme, widthPx, rand, {
    scroll: 0.2,
    colour: theme.hillFar,
    min: 120,
    max: 300,
  });
  drawTowers(scene, theme, widthPx, rand, { scroll: 0.4, colour: theme.sky, min: 60, max: 190 });
}

interface TowerLayer {
  scroll: number;
  colour: number;
  min: number;
  max: number;
}

const SKYLINE_WIDTH = 1024;

/**
 * A skyline of chips with lit pins. Each layer is drawn once into a texture
 * and repeated, because redrawing thousands of rectangles per frame is slow.
 */
function drawTowers(
  scene: Phaser.Scene,
  theme: Theme,
  widthPx: number,
  rand: () => number,
  layer: TowerLayer,
): void {
  const key = `skyline-${theme.sky}-${layer.scroll}`;
  if (!scene.textures.exists(key)) {
    const gfx = scene.make.graphics({}, false);
    for (let x = 0; x < SKYLINE_WIDTH - 60;) {
      const w = Math.min(50 + Math.floor(rand() * 70), SKYLINE_WIDTH - x);
      const h = layer.min + Math.floor(rand() * (layer.max - layer.min));
      const top = GAME.HEIGHT - h;
      gfx.fillStyle(layer.colour, 1);
      gfx.fillRect(x, top, w, h);
      gfx.fillStyle(theme.accent, 0.35);
      gfx.fillRect(x, top, w, 2);
      for (let py = top + 14; py < GAME.HEIGHT - 40; py += 16) {
        for (let px = x + 8; px < x + w - 8; px += 12) {
          if (rand() > 0.28) continue;
          gfx.fillStyle(theme.accent, 0.12 + rand() * 0.25);
          gfx.fillRect(px, py, 5, 3);
        }
      }
      x += w + 8 + Math.floor(rand() * 40);
    }
    gfx.generateTexture(key, SKYLINE_WIDTH, GAME.HEIGHT);
    gfx.destroy();
  }

  const end = widthPx * layer.scroll + GAME.WIDTH;
  for (let x = 0; x < end; x += SKYLINE_WIDTH) {
    scene.add
      .image(x, 0, key)
      .setOrigin(0)
      .setScrollFactor(layer.scroll, 0)
      .setDepth(DEPTH.hills + layer.scroll);
  }
}

function drawCodeRain(scene: Phaser.Scene, theme: Theme, rand: () => number): void {
  const chars = '01{}<>/;$#';
  const still = settings.get('reducedMotion');
  for (let i = 0; i < 16; i++) {
    const column = Array.from({ length: 7 }, () => chars[Math.floor(rand() * chars.length)]);
    const text = scene.add
      .text(20 + i * 60, rand() * GAME.HEIGHT - 140, column.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: `#${theme.accent.toString(16).padStart(6, '0')}`,
      })
      .setAlpha(0.12 + rand() * 0.14)
      .setScrollFactor(0)
      .setDepth(DEPTH.background + 1);
    if (still) continue;
    const duration = 7000 + rand() * 7000;
    scene.tweens
      .add({
        targets: text,
        y: { from: -140, to: GAME.HEIGHT },
        duration,
        repeat: -1,
      })
      .seek(rand() * duration);
  }
}
