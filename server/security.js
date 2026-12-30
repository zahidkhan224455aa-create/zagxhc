// Small, dependency-free security helpers for the Bakhte AI backend.

export const LIMITS = {
  maxBodyBytes: 32 * 1024,
  maxMessages: 24,
  maxMessageChars: 4000,
  maxTotalChars: 20000,
  rateLimitWindowMs: 60_000,
  rateLimitMax: 30,
};

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};

export function applySecurityHeaders(headers) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.setHeader(key, value);
  }
}

export class RateLimiter {
  constructor({ windowMs = LIMITS.rateLimitWindowMs, max = LIMITS.rateLimitMax, now = Date.now } = {}) {
    this.windowMs = windowMs;
    this.max = max;
    this.now = now;
    this.hits = new Map();
    this.timer = setInterval(() => this.prune(), Math.min(windowMs, 60_000));
    if (typeof this.timer.unref === 'function') this.timer.unref();
  }

  prune() {
    const cutoff = this.now() - this.windowMs;
    for (const [key, entries] of this.hits) {
      const fresh = entries.filter((t) => t > cutoff);
      if (fresh.length) this.hits.set(key, fresh);
      else this.hits.delete(key);
    }
  }

  check(key) {
    const now = this.now();
    const cutoff = now - this.windowMs;
    const entries = (this.hits.get(key) || []).filter((t) => t > cutoff);
    if (entries.length >= this.max) {
      this.hits.set(key, entries);
      return { allowed: false, retryAfterMs: Math.max(0, entries[0] + this.windowMs - now) };
    }
    entries.push(now);
    this.hits.set(key, entries);
    return { allowed: true, remaining: this.max - entries.length };
  }

  stop() {
    clearInterval(this.timer);
  }
}

export function getClientIp(req) {
  // Trust the first hop from the hosting proxy; never trust arbitrary headers for auth decisions.
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export class HttpError extends Error {
  constructor(status, message, code = 'error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function readJsonBody(req, maxBytes = LIMITS.maxBodyBytes) {
  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'Content-Type must be application/json', 'unsupported_media_type');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw new HttpError(413, 'Request body too large', 'payload_too_large');
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) throw new HttpError(400, 'Request body is required', 'empty_body');

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON', 'invalid_json');
  }
}
