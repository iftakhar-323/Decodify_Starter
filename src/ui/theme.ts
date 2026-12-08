import Phaser from 'phaser';
import { GAME } from '@/config/game';
import { settings } from '@/systems/Settings';

/** The whole interface uses these colours and five text sizes. */
export const UI = {
  ink: 0x0b1220,
  panel: 0x16202e,
  raised: 0x24344a,
  line: 0x4a6078,
  mint: 0x7ef2d0,
  gold: 0xffd166,
  red: 0xff6b81,
} as const;

export const TEXT = {
  main: '#ffffff',
  soft: '#c9d6e8',
  mint: '#7ef2d0',
  gold: '#ffe9a8',
  red: '#ffb4b4',
  off: '#93a5bb',
} as const;

export const SIZE = { small: 14, body: 16, large: 20, title: 34, hero: 64 } as const;

interface LabelOptions {
  size?: keyof typeof SIZE;
  color?: string;
  mono?: boolean;
  bold?: boolean;
  /** Dark edge, for text drawn straight on the game world. */
  outline?: boolean;
  wrap?: number;
  /** Follow the player's text size setting. */
  scales?: boolean;
}

export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  options: LabelOptions = {},
): Phaser.GameObjects.Text {
  const scale = options.scales ? settings.level('text') / 100 : 1;
  const object = scene.add.text(x, y, text, {
    fontFamily: options.mono ? GAME.MONO : GAME.FONT,
    fontSize: `${Math.round(SIZE[options.size ?? 'body'] * scale)}px`,
    fontStyle: options.bold ? 'bold' : 'normal',
    color: options.color ?? TEXT.main,
  });
  if (options.outline) object.setStroke('#0b1220', 5);
  if (options.wrap) object.setWordWrapWidth(options.wrap).setAlign('center');
  return object.setOrigin(0.5);
}

/** True on phones and tablets. */
export function isTouch(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}
