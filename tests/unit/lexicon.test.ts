import { describe, expect, it } from 'vitest';
import { commandsFor, completions, phraseFor } from '@/hack/lexicon';
import { parseProgram } from '@/hack/program';

describe('commandsFor', () => {
  it('starts small and ends with everything', () => {
    expect(commandsFor('1-1').map((c) => c.step)).toEqual(['freeze', 'open', 'hero.big']);
    expect(commandsFor('2-3')).toHaveLength(10);
  });

  it('marks commands introduced on this level', () => {
    const fresh = commandsFor('2-2').filter((c) => c.isNew);
    expect(fresh.map((c) => c.step)).toEqual(['disarm', 'enemies.big']);
  });

  it('only offers phrases the parser accepts', () => {
    for (const { step } of commandsFor('2-3')) {
      expect(parseProgram(phraseFor(step))).toEqual([step]);
    }
  });
});

describe('completions', () => {
  const phrases = ['freeze', 'float', 'open', 'make me giant'];

  it('lists everything for an empty line', () => {
    expect(completions('', phrases)).toEqual(phrases);
  });

  it('completes the current word', () => {
    expect(completions('f', phrases)).toEqual(['freeze', 'float']);
    expect(completions('Make', phrases)).toEqual(['make me giant']);
    expect(completions('open', phrases)).toEqual([]);
  });

  it('completes only the second step and never repeats the first', () => {
    expect(completions('open and f', phrases)).toEqual(['open and freeze', 'open and float']);
    expect(completions('open and ', phrases)).not.toContain('open and open');
  });
});
