import type { ReactNode } from 'react';

type Block = { type: 'heading' | 'paragraph' | 'list'; text?: string; items?: string[] };

function parseBody(body: string): Block[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push({ type: 'list', items: list });
      list = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', text: line.replace(/^#{1,3}\s+/, '') });
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      flushParagraph();
      list.push(line.replace(/^[-*•]\s+/, ''));
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** Safely renders a plain-text / light-markdown article body without raw HTML. */
export function ArticleBody({ body }: { body?: string | null }): ReactNode {
  if (!body) return null;
  const blocks = parseBody(body);
  return (
    <div className="prose-cha">
      {blocks.map((block, i) => {
        if (block.type === 'heading') return <h2 key={i}>{block.text}</h2>;
        if (block.type === 'list') {
          return (
            <ul key={i}>
              {block.items?.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{block.text}</p>;
      })}
    </div>
  );
}
