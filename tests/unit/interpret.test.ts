import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isHackReply, interpretWithAi, resetInterpretState } from '@/ai/interpret';
import type { HackContext } from '@/ai/interpret';

const ctx: HackContext = {
  levelName: 'First Steps',
  nearby: ['gate'],
  active: [],
  ram: 2,
};

describe('isHackReply', () => {
  it('accepts a valid reply', () => {
    expect(isHackReply({ op: 'freeze', line: 'Done.' })).toBe(true);
  });

  it('rejects invalid ops, lines, and shapes', () => {
    expect(isHackReply({ op: 'delete', line: '' })).toBe(false);
    expect(isHackReply({ op: 'freeze' })).toBe(false);
    expect(isHackReply({ op: 'freeze', line: 'x'.repeat(81) })).toBe(false);
    expect(isHackReply(null)).toBe(false);
    expect(isHackReply([])).toBe(false);
  });
});

describe('interpretWithAi', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    resetInterpretState();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetInterpretState();
  });

  it('returns null without calling fetch when AI is not configured', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(interpretWithAi('hello world', ctx)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('caches replies so identical text only fetches once', async () => {
    vi.stubEnv('VITE_AI_BASE_URL', '/llm/v1');
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"op":"freeze","line":"Holding."}' } }],
      }),
    } as Response);

    const first = await interpretWithAi('purple things scare me', ctx);
    const second = await interpretWithAi('purple things scare me', ctx);

    expect(first).toEqual({ op: 'freeze', line: 'Holding.' });
    expect(second).toEqual({ op: 'freeze', line: 'Holding.' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('enters a cooldown after three consecutive failures', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    vi.stubEnv('VITE_AI_BASE_URL', '/llm/v1');
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({ ok: false } as Response);

    await expect(interpretWithAi('a', ctx)).resolves.toBeNull();
    await expect(interpretWithAi('b', ctx)).resolves.toBeNull();
    await expect(interpretWithAi('c', ctx)).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await expect(interpretWithAi('d', ctx)).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    vi.advanceTimersByTime(60_001);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"op":"open","line":"Clear."}' } }],
      }),
    } as Response);

    await expect(interpretWithAi('open path', ctx)).resolves.toEqual({ op: 'open', line: 'Clear.' });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});