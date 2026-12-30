import type { AiMode } from '../lib/api';
import type { Conversation } from '../lib/storage';
import type { Strings } from '../i18n';
import { Brand } from './Logo';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  strings: Strings;
  mode: AiMode;
  canInstall: boolean;
  open: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onInstall: () => void;
  onClose: () => void;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function groupConversations(conversations: Conversation[], strings: Strings) {
  const today = startOfDay(new Date());
  const dayMs = 86_400_000;
  const buckets: Record<'today' | 'yesterday' | 'earlier', Conversation[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };
  for (const conv of conversations) {
    const d = startOfDay(new Date(conv.updatedAt));
    if (d >= today) buckets.today.push(conv);
    else if (d === today - dayMs) buckets.yesterday.push(conv);
    else buckets.earlier.push(conv);
  }
  const groups: { key: string; label: string; items: Conversation[] }[] = [];
  if (buckets.today.length) groups.push({ key: 'today', label: strings.today, items: buckets.today });
  if (buckets.yesterday.length) groups.push({ key: 'yesterday', label: strings.yesterday, items: buckets.yesterday });
  if (buckets.earlier.length) groups.push({ key: 'earlier', label: strings.earlier, items: buckets.earlier });
  return groups;
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7h16M9 7V5h6v2m-8 0 1 12h8l1-12M10 11v5m4-5v5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sidebar({
  conversations,
  activeId,
  strings,
  mode,
  canInstall,
  open,
  onSelect,
  onNew,
  onDelete,
  onClearAll,
  onInstall,
  onClose,
}: SidebarProps) {
  const groups = groupConversations(conversations, strings);

  return (
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`} aria-label={strings.history}>
      <div className="sidebar-head">
        <Brand />
        <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label={strings.close}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <button type="button" className="new-chat-btn" onClick={onNew}>
        <PlusIcon />
        <span>{strings.newChat}</span>
      </button>

      <nav className="history" aria-label={strings.history}>
        {groups.length === 0 && (
          <div className="history-empty">
            <p className="history-empty-title">{strings.noChats}</p>
            <p className="history-empty-hint">{strings.noChatsHint}</p>
          </div>
        )}
        {groups.map((group) => (
          <div key={group.key} className="history-group">
            <div className="history-group-title">{group.label}</div>
            <ul className="conv-list">
              {group.items.map((conv) => {
                const active = conv.id === activeId;
                return (
                  <li key={conv.id}>
                    <div className={`conv-item ${active ? 'conv-item-active' : ''}`}>
                      <button
                        type="button"
                        className="conv-open"
                        onClick={() => onSelect(conv.id)}
                        aria-current={active ? 'true' : undefined}
                        title={conv.title || strings.newChat}
                      >
                        <span className="conv-title">{conv.title || strings.newChat}</span>
                        <span className="conv-count">{conv.messages.length}</span>
                      </button>
                      <button
                        type="button"
                        className="conv-delete"
                        onClick={() => onDelete(conv.id)}
                        aria-label={`${strings.deleteChat}: ${conv.title || strings.newChat}`}
                        title={strings.deleteChat}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        {canInstall && (
          <button type="button" className="install-btn" onClick={onInstall}>
            <DownloadIcon />
            <span>{strings.install}</span>
          </button>
        )}
        {conversations.length > 0 && (
          <button type="button" className="ghost-btn sidebar-clear" onClick={onClearAll}>
            <TrashIcon />
            <span>{strings.clearAll}</span>
          </button>
        )}
        <div className="mode-badge-row">
          <span className={`mode-dot ${mode === 'live' ? 'mode-dot-live' : 'mode-dot-demo'}`} aria-hidden="true" />
          <span>{mode === 'live' ? strings.liveMode : strings.demoMode}</span>
        </div>
      </div>
    </aside>
  );
}
