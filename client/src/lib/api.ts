import type { Lang } from '../i18n';

export type AiMode = 'demo' | 'live';

export interface AppConfig {
  mode: AiMode;
  model: string | null;
  languages: Lang[];
  limits: {
    maxMessageChars: number;
    maxMessages: number;
    maxTotalChars: number;
  };
}

export interface OutgoingMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const DEFAULT_LIMITS = {
  maxMessageChars: 4000,
  maxMessages: 24,
  maxTotalChars: 20000,
};

export async function fetchConfig(signal?: AbortSignal): Promise<AppConfig> {
  const res = await fetch('/api/config', { signal, headers: { accept: 'application/json' } });
  if (!res.ok) throw new ApiError('Could not load app config', res.status, 'config_failed');
  const data = (await res.json()) as Partial<AppConfig>;
  return {
    mode: data.mode === 'live' ? 'live' : 'demo',
    model: typeof data.model === 'string' ? data.model : null,
    languages: Array.isArray(data.languages) && data.languages.length ? data.languages : ['en', 'ps', 'fa'],
    limits: {
      maxMessageChars: data.limits?.maxMessageChars ?? DEFAULT_LIMITS.maxMessageChars,
      maxMessages: data.limits?.maxMessages ?? DEFAULT_LIMITS.maxMessages,
      maxTotalChars: data.limits?.maxTotalChars ?? DEFAULT_LIMITS.maxTotalChars,
    },
  };
}

export interface ChatResult {
  content: string;
  demo: boolean;
  mode: AiMode;
}

export async function sendChat(
  messages: OutgoingMessage[],
  language: Lang,
  opts: { signal?: AbortSignal; maxMessages?: number } = {}
): Promise<ChatResult> {
  const limit = opts.maxMessages ?? DEFAULT_LIMITS.maxMessages;
  // Keep the payload bounded; the server validates again.
  const trimmed = messages.slice(-Math.max(1, limit - 1)).map((m) => ({
    role: m.role,
    content: m.content.slice(0, DEFAULT_LIMITS.maxMessageChars),
  }));

  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ messages: trimmed, language }),
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('Network error', 0, 'network');
  }

  let payload: { reply?: { content?: string; demo?: boolean }; mode?: string; error?: { code?: string; message?: string } } | null =
    null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const code = payload?.error?.code || 'request_failed';
    const message = payload?.error?.message || 'Request failed';
    throw new ApiError(message, res.status, code);
  }

  const content = payload?.reply?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new ApiError('Empty reply from server', 502, 'empty_reply');
  }

  return {
    content: content.trim(),
    demo: payload?.reply?.demo === true,
    mode: payload?.mode === 'live' ? 'live' : 'demo',
  };
}
