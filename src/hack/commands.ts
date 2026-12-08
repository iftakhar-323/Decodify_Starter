import { HACK_OPS, type HackOp } from '@/hack/types';

const KEYWORDS: Record<HackOp, readonly string[]> = {
  freeze: [
    'freeze',
    'frozen',
    'stun',
    'enemy',
    'enemies',
    'bug',
    'bugs',
    'tracer',
    'leak',
    'leaks',
  ],
  bridge: ['bridge', 'platform', 'platforms', 'floor', 'phantom', 'path', 'build'],
  open: ['open', 'gate', 'door', 'firewall', 'port', 'unlock'],
  float: ['float', 'gravity', 'moon', 'fly', 'light'],
  disarm: ['disarm', 'spike', 'spikes', 'trap', 'traps'],
};

const FUZZY_TARGETS = ['freeze', 'bridge', 'float', 'disarm'] as const;

const NEGATIONS = new Set(['not', 'dont', 'don', 'never']);

export const HACK_INFO: Record<HackOp, { key: string; label: string; help: string }> = {
  freeze: { key: '1', label: 'FREEZE', help: 'Stop enemies and the Tracer for 6s' },
  bridge: { key: '2', label: 'BRIDGE', help: 'Turn phantom outlines into platforms for 8s' },
  open: { key: '3', label: 'OPEN', help: 'Open the nearest closed gate' },
  float: { key: '4', label: 'FLOAT', help: 'Cut gravity for 5s' },
  disarm: { key: '5', label: 'DISARM', help: 'Retract spikes for 6s' },
};

function fuzzyMatch(word: string, target: string): boolean {
  if (word === target) return true;

  for (let i = 0; i < word.length - 1; i++) {
    const swapped = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
    if (swapped === target) return true;
  }

  if (word.length === target.length) {
    let diffs = 0;
    for (let i = 0; i < word.length; i++) {
      if (word[i] !== target[i]) diffs += 1;
    }
    if (diffs === 1) return true;
  }

  if (word.length + 1 === target.length) {
    for (let i = 0; i < target.length; i++) {
      if (target.slice(0, i) + target.slice(i + 1) === word) return true;
    }
  }

  if (word.length === target.length + 1) {
    for (let i = 0; i < word.length; i++) {
      if (word.slice(0, i) + word.slice(i + 1) === target) return true;
    }
  }

  return false;
}

function wordHitsOp(word: string, op: HackOp): boolean {
  if (KEYWORDS[op].includes(word)) return true;
  if ((FUZZY_TARGETS as readonly string[]).includes(op)) {
    return fuzzyMatch(word, op);
  }
  return false;
}

export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

export function hasNegation(words: string[]): boolean {
  return words.some((w) => NEGATIONS.has(w));
}

/** True when a hack is called by name, typos included. */
export function namesHack(words: string[]): boolean {
  return words.some(
    (word) => word === 'open' || FUZZY_TARGETS.some((target) => fuzzyMatch(word, target)),
  );
}

/** Local, instant parser. Returns null when the AI (or help) should take over. */
export function parseCommand(text: string): HackOp | null {
  const words = wordsOf(text);
  if (words.length === 0 || hasNegation(words)) return null;

  const hits = HACK_OPS.filter((op) => words.some((word) => wordHitsOp(word, op)));
  return hits.length === 1 ? hits[0]! : null;
}
