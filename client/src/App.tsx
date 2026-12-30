import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Composer } from './components/Composer';
import { LogoMark } from './components/Logo';
import { MessageItem, ThinkingBubble } from './components/MessageItem';
import { Sidebar } from './components/Sidebar';
import { LANGUAGES, STRINGS, dirFor, isLang, type Lang } from './i18n';
import { ApiError, DEFAULT_LIMITS, fetchConfig, sendChat, type AiMode, type AppConfig } from './lib/api';
import {
  createConversation,
  deriveTitle,
  loadActiveId,
  loadConversations,
  loadLang,
  loadTheme,
  newId,
  saveActiveId,
  saveConversations,
  saveLang,
  saveTheme,
  type ChatMessage,
  type Conversation,
  type Theme,
} from './lib/storage';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function initialLang(): Lang {
  const saved = loadLang();
  if (saved) return saved;
  const docLang = document.documentElement.lang;
  return isLang(docLang) ? docLang : 'en';
}

function initialTheme(): Theme {
  const saved = loadTheme();
  if (saved) return saved;
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = loadActiveId();
    if (!saved) return null;
    return loadConversations().some((c) => c.id === saved) ? saved : null;
  });
  const [lang, setLang] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<AppConfig>({
    mode: 'demo',
    model: null,
    languages: ['en', 'ps', 'fa'],
    limits: DEFAULT_LIMITS,
  });
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offline, setOffline] = useState<boolean>(() => typeof navigator !== 'undefined' && navigator.onLine === false);

  const strings = STRINGS[lang];
  const stringsRef = useRef(strings);
  stringsRef.current = strings;
  const configRef = useRef(config);
  configRef.current = config;
  const sendingRef = useRef(sending);
  sendingRef.current = sending;

  const scrollRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);

  const activeConv = useMemo(() => conversations.find((c) => c.id === activeId) ?? null, [conversations, activeId]);
  const messages = activeConv?.messages ?? [];
  const lastMessage = messages[messages.length - 1];
  const canRetry = !sending && lastMessage?.role === 'user';

  // --- Persistence ---------------------------------------------------------
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveId(activeId);
  }, [activeId]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirFor(lang);
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  // --- Backend config ------------------------------------------------------
  useEffect(() => {
    const controller = new AbortController();
    fetchConfig(controller.signal)
      .then(setConfig)
      .catch(() => {
        /* keep defaults (demo mode) when the config endpoint is unreachable */
      });
    return () => controller.abort();
  }, []);

  // --- PWA install prompt --------------------------------------------------
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setToast(stringsRef.current.installed);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [toast]);

  // --- Language dropdown outside click / Escape ----------------------------
  useEffect(() => {
    if (!langMenuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) setLangMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [langMenuOpen]);

  // --- PWA shortcut (?action=new) ------------------------------------------
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'new') {
      setActiveId(null);
      params.delete('action');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
  }, []);

  // --- Scrolling -----------------------------------------------------------
  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    if (smooth && typeof el.scrollTo === 'function') {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [activeId, messages.length, sending, scrollToBottom]);

  const handleAnimationDone = useCallback(() => setAnimatingId(null), []);

  // --- Chat ----------------------------------------------------------------
  async function requestReply(convId: string, history: ChatMessage[], language: Lang) {
    if (sendingRef.current) return;
    setSending(true);
    setError(null);
    setAnimatingId(null);
    try {
      const result = await sendChat(
        history.map(({ role, content }) => ({ role, content })),
        language,
        { maxMessages: configRef.current.limits.maxMessages }
      );
      const reply: ChatMessage = {
        id: newId(),
        role: 'assistant',
        content: result.content,
        createdAt: Date.now(),
        demo: result.demo,
      };
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, reply], updatedAt: Date.now() } : c))
      );
      setAnimatingId(reply.id);
      if (result.mode !== configRef.current.mode) {
        setConfig((prev) => ({ ...prev, mode: result.mode }));
      }
    } catch (err) {
      const t = stringsRef.current;
      if (err instanceof ApiError) {
        if (err.code === 'rate_limited' || err.status === 429) setError(t.errorRateLimited);
        else if (err.code === 'network' || err.status === 0) setError(t.errorOffline);
        else if (err.status === 400 || err.status === 413) setError(err.message || t.errorGeneric);
        else setError(t.errorGeneric);
      } else {
        setError(t.errorGeneric);
      }
    } finally {
      setSending(false);
    }
  }

  function handleSend(raw: string) {
    const text = raw.trim();
    if (!text || sendingRef.current) return;
    if (text.length > configRef.current.limits.maxMessageChars) {
      setError(stringsRef.current.tooLong);
      return;
    }
    const userMsg: ChatMessage = { id: newId(), role: 'user', content: text, createdAt: Date.now() };
    const now = Date.now();
    let conv: Conversation;
    if (activeConv) {
      conv = {
        ...activeConv,
        title: activeConv.title || deriveTitle(text),
        updatedAt: now,
        messages: [...activeConv.messages, userMsg],
      };
      setConversations((prev) => prev.map((c) => (c.id === conv.id ? conv : c)));
    } else {
      conv = { ...createConversation(), title: deriveTitle(text), updatedAt: now, messages: [userMsg] };
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv.id);
    }
    setError(null);
    void requestReply(conv.id, conv.messages, lang);
  }

  function handleRetry() {
    if (!activeConv || sendingRef.current || lastMessage?.role !== 'user') return;
    void requestReply(activeConv.id, activeConv.messages, lang);
  }

  function handleNewChat() {
    setActiveId(null);
    setError(null);
    setAnimatingId(null);
    setSidebarOpen(false);
    window.setTimeout(() => scrollToBottom(), 0);
  }

  function handleSelect(id: string) {
    setActiveId(id);
    setError(null);
    setAnimatingId(null);
    setSidebarOpen(false);
  }

  function handleDelete(id: string) {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setAnimatingId(null);
    }
  }

  function handleClearAll() {
    if (!window.confirm(strings.clearConfirm)) return;
    setConversations([]);
    setActiveId(null);
    setError(null);
    setAnimatingId(null);
  }

  async function handleInstall() {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  }

  const mode: AiMode = config.mode;
  const otherSuggestions = strings.suggestions;

  return (
    <div className={`app ${sidebarOpen ? 'app-sidebar-open' : ''}`}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        strings={strings}
        mode={mode}
        canInstall={Boolean(installPrompt)}
        open={sidebarOpen}
        onSelect={handleSelect}
        onNew={handleNewChat}
        onDelete={handleDelete}
        onClearAll={handleClearAll}
        onInstall={handleInstall}
        onClose={() => setSidebarOpen(false)}
      />

      <button
        type="button"
        className={`overlay ${sidebarOpen ? 'overlay-visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-label={strings.close}
        tabIndex={sidebarOpen ? 0 : -1}
      />

      <main className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label={strings.menu}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          <div className="topbar-title">
            <span className="topbar-name">{activeConv?.title || strings.appName}</span>
            {!activeConv && <span className="topbar-sub">{strings.tagline}</span>}
          </div>

          <div className="topbar-actions">
            {offline && <span className="pill pill-warn">{strings.errorOffline.split('.')[0]}</span>}
            <span className={`pill ${mode === 'live' ? 'pill-live' : 'pill-demo'}`}>
              <span className={`mode-dot ${mode === 'live' ? 'mode-dot-live' : 'mode-dot-demo'}`} aria-hidden="true" />
              {mode === 'live' ? strings.liveMode : strings.demoMode}
            </span>

            <div className="lang-menu" ref={langMenuRef}>
              <button
                type="button"
                className="icon-btn lang-btn"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={langMenuOpen}
                aria-label={strings.language}
                title={strings.language}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M3.5 12h17M12 3c2.6 2.3 4 5.6 4 9s-1.4 6.7-4 9c-2.6-2.3-4-5.6-4-9s1.4-6.7 4-9Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="lang-current">{LANGUAGES.find((l) => l.code === lang)?.native}</span>
              </button>
              {langMenuOpen && (
                <div className="lang-dropdown" role="menu">
                  <div className="lang-dropdown-title">{strings.language}</div>
                  {LANGUAGES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={item.code === lang}
                      className={`lang-option ${item.code === lang ? 'lang-option-active' : ''}`}
                      onClick={() => {
                        setLang(item.code);
                        setLangMenuOpen(false);
                      }}
                    >
                      <span className="lang-native" lang={item.code}>
                        {item.native}
                      </span>
                      <span className="lang-english">{item.english}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? strings.toLight : strings.toDark}
              title={theme === 'dark' ? strings.toLight : strings.toDark}
            >
              {theme === 'dark' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.2" fill="currentColor" />
                  <path
                    d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"
                    fill="currentColor"
                  />
                </svg>
              )}
            </button>
          </div>
        </header>

        <div className="chat-scroll" ref={scrollRef}>
          {!activeConv ? (
            <section className="empty">
              <div className="empty-orb empty-orb-1" aria-hidden="true" />
              <div className="empty-orb empty-orb-2" aria-hidden="true" />
              <div className="empty-mark">
                <LogoMark size={84} glow />
              </div>
              <h1 className="empty-title">{strings.emptyTitle}</h1>
              <p className="empty-sub">{strings.emptySub}</p>

              <div className="suggestions-wrap">
                <span className="suggestions-label">{strings.tryAsking}</span>
                <div className="suggestions">
                  {otherSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="chip"
                      onClick={() => handleSend(suggestion)}
                      disabled={sending}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'demo' && <p className="empty-demo-note">{strings.demoNotice}</p>}
            </section>
          ) : (
            <div className="chat-inner">
              {messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  strings={strings}
                  animate={message.id === animatingId}
                  onAnimationDone={handleAnimationDone}
                  onReveal={scrollToBottom}
                />
              ))}
              {sending && <ThinkingBubble strings={strings} />}
            </div>
          )}
        </div>

        <Composer
          strings={strings}
          sending={sending}
          maxChars={config.limits.maxMessageChars}
          onSend={handleSend}
          onTooLong={() => setError(strings.tooLong)}
        />

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            {canRetry && (
              <button type="button" className="error-retry" onClick={handleRetry}>
                {strings.send}
              </button>
            )}
            <button
              type="button"
              className="error-close"
              onClick={() => setError(null)}
              aria-label={strings.close}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
