// AI providers for Bakhte AI.
// Mode is "demo" until AI_API_KEY is configured in the environment.
// When configured, the backend talks to any OpenAI-compatible
// /chat/completions endpoint on the server side, so the key is never
// exposed to the browser.

export class ProviderError extends Error {
  constructor(message, status = 502, code = 'provider_error') {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.code = code;
  }
}

export const SYSTEM_PROMPT = [
  'You are Bakhte AI, a friendly, helpful assistant for speakers of Pashto, Dari and English.',
  'Always reply in the same language as the user message (Pashto, Dari or English).',
  'Be concise, warm and practical. Use plain text with short paragraphs.',
].join(' ');

export function readAiConfig(env = process.env) {
  const apiKey = (env.AI_API_KEY || '').trim();
  const apiUrl = (env.AI_API_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
  const model = (env.AI_MODEL || 'gpt-4o-mini').trim();
  return {
    apiKey,
    apiUrl,
    model,
    mode: apiKey ? 'live' : 'demo',
  };
}

export async function requestCompletion({ config, messages, language, timeoutMs = 25000, fetchImpl = fetch }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const system = `${SYSTEM_PROMPT} User language code: ${language}.`;
    const res = await fetchImpl(`${config.apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.7,
        max_tokens: 800,
        messages: [
          { role: 'system', content: system },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      // Do not surface upstream response bodies to the client.
      throw new ProviderError(`AI provider responded with status ${res.status}`, 502, 'provider_status');
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new ProviderError('AI provider returned an empty response', 502, 'provider_empty');
    }
    return content.trim();
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      throw new ProviderError('AI provider request timed out', 504, 'provider_timeout');
    }
    throw new ProviderError('AI provider request failed', 502, 'provider_unreachable');
  } finally {
    clearTimeout(timer);
  }
}
