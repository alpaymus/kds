import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 tabular-nums">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  let bulletBuffer: string[] = [];
  let orderedBuffer: { num: string; text: string }[] = [];
  let keyCounter = 0;

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyCounter++}`} className="space-y-2 my-3 pl-5 list-disc marker:text-[#1E3A8A]">
        {bulletBuffer.map((item, i) => (
          <li key={i} className="text-sm text-slate-700 leading-relaxed pl-1">
            {renderInlineBold(item)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  const flushOrdered = () => {
    if (orderedBuffer.length === 0) return;
    blocks.push(
      <ol key={`ol-${keyCounter++}`} className="space-y-2.5 my-3">
        {orderedBuffer.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-lg p-3"
          >
            <span className="w-6 h-6 rounded-md bg-[#1E3A8A] text-white text-xs font-semibold font-mono-num flex items-center justify-center shrink-0 mt-0.5">
              {item.num}
            </span>
            <div className="flex-1">{renderInlineBold(item.text)}</div>
          </li>
        ))}
      </ol>
    );
    orderedBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushBullets();
      flushOrdered();
      continue;
    }

    // Headings (###, ##, #)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushBullets();
      flushOrdered();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const isWarning = headingText.includes('⚠️') || headingText.toLowerCase().includes('anomali');
      const isAction = headingText.includes('🎯') || headingText.toLowerCase().includes('aksiyon');

      blocks.push(
        <h3
          key={`h-${keyCounter++}`}
          className={`font-display font-semibold tracking-tight mt-6 first:mt-0 mb-2.5 pb-2 border-b border-slate-100 ${
            level === 1 ? 'text-lg' : 'text-base'
          } ${
            isWarning
              ? 'text-[#EF4444]'
              : isAction
                ? 'text-[#10B981]'
                : 'text-[#1E3A8A]'
          }`}
        >
          {headingText}
        </h3>
      );
      continue;
    }

    // Bullet item (- or *)
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushOrdered();
      bulletBuffer.push(bulletMatch[1]);
      continue;
    }

    // Numbered item (1. , 2. )
    const orderedMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushBullets();
      orderedBuffer.push({ num: orderedMatch[1], text: orderedMatch[2] });
      continue;
    }

    // Plain paragraph
    flushBullets();
    flushOrdered();
    blocks.push(
      <p key={`p-${keyCounter++}`} className="text-sm text-slate-700 leading-relaxed my-2.5">
        {renderInlineBold(line)}
      </p>
    );
  }

  flushBullets();
  flushOrdered();

  return <div className="space-y-1">{blocks}</div>;
};
