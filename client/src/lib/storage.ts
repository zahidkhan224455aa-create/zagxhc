import type { Lang } from '../i18n';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  demo?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

const KEYS = {
  conversations: 'bakhte.v1.conversations',
  activeId: 'bakhte.v1.activeId',
  lang: 'bakhte.v1.lang',
  theme: 'bakhte.v1.theme',
} as const;

export const MAX_STORED_CONVERSATIONS = 60;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage full or blocked — app still works for the session */
  }
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createConversation(): Conversation {
  const now = Date.now();
  return { id: newId(), title: '', createdAt: now, updatedAt: now, messages: [] };
}

export function deriveTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 42) return clean;
  return `${clean.slice(0, 42).trimEnd()}…`;
}

export function loadConversations(): Conversation[] {
  const raw = safeGet(KEYS.conversations);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: Conversation[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Partial<Conversation>;
      if (typeof c.id !== 'string' || !Array.isArray(c.messages)) continue;
      const messages: ChatMessage[] = [];
      for (const m of c.messages) {
        if (!m || typeof m !== 'object') continue;
        const msg = m as Partial<ChatMessage>;
        if (
          (msg.role === 'user' || msg.role === 'assistant') &&
          typeof msg.content === 'string' &&
          typeof msg.id === 'string'
        ) {
          messages.push({
            id: msg.id,
            role: msg.role,
            content: msg.content,
            createdAt: typeof msg.createdAt === 'number' ? msg.createdAt : Date.now(),
            demo: msg.demo === true ? true : undefined,
          });
        }
      }
      result.push({
        id: c.id,
        title: typeof c.title === 'string' ? c.title : '',
        createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
        updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : Date.now(),
        messages,
      });
    }
    return result.filter((c) => c.messages.length > 0);
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  const trimmed = [...conversations]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_STORED_CONVERSATIONS);
  safeSet(KEYS.conversations, JSON.stringify(trimmed));
}

export function loadActiveId(): string | null {
  return safeGet(KEYS.activeId);
}

export function saveActiveId(id: string | null): void {
  if (id) safeSet(KEYS.activeId, id);
  else {
    try {
      window.localStorage.removeItem(KEYS.activeId);
    } catch {
      /* ignore */
    }
  }
}

export function loadLang(): Lang | null {
  const raw = safeGet(KEYS.lang);
  return raw === 'en' || raw === 'ps' || raw === 'fa' ? raw : null;
}

export function saveLang(lang: Lang): void {
  safeSet(KEYS.lang, lang);
}

export type Theme = 'light' | 'dark';

export function loadTheme(): Theme | null {
  const raw = safeGet(KEYS.theme);
  return raw === 'light' || raw === 'dark' ? raw : null;
}

export function saveTheme(theme: Theme): void {
  safeSet(KEYS.theme, theme);
}
