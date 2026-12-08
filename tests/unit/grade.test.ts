import { describe, expect, it } from 'vitest';
import { gradeRun, nextGradeTip } from '@/utils/grade';

describe('gradeRun', () => {
  it('awards S for zero deaths and 90% coins', () => {
    expect(gradeRun({ deaths: 0, coins: 9, totalCoins: 10 })).toBe('S');
    expect(gradeRun({ deaths: 0, coins: 5, totalCoins: 5 })).toBe('S');
  });

  it('awards A for one death and 60% coins', () => {
    expect(gradeRun({ deaths: 1, coins: 6, totalCoins: 10 })).toBe('A');
    expect(gradeRun({ deaths: 0, coins: 5, totalCoins: 10 })).toBe('B');
  });

  it('awards B for up to three deaths', () => {
    expect(gradeRun({ deaths: 2, coins: 0, totalCoins: 10 })).toBe('B');
    expect(gradeRun({ deaths: 3, coins: 1, totalCoins: 10 })).toBe('B');
  });

  it('awards C otherwise', () => {
    expect(gradeRun({ deaths: 4, coins: 10, totalCoins: 10 })).toBe('C');
    expect(gradeRun({ deaths: 4, coins: 2, totalCoins: 10 })).toBe('C');
  });

  it('treats zero total coins as 100% for grading', () => {
    expect(gradeRun({ deaths: 0, coins: 0, totalCoins: 0 })).toBe('S');
  });

  it('checks boundaries', () => {
    expect(gradeRun({ deaths: 0, coins: 8, totalCoins: 10 })).toBe('A');
    expect(gradeRun({ deaths: 1, coins: 5, totalCoins: 10 })).toBe('B');
    expect(gradeRun({ deaths: 3, coins: 10, totalCoins: 10 })).toBe('B');
    expect(gradeRun({ deaths: 4, coins: 0, totalCoins: 0 })).toBe('C');
  });
});

describe('nextGradeTip', () => {
  it('names exactly what is missing', () => {
    expect(nextGradeTip({ deaths: 0, coins: 20, totalCoins: 20 })).toContain('Flawless');
    expect(nextGradeTip({ deaths: 1, coins: 12, totalCoins: 20 })).toBe(
      'For S: no deaths and 6 more coins',
    );
    expect(nextGradeTip({ deaths: 0, coins: 4, totalCoins: 20 })).toBe('For A: 8 more coins');
    expect(nextGradeTip({ deaths: 9, coins: 0, totalCoins: 20 })).toBe('For B: 3 or fewer deaths');
  });
});
