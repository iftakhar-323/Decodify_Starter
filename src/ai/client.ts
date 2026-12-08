/**
 * Optional reference client for FreeLLMAPI or any OpenAI-compatible `/v1` gateway.
 *
 * The default target is FreeLLMAPI (https://freellmapi.co) at
 * `http://localhost:3001/v1`, or any OpenAI-compatible endpoint set via
 * `.env.local`. Nothing imports this module by default, so the starter stays
 * fully offline unless you wire it in.
 *
 * Rules for the optional AI track (see docs/AI.md):
 *   1. read the endpoint and key from env, never hardcode them;
 *   2. always keep a non-AI fallback;
 *   3. never await a model call inside the game loop.
 */

const DEFAULT_BASE_URL = '/llm/v1';
const DEFAULT_MODEL = 'auto';
const REQUEST_TIMEOUT_MS = 25_000;

/** Wire format of the gateway. OpenAI-compatible unless set otherwise. */
export type AiFormat = 'openai' | 'anthropic';

export interface AiConfig {
  format: AiFormat;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AskOptions {
  /** Extra system instructions prepended to the prompt. */
  system?: string;
  temperature?: number;
  timeoutMs?: number;
}

export function isAiConfigured(): boolean {
  return typeof env('VITE_AI_BASE_URL') === 'string';
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletion {
  choices?: Array<{ message?: { content?: string } }>;
}

function env(key: string): string | undefined {
  const value: unknown = import.meta.env?.[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function aiConfig(): AiConfig {
  return {
    format: env('VITE_AI_FORMAT') === 'anthropic' ? 'anthropic' : 'openai',
    baseUrl: env('VITE_AI_BASE_URL') ?? DEFAULT_BASE_URL,
    apiKey: env('VITE_AI_API_KEY') ?? '',
    model: env('VITE_AI_MODEL') ?? DEFAULT_MODEL,
  };
}

interface MessagesReply {
  content?: Array<{ type?: string; text?: string }>;
}

const MAX_REPLY_TOKENS = 300;

/** Build the request for the configured wire format. */
function buildRequest(
  config: AiConfig,
  prompt: string,
  options: AskOptions,
): { path: string; headers: Record<string, string>; body: unknown } {
  const { apiKey, model } = config;
  const temperature = options.temperature ?? 0.7;
  const user: ChatMessage = { role: 'user', content: prompt };

  if (config.format === 'anthropic') {
    return {
      path: '/messages',
      headers: { 'anthropic-version': '2023-06-01', ...(apiKey ? { 'x-api-key': apiKey } : {}) },
      body: {
        model,
        max_tokens: MAX_REPLY_TOKENS,
        temperature,
        ...(options.system ? { system: options.system } : {}),
        messages: [user],
      },
    };
  }

  const messages: ChatMessage[] = options.system
    ? [{ role: 'system', content: options.system }, user]
    : [user];
  return {
    path: '/chat/completions',
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    body: { model, messages, temperature },
  };
}

function replyText(format: AiFormat, data: unknown): string | undefined {
  if (format === 'anthropic') {
    return (data as MessagesReply).content?.find((block) => block.type === 'text')?.text;
  }
  return (data as ChatCompletion).choices?.[0]?.message?.content;
}

/**
 * Ask the gateway for plain text. Returns `null` for every failure (offline,
 * CORS, timeout, bad status, empty reply) so callers can fall back silently.
 */
export async function ask(prompt: string, options: AskOptions = {}): Promise<string | null> {
  if (!isAiConfigured()) return null;
  const config = aiConfig();
  const request = buildRequest(config, prompt, options);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}${request.path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...request.headers },
      body: JSON.stringify(request.body),
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const data: unknown = await response.json();
    const text = replyText(config.format, data);
    return typeof text === 'string' && text.trim() !== '' ? text.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Ask for JSON and validate it before returning. A bad or unexpected shape
 * yields `null`, never a crash and never an unvalidated object.
 */
export async function askJson<T>(
  prompt: string,
  guard: (value: unknown) => value is T,
  options: AskOptions = {},
): Promise<T | null> {
  const system = [options.system, 'Reply with valid JSON only. No markdown fences, no commentary.']
    .filter(Boolean)
    .join('\n');

  const text = await ask(prompt, { ...options, system });
  if (!text) return null;

  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const value: unknown = JSON.parse(cleaned);
    return guard(value) ? value : null;
  } catch {
    return null;
  }
}

/** Dialogue helper: turn a plain-text reply into short, non-empty lines. */
export async function askLines(prompt: string, options: AskOptions = {}): Promise<string[] | null> {
  const text = await ask(prompt, options);
  if (!text) return null;

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*\d.\s]+/, '').trim())
    .filter(Boolean);

  return lines.length > 0 ? lines : null;
}
