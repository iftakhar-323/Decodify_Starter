import Phaser from 'phaser';
import { THEMES } from '@/config/theme';
import type { ThemeName } from '@/types';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  checkpoint: 'checkpoint',
  ram: 'ram',
  leak: 'leak',
  tracer: 'tracer',
  fragment: 'fragment',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#4fae56';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#6fd272';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#4fae56';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8ab63';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

function drawCheckpoint(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#5c6b7a';
  ctx.fillRect(14, 8, 4, 22);
  ctx.fillStyle = '#8fa3b8';
  ctx.fillRect(14, 8, 2, 22);
  circle(ctx, 16, 8, 5);
  ctx.fillStyle = '#9fb4cc';
  ctx.fill();
  circle(ctx, 16, 8, 3);
  ctx.fillStyle = '#dbe7ff';
  ctx.fill();
}

function drawRam(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  rounded(ctx, 6, 8, 20, 16, 3);
  ctx.fillStyle = '#2a9d8f';
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(10, 12, 4, 8);
  ctx.fillRect(16, 12, 4, 8);
  ctx.fillRect(22, 12, 2, 8);
  ctx.fillStyle = '#e8fff8';
  ctx.fillRect(10, 12, 4, 2);
}

function drawLeak(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  circle(ctx, 16, 18, 12);
  ctx.fillStyle = '#c084fc';
  ctx.fill();
  circle(ctx, 16, 14, 8);
  ctx.fillStyle = '#e9d5ff';
  ctx.fill();
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(11, 12, 3, 3);
  ctx.fillRect(18, 12, 3, 3);
}

function drawTracer(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Ghostly hero silhouette
  ctx.fillStyle = 'rgba(183, 148, 246, 0.85)';
  rounded(ctx, 10, 6, 12, 10, 3);
  ctx.fill();
  rounded(ctx, 8, 16, 16, 12, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(12, 10, 2, 2);
  ctx.fillRect(18, 10, 2, 2);
}

function drawFragment(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#7ef2d0';
  ctx.beginPath();
  ctx.moveTo(16, 4);
  ctx.lineTo(28, 16);
  ctx.lineTo(16, 28);
  ctx.lineTo(4, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8fff8';
  ctx.beginPath();
  ctx.moveTo(16, 10);
  ctx.lineTo(22, 16);
  ctx.lineTo(16, 22);
  ctx.lineTo(10, 16);
  ctx.closePath();
  ctx.fill();
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#2a3140';
  rounded(ctx, 4, 4, 24, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#121820';
  rounded(ctx, 6, 6, 20, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(8, 9, 16, 9);
  ctx.fillStyle = '#e8fff8';
  ctx.fillRect(9, 10, 6, 2);
  ctx.fillStyle = '#94a3b8';
  rounded(ctx, 12, 24, 8, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#5c6778';
  ctx.fillRect(10, 28, 12, 2);
}

function drawWalker(ctx: Ctx): void {
  // two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#8f5cf7';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#b58bff';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // feet
    ctx.fillStyle = '#4a2f99';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawHero(ctx: Ctx): void {
  const cyan = '#22d3ee';
  const cyanDark = '#0891b2';
  const cable = '#ff6b6b';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const bob = index >= 1 && index <= 4 && (index - 1) % 2 === 1 ? 1 : 0;
    const hurt = index === 7;
    const blinkOff = index === 0 || index === 2 || index === 4;

    ctx.fillStyle = cyan;
    rounded(ctx, ox + 7, 8 + bob, 18, 18, 6);
    ctx.fill();
    ctx.fillStyle = cyanDark;
    rounded(ctx, ox + 9, 22 + bob, 14, 4, 2);
    ctx.fill();

    ctx.fillStyle = cable;
    ctx.fillRect(ox + 22, 14 + bob, 6, 2);
    ctx.fillRect(ox + 25, 14 + bob, 2, 5);

    ctx.fillStyle = '#041015';
    ctx.fillRect(ox + 11, 13 + bob, 10, 8);
    if (hurt) {
      ctx.strokeStyle = '#ff8ba5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ox + 12, 14 + bob);
      ctx.lineTo(ox + 20, 20 + bob);
      ctx.moveTo(ox + 20, 14 + bob);
      ctx.lineTo(ox + 12, 20 + bob);
      ctx.stroke();
    } else if (!blinkOff) {
      ctx.fillStyle = '#7ef2d0';
      ctx.fillRect(ox + 18, 16 + bob, 2, 6);
    }

    ctx.strokeStyle = '#083344';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 7, 8 + bob, 18, 18, 6);
    ctx.stroke();
    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  for (const name of Object.keys(THEMES) as ThemeName[]) {
    const theme = THEMES[name];
    makeCanvas(scene, `tile-body-${name}`, 32, 32, (ctx) => {
      ctx.fillStyle = theme.tileBody;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 22, 32, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });
    makeCanvas(scene, `tile-top-${name}`, 32, 32, (ctx) => {
      ctx.fillStyle = theme.tileBody;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = theme.tileTop;
      ctx.fillRect(0, 0, 32, 9);
      ctx.fillStyle = theme.tileLight;
      ctx.fillRect(0, 0, 32, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 9, 32, 2);
    });
  }
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.checkpoint, 32, 32, drawCheckpoint);
  makeCanvas(scene, TEX.ram, 32, 32, drawRam);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.leak, 32, 32, drawLeak);
  makeCanvas(scene, TEX.tracer, 32, 32, drawTracer);
  makeCanvas(scene, TEX.fragment, 32, 32, drawFragment);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
