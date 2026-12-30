import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoReply, SUPPORTED_LANGUAGES } from './demo.js';
import { readAiConfig, requestCompletion, ProviderError } from './providers.js';
import {
  LIMITS,
  RateLimiter,
  HttpError,
  applySecurityHeaders,
  getClientIp,
  readJsonBody,
} from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST = path.resolve(__dirname, '..', 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  });
  res.end(body);
}

function validateChatBody(body) {
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new HttpError(400, 'messages must be a non-empty array', 'invalid_messages');
  }
  if (messages.length > LIMITS.maxMessages) {
    throw new HttpError(400, `Too many messages (max ${LIMITS.maxMessages})`, 'too_many_messages');
  }

  let total = 0;
  const cleaned = [];
  for (const item of messages) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new HttpError(400, 'Each message must be an object', 'invalid_message');
    }
    const role = item.role;
    const content = item.content;
    if (role !== 'user' && role !== 'assistant') {
      throw new HttpError(400, 'Message role must be "user" or "assistant"', 'invalid_role');
    }
    if (typeof content !== 'string') {
      throw new HttpError(400, 'Message content must be a string', 'invalid_content');
    }
    const trimmed = content.trim();
    if (!trimmed) throw new HttpError(400, 'Message content must not be empty', 'empty_content');
    if (trimmed.length > LIMITS.maxMessageChars) {
      throw new HttpError(400, `Message is too long (max ${LIMITS.maxMessageChars} characters)`, 'content_too_long');
    }
    total += trimmed.length;
    if (total > LIMITS.maxTotalChars) {
      throw new HttpError(400, 'Conversation is too long', 'conversation_too_long');
    }
    cleaned.push({ role, content: trimmed });
  }

  if (cleaned[cleaned.length - 1].role !== 'user') {
    throw new HttpError(400, 'The last message must come from the user', 'last_message_not_user');
  }

  const language = SUPPORTED_LANGUAGES.includes(body.language) ? body.language : 'en';
  return { messages: cleaned, language };
}

