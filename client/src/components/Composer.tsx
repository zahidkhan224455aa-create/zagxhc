import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Strings } from '../i18n';

interface ComposerProps {
  strings: Strings;
  sending: boolean;
  maxChars: number;
  onSend: (text: string) => void;
  onTooLong: () => void;
}

export function Composer({ strings, sending, maxChars, onSend, onTooLong }: ComposerProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight, 180);
    el.style.height = `${next}px`;
  }, [value]);

  const trimmed = value.trim();
  const disabled = sending || trimmed.length === 0;
  const nearLimit = value.length > maxChars * 0.8;

  function submit() {
    if (sending) return;
    if (trimmed.length === 0) return;
    if (trimmed.length > maxChars) {
      onTooLong();
      return;
    }
    onSend(trimmed);
    setValue('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      const native = e.nativeEvent as unknown as { isComposing?: boolean };
      if (native.isComposing) return;
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={textareaRef}
          className="composer-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={strings.placeholder}
          aria-label={strings.messageBakhte}
          rows={1}
          maxLength={maxChars + 200}
          disabled={sending}
          enterKeyHint="send"
        />
        <button
          type="button"
          className="send-btn"
          onClick={submit}
          disabled={disabled}
          aria-label={strings.send}
          title={strings.send}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="send-icon">
            <path d="M4 12l16-8-6.5 8L20 20 4 12z" fill="currentColor" />
          </svg>
        </button>
      </div>
      <div className="composer-hint">
        {nearLimit && (
          <span className={value.length > maxChars ? 'char-count char-count-over' : 'char-count'}>
            {maxChars - value.length}
          </span>
        )}
        <span className="composer-note">{strings.privateNote}</span>
      </div>
    </div>
  );
}
