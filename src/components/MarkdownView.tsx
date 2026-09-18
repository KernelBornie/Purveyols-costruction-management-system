import React from 'react';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

export function MarkdownView({ content, className = '' }: MarkdownViewProps) {
  if (!content) return null;

  // Split into paragraphs / blocks
  const lines = content.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockContent: string[] = [];
  let codeBlockLang = '';
  let inTable = false;
  let tableRows: string[][] = [];

  const parseInline = (text: string): React.ReactNode => {
    // Split by bold (**text**)
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-extrabold text-slate-900 dark:text-slate-100">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="italic text-slate-700 dark:text-slate-300">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-bold">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const header = tableRows[0];
    const body = tableRows.slice(1).filter(r => !r.every(c => c.match(/^:?-+:?$/)));

    renderedElements.push(
      <div key={`table-${renderedElements.length}`} className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
              {header.map((col, idx) => (
                <th key={idx} className="px-3.5 py-2 font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[10px]">
                  {parseInline(col.trim())}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {body.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3.5 py-2 text-slate-700 dark:text-slate-300">
                    {parseInline(cell.trim())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    tableRows = [];
    inTable = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code block start / end
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // flush code block
        renderedElements.push(
          <div key={`code-${renderedElements.length}`} className="my-3 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 font-mono text-xs">
            {codeBlockLang && (
              <div className="px-3 py-1 bg-slate-900 text-[10px] text-slate-400 font-bold border-b border-slate-800 uppercase tracking-wider">
                {codeBlockLang}
              </div>
            )}
            <pre className="p-3.5 text-slate-200 overflow-x-auto whitespace-pre font-mono text-[11px] leading-relaxed">
              {codeBlockContent.join('\n')}
            </pre>
          </div>
        );
        inCodeBlock = false;
        codeBlockContent = [];
        codeBlockLang = '';
      } else {
        if (inTable) flushTable();
        inCodeBlock = true;
        codeBlockLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockContent.push(line);
      continue;
    }

    // Markdown Table row
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      inTable = true;
      const cells = line.trim().slice(1, -1).split('|');
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      flushTable();
    }

    // Horizontal Rule
    if (line.trim() === '---' || line.trim() === '***') {
      renderedElements.push(<hr key={`hr-${renderedElements.length}`} className="my-3 border-t border-slate-200 dark:border-slate-800" />);
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      renderedElements.push(
        <h4 key={`h3-${renderedElements.length}`} className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-3 mb-1 flex items-center gap-1.5">
          {parseInline(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      renderedElements.push(
        <h3 key={`h2-${renderedElements.length}`} className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-4 mb-1.5 pb-1 border-b border-slate-150 dark:border-slate-800">
          {parseInline(line.slice(3))}
        </h3>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      renderedElements.push(
        <h2 key={`h1-${renderedElements.length}`} className="text-lg font-black text-slate-900 dark:text-white mt-4 mb-2">
          {parseInline(line.slice(2))}
        </h2>
      );
      continue;
    }

    // Bullet points
    if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
      renderedElements.push(
        <li key={`li-${renderedElements.length}`} className="ml-4 list-disc text-slate-700 dark:text-slate-300 leading-relaxed my-0.5">
          {parseInline(line.trim().slice(2))}
        </li>
      );
      continue;
    }

    // Numbered list items
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      renderedElements.push(
        <div key={`num-${renderedElements.length}`} className="flex items-start gap-2 my-1 text-slate-700 dark:text-slate-300">
          <span className="font-bold text-sky-600 dark:text-sky-400 shrink-0 text-xs">{numMatch[1]}.</span>
          <span className="leading-relaxed">{parseInline(numMatch[2])}</span>
        </div>
      );
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      renderedElements.push(
        <blockquote key={`bq-${renderedElements.length}`} className="my-2 pl-3 border-l-2 border-sky-500 text-slate-600 dark:text-slate-400 italic text-xs">
          {parseInline(line.trim().slice(2))}
        </blockquote>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      continue;
    }

    // Standard paragraph
    renderedElements.push(
      <p key={`p-${renderedElements.length}`} className="leading-relaxed my-1.5 text-slate-700 dark:text-slate-300">
        {parseInline(line)}
      </p>
    );
  }

  if (inTable) flushTable();

  return <div className={`space-y-1 text-xs md:text-sm ${className}`}>{renderedElements}</div>;
}
