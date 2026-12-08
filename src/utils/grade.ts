export type Grade = 'S' | 'A' | 'B' | 'C';

export function gradeRun(r: { deaths: number; coins: number; totalCoins: number }): Grade {
  const ratio = r.totalCoins <= 0 ? 1 : Math.min(1, Math.max(0, r.coins / r.totalCoins));

  if (r.deaths === 0 && ratio >= 0.9) return 'S';
  if (r.deaths <= 1 && ratio >= 0.6) return 'A';
  if (r.deaths <= 3) return 'B';
  return 'C';
}

export function betterGrade(a?: Grade, b?: Grade): Grade | undefined {
  return (['S', 'A', 'B', 'C'] as const).find((grade) => grade === a || grade === b);
}

/** Tell the player exactly what the next grade needs. */
export function nextGradeTip(r: { deaths: number; coins: number; totalCoins: number }): string {
  const grade = gradeRun(r);
  if (grade === 'S') return 'Flawless. Nothing left to prove.';
  const next = grade === 'C' ? 'B' : grade === 'B' ? 'A' : 'S';
  const limit = next === 'B' ? 3 : next === 'A' ? 1 : 0;
  const coins = Math.ceil(r.totalCoins * (next === 'S' ? 0.9 : next === 'A' ? 0.6 : 0));
  const needs: string[] = [];
  if (r.deaths > limit) needs.push(limit === 0 ? 'no deaths' : `${limit} or fewer deaths`);
  if (r.coins < coins) needs.push(`${coins - r.coins} more coins`);
  return `For ${next}: ${needs.join(' and ')}`;
}
