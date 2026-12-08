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
  firewall: 'firewall',
  halo: 'halo',
  pit: 'pit',
  vignette: 'vignette',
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
  circle(ctx, 16, 19, 12.5);
  ctx.fillStyle = '#581c87';
  ctx.fill();
  circle(ctx, 16, 19, 11.5);
  ctx.fillStyle = '#c084fc';
  ctx.fill();
  // drip
  circle(ctx, 24, 9, 3);
  ctx.fill();
  circle(ctx, 12, 13, 4);
  ctx.fillStyle = '#e9d5ff';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(9, 16, 5, 5);
  ctx.fillRect(18, 16, 5, 5);
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(10, 18, 3, 3);
  ctx.fillRect(19, 18, 3, 3);
  ctx.fillRect(13, 24, 6, 2);
}

/** A corrupted copy of BIT, torn into shifted scanline slices. */
function drawTracer(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  for (let y = 5; y < 29; y += 4) {
    const shift = [0, 3, -2, 1, -3, 2][(y - 5) / 4] ?? 0;
    ctx.fillStyle = '#b794f6';
    ctx.fillRect(7 + shift, y, 18, 3);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(5 + shift, y, 2, 3);
  }
  ctx.fillStyle = '#12061f';
  ctx.fillRect(9, 10, 15, 9);
  ctx.fillStyle = '#ff4d6d';
  ctx.fillRect(12, 13, 3, 4);
  ctx.fillRect(19, 13, 3, 4);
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

/** BIT: a small process with a screen for a face and a loose cable for a scarf. */
function drawHero(ctx: Ctx): void {
  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    const running = index >= 1 && index <= 4;
    const phase = running ? index - 1 : 0;
    const bob = running && phase % 2 === 1 ? 1 : 0;
    const jump = index === 5;
    const fall = index === 6;
    const hurt = index === 7;

    // feet
    const swing = running ? ([3, 0, -3, 0][phase] ?? 0) : 0;
    const spread = fall || hurt ? 2 : 0;
    const footY = jump ? 24 : 26;
    ctx.fillStyle = '#0e4a5c';
    rounded(ctx, ox + 9 + swing - spread, footY, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 17 - swing + spread, footY, 6, 4, 2);
    ctx.fill();

    // cable scarf, trailing behind
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 8, 20 + bob);
    const tail = jump ? 25 : fall ? 13 : 18 + (phase % 2) * 3;
    ctx.quadraticCurveTo(ox + 4, 20 + bob, ox + 2, tail);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(ox + 1, tail - 1, 3, 3);

    // body
    ctx.fillStyle = '#083344';
    rounded(ctx, ox + 6, 5 + bob, 20, 22, 7);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    rounded(ctx, ox + 7, 6 + bob, 18, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    rounded(ctx, ox + 9, 7 + bob, 12, 2, 1);
    ctx.fill();
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(ox + 9, 23 + bob, 14, 2);

    // screen
    ctx.fillStyle = '#041015';
    rounded(ctx, ox + 10, 10 + bob, 14, 10, 3);
    ctx.fill();

    // face
    if (hurt) {
      ctx.strokeStyle = '#ff8ba5';
      ctx.lineWidth = 1.5;
      for (const ex of [14, 20]) {
        ctx.beginPath();
        ctx.moveTo(ox + ex - 1.5, 13 + bob);
        ctx.lineTo(ox + ex + 1.5, 16.5 + bob);
        ctx.moveTo(ox + ex + 1.5, 13 + bob);
        ctx.lineTo(ox + ex - 1.5, 16.5 + bob);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = '#7ef2d0';
    const eyeH = fall ? 5 : 4;
    ctx.fillRect(ox + 13, 12 + bob, 2, eyeH);
    ctx.fillRect(ox + 19, 12 + bob, 2, eyeH);
    if (jump) ctx.fillRect(ox + 15, 17 + bob, 4, 2);
    else ctx.fillRect(ox + 15, 18 + bob, 4, 1);
  };

  ctx.clearRect(0, 0, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE);
  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/** Seamless 32x64 strip of falling characters for firewall gates. */
function drawFirewall(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 64);
  ctx.fillStyle = 'rgba(255, 45, 85, 0.28)';
  ctx.fillRect(6, 0, 20, 64);
  ctx.fillStyle = '#ff4d6d';
  ctx.fillRect(5, 0, 2, 64);
  ctx.fillRect(25, 0, 2, 64);
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['1', '0', 'x', '1', '0'].forEach((char, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#ffd0d8' : '#ff8ba5';
    ctx.fillText(char, i % 2 === 0 ? 12 : 20, 6.4 + i * 12.8);
  });
}

/** Printed traces on the body of digital tiles. */
function drawTraces(ctx: Ctx, colour: string, top: number): void {
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, top + 6.5);
  ctx.lineTo(10, top + 6.5);
  ctx.lineTo(15, top + 11.5);
  ctx.lineTo(32, top + 11.5);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fillRect(22, top + 10, 4, 4);
  ctx.globalAlpha = 1;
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
      if (theme.digital) {
        drawTraces(ctx, theme.tileLight, 4);
        return;
      }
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
      if (theme.digital) drawTraces(ctx, theme.tileLight, 12);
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
  makeCanvas(scene, TEX.pit, 8, 64, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, 'rgba(11, 18, 32, 0.6)');
    gradient.addColorStop(0.5, 'rgba(11, 18, 32, 0.95)');
    gradient.addColorStop(1, 'rgba(5, 8, 15, 1)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 8, 64);
  });
  makeCanvas(scene, TEX.halo, 64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
  makeCanvas(scene, TEX.vignette, 240, 135, (ctx) => {
    const gradient = ctx.createRadialGradient(120, 67, 70, 120, 67, 150);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 240, 135);
  });
  makeCanvas(scene, TEX.firewall, 32, 64, drawFirewall);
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
