import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, downloadTextFile } from '../lib/download';

interface CodeViewerProps {
  title: string;
  path?: string;
  filename: string;
  content: string;
  maxHeightClass?: string;
}

export function CodeViewer({
  title,
  path,
  filename,
  content,
  maxHeightClass = 'max-h-[540px]',
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);

  const lines = content.split('\n');
  const displayLines = lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines;

  const handleCopy = async () => {
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate font-mono text-xs font-medium text-slate-200">{title}</div>
          {path && path !== title && (
            <div className="truncate font-mono text-[11px] text-slate-400">{path}</div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-slate-400">
            {displayLines.length} baris
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(filename, content)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-teal-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-teal-500 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unduh</span>
          </button>
        </div>
      </div>

      <div className={`code-scroll overflow-auto ${maxHeightClass} p-4`}>
        <pre className="font-mono text-xs leading-6 text-slate-200">
          {displayLines.map((line, index) => (
            <div key={index} className="flex">
              <span
                aria-hidden="true"
                className="w-10 shrink-0 select-none pr-4 text-right tabular-nums text-slate-600"
              >
                {index + 1}
              </span>
              <span
                className={
                  line.trimStart().startsWith('#')
                    ? 'text-slate-400'
                    : line.includes('CONFIG_') && line.endsWith('=y')
                      ? 'text-teal-300'
                      : line.includes('error') || line.includes('PERINGATAN')
                        ? 'text-amber-300'
                        : 'text-slate-100'
                }
              >
                {line || ' '}
              </span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
