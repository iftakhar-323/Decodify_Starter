import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { isAiConfigured } from '@/ai/client';
import { skinAt } from '@/content/skins';
import { save } from '@/systems/SaveManager';
import { settings } from '@/systems/Settings';
import { Menu } from '@/ui/Menu';
import { TEXT, label } from '@/ui/theme';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Ready-made examples live in public/assets/demo-*.png. Uncomment to try
    // them before drawing your own (see docs/CHARACTERS.md).
    // this.load.spritesheet('demo-hero', 'assets/demo-hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    // this.load.image('demo-npc', 'assets/demo-npc.png');
    // this.load.spritesheet('demo-enemy', 'assets/demo-enemy.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // Your hero: an 8-frame strip, 32×32 per frame (256×32 total).
    // this.load.spritesheet('my-hero', 'assets/hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // NPC or single sprite: a 32×32 PNG with a transparent background.
    // this.load.image('npc-smith', 'assets/npc-smith.png');
    //
    // Then point `PLAYER_SPEC.texture` (src/content/player.ts) or the level
    // object's `"texture"` at the new key.
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

const RESET_HINT = 'M  mute     R  reset saved progress';

/** The title types these by itself, so the idea is clear before play starts. */
const DEMO = [
  { text: 'make me giant', scale: 4.4, speed: 1 },
  { text: 'make me fast', scale: 3, speed: 3 },
  { text: 'gravity is optional', scale: 3, speed: 1 },
] as const;
const HERO_Y = 326;

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.resetArmed = false;
    createBackground(this, resolveTheme('circuit'), GAME.WIDTH);
    const x = GAME.WIDTH / 2;

    label(this, x, 82, 'DECODIFY', { size: 'hero', bold: true }).setStroke('#0b1220', 12);
    label(this, x, 136, 'Type a sentence. Change the rules of the game.', {
      size: 'large',
      outline: true,
    });
    this.playDemo(x);

    new Menu(
      this,
      [
        { label: 'Play', onSelect: () => this.play() },
        { label: 'Settings', onSelect: () => this.openSettings() },
      ],
      { x, y: 376, width: 260, upConfirms: true },
    );

    const ai = isAiConfigured() ? 'ROOT: AI online' : 'ROOT: offline brain, everything works';
    label(this, x, 474, ai, { size: 'small', mono: true, color: TEXT.mint, outline: true });
    this.footer = label(this, x, 510, RESET_HINT, {
      size: 'small',
      mono: true,
      color: TEXT.soft,
      outline: true,
    });

    this.input.keyboard?.on('keydown-Z', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private playDemo(x: number): void {
    const skin = skinAt(save.skin, save.totalCoins);
    const hero = this.add
      .sprite(x, HERO_Y, PLAYER_SPEC.texture, 0)
      .setScale(3)
      .setOrigin(0.5, 0.9)
      .setTint(skin.tint)
      .play('player-run');
    const line = label(this, x, 176, '', { mono: true, color: TEXT.gold })
      .setBackgroundColor('#0b1220ee')
      .setPadding(14, 8);

    let index = 0;
    let typed = 0;
    const tick = (): void => {
      const demo = DEMO[index % DEMO.length]!;
      typed += 1;
      if (typed <= demo.text.length) {
        line.setText(`> ${demo.text.slice(0, typed)}_`);
        this.time.delayedCall(70, tick);
        return;
      }
      line.setText(`> ${demo.text}`);
      hero.anims.timeScale = demo.speed;
      const still = settings.get('reducedMotion');
      this.tweens.add({ targets: hero, scale: demo.scale, duration: still ? 0 : 260 });
      const floats = index % DEMO.length === 2;
      if (floats && !still) {
        this.tweens.add({ targets: hero, y: HERO_Y - 40, duration: 900, yoyo: true });
      }
      this.time.delayedCall(2200, () => {
        hero.setScale(3).setY(HERO_Y);
        hero.anims.timeScale = 1;
        index += 1;
        typed = 0;
        tick();
      });
    };
    tick();
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private openSettings(): void {
    this.scene.launch(SCENES.SETTINGS, { from: SCENES.TITLE });
    this.scene.sleep();
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor(TEXT.red);
      this.time.delayedCall(2500, () => {
        if (!this.resetArmed) return;
        this.resetArmed = false;
        this.footer.setText(RESET_HINT).setColor(TEXT.soft);
      });
      return;
    }
    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor(TEXT.mint);
  }
}
