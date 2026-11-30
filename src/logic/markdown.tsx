import type { ReactNode } from 'react';

function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\[([^\]]+)\]\(([^)]+)\))|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const [full] = m;
    if (full.startsWith('[')) {
      nodes.push(
        <a key={`${keyBase}-${i++}`} href={m[3]} target="_blank" rel="noreferrer">
          {m[2]}
        </a>,
      );
    } else if (full.startsWith('**')) {
      nodes.push(<strong key={`${keyBase}-${i++}`}>{full.slice(2, -2)}</strong>);
    } else if (full.startsWith('*')) {
      nodes.push(<em key={`${keyBase}-${i++}`}>{full.slice(1, -1)}</em>);
    } else {
      nodes.push(<code key={`${keyBase}-${i++}`}>{full.slice(1, -1)}</code>);
    }
    last = m.index + full.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        return (
          <p key={i}>
            {lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(line, `${i}-${j}`)}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}