export function createApp({ distDir = DEFAULT_DIST, env = process.env, rateLimiter, fetchImpl } = {}) {
  const aiConfig = readAiConfig(env);
  const limiter =
    rateLimiter ||
    new RateLimiter({
      windowMs: LIMITS.rateLimitWindowMs,
      max: LIMITS.rateLimitMax,
    });

  const resolvedDist = path.resolve(distDir);

  async function serveStatic(req, res, pathname) {
    let relative = decodeURIComponent(pathname);
    if (relative === '/' || relative === '') relative = '/index.html';

    // Block path traversal and hidden files.
    if (relative.includes('\0') || relative.split('/').some((seg) => seg === '..' || seg.startsWith('.'))) {
      throw new HttpError(400, 'Invalid path', 'invalid_path');
    }

    const candidate = path.resolve(resolvedDist, `.${relative}`);
    if (candidate !== resolvedDist && !candidate.startsWith(resolvedDist + path.sep)) {
      throw new HttpError(400, 'Invalid path', 'invalid_path');
    }

    let filePath = candidate;
    let stat = await fsp.stat(filePath).catch(() => null);

    if (!stat || stat.isDirectory()) {
      // SPA fallback for extension-less routes (not for missing assets or API paths).
      if (pathname.startsWith('/api/')) throw new HttpError(404, 'Not found', 'not_found');
      if (path.extname(relative) && relative !== '/index.html') {
        throw new HttpError(404, 'Not found', 'not_found');
      }
      filePath = path.join(resolvedDist, 'index.html');
      stat = await fsp.stat(filePath).catch(() => null);
      if (!stat) throw new HttpError(404, 'Not found', 'not_found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const isHashedAsset = /\/assets\//.test(filePath) && /\.[A-Za-z0-9_-]{8,}\./.test(path.basename(filePath));

    let cacheControl = 'no-cache';
    if (isHashedAsset) cacheControl = 'public, max-age=31536000, immutable';
    else if (path.basename(filePath) === 'sw.js' || path.basename(filePath) === 'manifest.webmanifest') {
      cacheControl = 'no-cache';
    }

    const headers = { 'content-type': contentType, 'cache-control': cacheControl };
    if (req.method === 'HEAD') {
      res.writeHead(200, { ...headers, 'content-length': stat.size });
      res.end();
      return;
    }

    res.writeHead(200, { ...headers, 'content-length': stat.size });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  }

  async function handleChat(req, res) {
    const ip = getClientIp(req);
    const verdict = limiter.check(ip);
    if (!verdict.allowed) {
      res.setHeader('retry-after', String(Math.ceil(verdict.retryAfterMs / 1000)));
      throw new HttpError(429, 'Too many messages. Please wait a moment and try again.', 'rate_limited');
    }

    const body = await readJsonBody(req);
    const { messages, language } = validateChatBody(body);
    const lastUser = messages[messages.length - 1].content;

    if (aiConfig.mode === 'demo') {
      const content = demoReply({ message: lastUser, language });
      sendJson(res, 200, {
        reply: { role: 'assistant', content, demo: true },
        mode: 'demo',
        language,
      });
      return;
    }

    try {
      const content = await requestCompletion({
        config: aiConfig,
        messages,
        language,
        fetchImpl,
      });
      sendJson(res, 200, {
        reply: { role: 'assistant', content, demo: false },
        mode: 'live',
        language,
        model: aiConfig.model,
      });
    } catch (err) {
      if (err instanceof ProviderError) {
        throw new HttpError(err.status, err.message, err.code);
      }
      throw new HttpError(502, 'AI provider request failed', 'provider_error');
    }
  }

  const handler = async (req, res) => {
    const started = Date.now();
    applySecurityHeaders(res);
    if (env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('strict-transport-security', 'max-age=31536000; includeSubDomains');
    }

    const method = req.method || 'GET';
    let pathname = '/';
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      pathname = url.pathname;
    } catch {
      sendJson(res, 400, { error: { code: 'bad_request', message: 'Invalid request URL' } });
      return;
    }

    try {
      if (pathname === '/api/health' && method === 'GET') {
        sendJson(res, 200, {
          status: 'ok',
          ai: { mode: aiConfig.mode, model: aiConfig.mode === 'live' ? aiConfig.model : null },
          uptimeSeconds: Math.round(process.uptime()),
        });
        return;
      }

      if (pathname === '/api/config' && method === 'GET') {
        sendJson(res, 200, {
          mode: aiConfig.mode,
          model: aiConfig.mode === 'live' ? aiConfig.model : null,
          languages: SUPPORTED_LANGUAGES,
          limits: {
            maxMessageChars: LIMITS.maxMessageChars,
            maxMessages: LIMITS.maxMessages,
            maxTotalChars: LIMITS.maxTotalChars,
          },
        });
        return;
      }

      if (pathname === '/api/chat') {
        if (method !== 'POST') {
          res.setHeader('allow', 'POST');
          throw new HttpError(405, 'Method not allowed', 'method_not_allowed');
        }
        await handleChat(req, res);
        return;
      }

      if (pathname.startsWith('/api/')) {
        throw new HttpError(404, 'Not found', 'not_found');
      }

      if (method !== 'GET' && method !== 'HEAD') {
        res.setHeader('allow', 'GET, HEAD');
        throw new HttpError(405, 'Method not allowed', 'method_not_allowed');
      }

      await serveStatic(req, res, pathname);
    } catch (err) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (err instanceof HttpError) {
        sendJson(res, err.status, { error: { code: err.code, message: err.message } });
      } else {
        // Never leak stack traces or request contents to the client.
        sendJson(res, 500, { error: { code: 'internal_error', message: 'Something went wrong' } });
      }
    } finally {
      const ms = Date.now() - started;
      if (pathname.startsWith('/api/')) {
        // Log method, path and status only — never message contents or headers.
        const status = res.statusCode;
        console.log(`[api] ${method} ${pathname} ${status} ${ms}ms`);
      }
    }
  };

  handler.rateLimiter = limiter;
  handler.aiConfig = aiConfig;
  return handler;
}

export function createServer(options = {}) {
  const handler = createApp(options);
  const server = http.createServer(handler);
  server.on('close', () => {
    if (typeof handler.rateLimiter?.stop === 'function') handler.rateLimiter.stop();
  });
  return server;
}
