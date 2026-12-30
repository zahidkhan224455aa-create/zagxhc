import { Fragment, type ReactNode } from 'react';

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={key} className="inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

/** Lightweight, safe Markdown-ish renderer for assistant replies (no raw HTML). */
export function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (!listItems.length) return;
    blocks.push(
      <ul key={key} className="rt-list">
        {listItems.map((item, idx) => (
          <li key={`${key}-li-${idx}`}>{renderInline(item, `${key}-${idx}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    const key = `rt-${index}`;

    if (line.startsWith('- ') || line.startsWith('• ')) {
      listItems.push(line.slice(2));
      return;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      listItems.push(line.replace(/^\d+[.)]\s+/, ''));
      return;
    }
    flushList(`${key}-list`);

    if (!line) {
      if (blocks.length) blocks.push(<div key={key} className="rt-gap" />);
      return;
    }
    if (line.startsWith('> ')) {
      blocks.push(
        <blockquote key={key} className="rt-quote">
          {renderInline(line.slice(2), key)}
        </blockquote>
      );
      return;
    }
    blocks.push(<p key={key}>{renderInline(line, key)}</p>);
  });
  flushList('rt-list-final');

  return <Fragment>{blocks}</Fragment>;
}
