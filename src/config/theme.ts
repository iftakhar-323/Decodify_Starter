import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 */
export const THEMES: Record<ThemeName, Theme> = {
  meadow: {
    sky: 0x7dc4e8,
    hillFar: 0x9fd39a,
    hillNear: 0x6fb56a,
    cloud: 0xf6fbff,
    accent: 0x3f8f4a,
    tileTop: '#4fae56',
    tileLight: '#6fd272',
    tileBody: '#7a5230',
  },
  cave: {
    sky: 0x191a2b,
    hillFar: 0x2b2d46,
    hillNear: 0x3a3d5c,
    cloud: 0x4b4e73,
    accent: 0x8f7bd8,
    tileTop: '#6b5bb0',
    tileLight: '#8f7bd8',
    tileBody: '#2b2d46',
  },
  dusk: {
    sky: 0x3b2b57,
    hillFar: 0x5b3f74,
    hillNear: 0x7c4f7e,
    cloud: 0xf0b8a8,
    accent: 0xe38f5c,
    tileTop: '#c9744a',
    tileLight: '#e38f5c',
    tileBody: '#4d3358',
  },
  circuit: {
    sky: 0x071a1f,
    hillFar: 0x0d2f36,
    hillNear: 0x13444c,
    cloud: 0x1f6f78,
    accent: 0x3df5d0,
    tileTop: '#1fb89a',
    tileLight: '#3df5d0',
    tileBody: '#12343b',
    digital: true,
  },
  core: {
    sky: 0x1a0710,
    hillFar: 0x360d1e,
    hillNear: 0x4c1329,
    cloud: 0x781f3a,
    accent: 0xff4d6d,
    tileTop: '#d43a58',
    tileLight: '#ff7a92',
    tileBody: '#3a1220',
    digital: true,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}

export function tileKeysFor(theme: ThemeName | string | undefined): {
  top: string;
  body: string;
} {
  const key = (theme && theme in THEMES ? theme : 'meadow') as ThemeName;
  return { top: `tile-top-${key}`, body: `tile-body-${key}` };
}
