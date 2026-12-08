import { describe, expect, it } from 'vitest';
import { secretReply } from '@/hack/secrets';

describe('secretReply', () => {
  it('answers known secrets and ignores hacks', () => {
    expect(secretReply('help')).toContain('FREEZE');
    expect(secretReply('whoami')).toContain('BIT');
    expect(secretReply('sudo')).toContain('sudoers');
    expect(secretReply('sudo make me a sandwich')).toContain('sudoers');
    expect(secretReply('rm -rf /')).toContain('live here');
    expect(secretReply('hello')).toContain('Hello');
    expect(secretReply('hi')).toContain('Hello');
    expect(secretReply('exit')).toContain('right');
    expect(secretReply('42')).toContain('Correct');
    expect(secretReply('freeze')).toBeNull();
    expect(secretReply('sudoku')).toBeNull();
  });
});
