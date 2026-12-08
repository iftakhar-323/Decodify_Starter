import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isHackReply, interpretWithAi, resetInterpretState } from '@/ai/interpret';
import type { HackContext } from '@/ai/interpret';

const ctx: HackContext = {
  levelName: 'First Steps',
  nearby: ['gate'],
  active: [],
  patch: null,
  ram: 2,
};

describe('isHackReply', () => {
  it('accepts a valid reply', () => {
    expect(isHackReply({ steps: ['freeze'], line: 'Done.' })).toBe(true);
  });

  it('accepts a hack combined with a patch', () => {
    expect(isHackReply({ steps: ['float', 'hero.big'], line: 'Fine.' })).toBe(true);
  });

  it('rejects invalid ops, lines, and shapes', () => {
    expect(isHackReply({ steps: ['delete'], line: '' })).toBe(false);
    expect(isHackReply({ steps: ['freeze'] })).toBe(false);
    expect(isHackReply({ steps: ['freeze'], line: 'x'.repeat(81) })).toBe(false);
    expect(isHackReply({ steps: [], line: 'x' })).toBe(false);
    expect(isHackReply({ steps: ['freeze', 'float', 'open'], line: 'x' })).toBe(false);
    expect(isHackReply({ steps: ['hero.tiny'], line: 'x' })).toBe(false);
    expect(isHackReply({ steps: ['hero.big', 'hero.fast'], line: 'x' })).toBe(false);
    expect(isHackReply({ steps: ['freeze', 'freeze'], line: 'x' })).toBe(false);
    expect(isHackReply(null)).toBe(false);
    expect(isHackReply([])).toBe(false);
  });
});

describe('interpretWithAi', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    resetInterpretState();
    // Ignore any real .env.local on this machine.
    vi.stubEnv('VITE_AI_BASE_URL', '');
    vi.stubEnv('VITE_AI_FORMAT', '');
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
        choices: [{ message: { content: '{"steps":["freeze"],"line":"Holding."}' } }],
      }),
    } as Response);

    const first = await interpretWithAi('purple things scare me', ctx);
    const second = await interpretWithAi('purple things scare me', ctx);

    expect(first).toEqual({ steps: ['freeze'], line: 'Holding.' });
    expect(second).toEqual({ steps: ['freeze'], line: 'Holding.' });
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
        choices: [{ message: { content: '{"steps":["open"],"line":"Clear."}' } }],
      }),
    } as Response);

    await expect(interpretWithAi('open path', ctx)).resolves.toEqual({
      steps: ['open'],
      line: 'Clear.',
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('speaks the Anthropic messages format when configured', async () => {
    vi.stubEnv('VITE_AI_BASE_URL', '/llm/v1');
    vi.stubEnv('VITE_AI_FORMAT', 'anthropic');
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: 'text', text: '{"steps":["float"],"line":"Up."}' }] }),
    } as Response);

    await expect(interpretWithAi('get me up there', ctx)).resolves.toEqual({
      steps: ['float'],
      line: 'Up.',
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/llm/v1/messages');
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.system).toContain('ROOT');
    expect(body.messages).toHaveLength(1);
  });
});
