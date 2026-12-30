import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChatMessage } from '../lib/storage';
import type { Strings } from '../i18n';
import { LogoMark } from './Logo';
import { RichText } from './RichText';

interface MessageItemProps {
  message: ChatMessage;
  strings: Strings;
  animate: boolean;
  onAnimationDone: () => void;
  onReveal?: () => void;
}

export function MessageItem({ message, strings, animate, onAnimationDone, onReveal }: MessageItemProps) {
  const isUser = message.role === 'user';
  const [revealed, setRevealed] = useState(animate ? 0 : message.content.length);
  const [copied, setCopied] = useState(false);
  const doneRef = useRef(false);
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;

  useEffect(() => {
    if (!animate) {
      setRevealed(message.content.length);
      return;
    }
    const full = message.content.length;
    const duration = Math.min(2200, Math.max(350, full * 9));
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 2);
      setRevealed(Math.max(1, Math.floor(full * eased)));
      onRevealRef.current?.();
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else if (!doneRef.current) {
        doneRef.current = true;
        onAnimationDone();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, message.content, onAnimationDone]);

  const shown = animate && revealed < message.content.length ? message.content.slice(0, revealed) : message.content;
  const typing = animate && revealed < message.content.length;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  let body: ReactNode;
  if (isUser) {
    body = <span className="bubble-text">{shown}</span>;
  } else {
    body = (
      <>
        <RichText text={shown} />
        {typing && <span className="caret" aria-hidden="true" />}
      </>
    );
  }

  return (
    <div className={`msg ${isUser ? 'msg-user' : 'msg-assistant'}`}>
      {!isUser && (
        <div className="msg-avatar" aria-hidden="true">
          <LogoMark size={28} />
        </div>
      )}
      <div className="msg-body">
        <div className="msg-meta">
          <span className="msg-author">{isUser ? strings.you : strings.assistant}</span>
          {!isUser && message.demo && <span className="demo-tag">{strings.demo}</span>}
        </div>
        <div className="bubble" role="article" aria-label={isUser ? strings.you : strings.assistant}>
          {body}
        </div>
        {!isUser && !typing && (
          <div className="msg-actions">
            <button type="button" className="ghost-btn" onClick={copy}>
              {copied ? strings.copied : strings.copy}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ThinkingBubble({ strings }: { strings: Strings }) {
  return (
    <div className="msg msg-assistant" aria-live="polite">
      <div className="msg-avatar" aria-hidden="true">
        <LogoMark size={28} />
      </div>
      <div className="msg-body">
        <div className="msg-meta">
          <span className="msg-author">{strings.assistant}</span>
        </div>
        <div className="bubble bubble-thinking">
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="thinking-text">{strings.thinking}</span>
        </div>
      </div>
    </div>
  );
}
