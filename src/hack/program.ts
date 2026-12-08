import { HACK_INFO, hasNegation, namesHack, parseCommand, wordsOf } from '@/hack/commands';
import { MAX_STEPS, isPatch, type HackStep, type PatchId } from '@/hack/types';

type Target = 'hero' | 'enemies';
type Property = 'big' | 'fast' | 'slow';

const TARGETS: Record<Target, readonly string[]> = {
  hero: ['me', 'my', 'i', 'hero', 'bit'],
  enemies: ['enemy', 'enemies', 'bug', 'bugs', 'them', 'leak', 'leaks'],
};

const PROPERTIES: Record<Property, readonly string[]> = {
  big: ['big', 'bigger', 'giant', 'huge', 'grow'],
  fast: ['fast', 'faster', 'speed', 'quick', 'quicker'],
  slow: ['slow', 'slower'],
};

const LOOKUP: Partial<Record<`${Target}.${Property}`, PatchId>> = {
  'hero.big': 'hero.big',
  'hero.fast': 'hero.fast',
  'enemies.slow': 'enemies.slow',
  'enemies.big': 'enemies.big',
  'enemies.fast': 'enemies.fast',
};

export const PATCH_INFO: Record<PatchId, { label: string; help: string; example: string }> = {
  'hero.big': {
    label: 'GIANT BIT',
    help: 'Giant BIT: defeat enemies by touch',
    example: 'make me giant',
  },
  'hero.fast': { label: 'FAST BIT', help: 'BIT runs faster', example: 'make me fast' },
  'enemies.slow': { label: 'SLOW BUGS', help: 'Enemies crawl', example: 'slow the enemies' },
  'enemies.big': {
    label: 'GIANT BUGS x3',
    help: 'Giant enemies, worth 3x points',
    example: 'make enemies giant',
  },
  'enemies.fast': {
    label: 'FAST BUGS x2',
    help: 'Fast enemies, worth 2x points',
    example: 'make enemies fast',
  },
};

function only<K extends string>(words: string[], table: Record<K, readonly string[]>): K | null {
  const hits = (Object.keys(table) as K[]).filter((key) =>
    words.some((w) => table[key].includes(w)),
  );
  return hits.length === 1 ? hits[0]! : null;
}

function parsePatch(part: string): PatchId | null {
  const words = wordsOf(part);
  // "freeze the big bugs" asks for FREEZE, not for bigger bugs.
  if (namesHack(words)) return null;
  const target = only(words, TARGETS);
  const property = only(words, PROPERTIES);
  if (!target || !property) return null;
  return LOOKUP[`${target}.${property}`] ?? null;
}

/** True when the words ask for a property change, even an unsupported one. */
function mentionsProperty(part: string): boolean {
  const words = wordsOf(part);
  return (
    !namesHack(words) &&
    Object.values(PROPERTIES)
      .flat()
      .some((p) => words.includes(p))
  );
}

/**
 * Compile player text into one or two steps, offline and instantly.
 * Returns null when any part is unclear, so the AI (or help) can take over.
 */
export function parseProgram(text: string): HackStep[] | null {
  if (hasNegation(wordsOf(text))) return null;
  const parts = text
    .toLowerCase()
    .split(/\b(?:and|then)\b|[,;&]+/)
    .filter((p) => p.trim() !== '');
  if (parts.length === 0 || parts.length > MAX_STEPS) return null;

  const steps: HackStep[] = [];
  for (const part of parts) {
    const step = parsePatch(part) ?? (mentionsProperty(part) ? null : parseCommand(part));
    if (!step) return null;
    if (!steps.includes(step)) steps.push(step);
  }
  // Only one patch can be active, so two in one program contradict each other.
  return steps.filter(isPatch).length > 1 ? null : steps;
}

export function stepHelp(step: HackStep): string {
  return isPatch(step) ? PATCH_INFO[step].help : HACK_INFO[step].help;
}
