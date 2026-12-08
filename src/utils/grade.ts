export type Grade = 'S' | 'A' | 'B' | 'C';

export function gradeRun(r: { deaths: number; coins: number; totalCoins: number }): Grade {
  const ratio =
    r.totalCoins <= 0 ? 1 : Math.min(1, Math.max(0, r.coins / r.totalCoins));

  if (r.deaths === 0 && ratio >= 0.9) return 'S';
  if (r.deaths <= 1 && ratio >= 0.6) return 'A';
  if (r.deaths <= 3) return 'B';
  return 'C';
}