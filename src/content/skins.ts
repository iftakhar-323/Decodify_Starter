/** Paint jobs for BIT, unlocked by the best coin count of every level added up. */
export interface Skin {
  name: string;
  tint: number;
  coins: number;
}

const CLASSIC: Skin = { name: 'Classic', tint: 0xffffff, coins: 0 };

export const SKINS: readonly Skin[] = [
  CLASSIC,
  { name: 'Mint', tint: 0x8dffce, coins: 20 },
  { name: 'Sunset', tint: 0xffb27a, coins: 50 },
  { name: 'Violet', tint: 0xd0a6ff, coins: 85 },
  { name: 'Gold', tint: 0xffe066, coins: 115 },
];

/** The chosen skin, or Classic if it is unknown or still locked. */
export function skinAt(index: number, coins: number): Skin {
  const skin = SKINS[index];
  return skin && coins >= skin.coins ? skin : CLASSIC;
}

/** Next unlocked skin after this one, wrapping around. */
export function nextSkin(index: number, coins: number): number {
  const open = SKINS.filter((skin) => coins >= skin.coins).length;
  return (index + 1) % open;
}

export function skinGoal(coins: number): string {
  const next = SKINS.find((skin) => skin.coins > coins);
  return next ? `${next.name} in ${next.coins - coins} coins` : 'all colours unlocked';
}
