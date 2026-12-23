import { useState } from 'react';
import { FileCode2, Search } from 'lucide-react';
import type { GeneratedFile } from '../types/kernel';
import { CodeViewer } from './CodeViewer';

interface FileBrowserViewProps {
  files: GeneratedFile[];
}

export function FileBrowserView({ files }: FileBrowserViewProps) {
  const [selectedId, setSelectedId] = useState(files[0]?.id ?? 'defconfig');
  const [query, setQuery] = useState('');

  const filtered = files.filter((file) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      file.filename.toLowerCase().includes(q) ||
      file.path.toLowerCase().includes(q) ||
      file.description.toLowerCase().includes(q)
    );
  });

  const activeFile = files.find((f) => f.id === selectedId) ?? filtered[0] ?? files[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Daftar File Paket Build
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Seluruh {files.length} file di bawah dihasilkan otomatis mengikuti pengaturan di tab Konfigurator dan ikut dikemas ke dalam unduhan ZIP.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 p-3">
            <label className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari file konfigurasi..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400"
              />
            </label>
          </div>

          <ul className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <li className="px-4 py-8 text-center text-xs text-slate-500">
                Tidak ada file yang cocok dengan pencarian &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filtered.map((file) => {
                const isSelected = activeFile?.id === file.id;
                const lineCount = file.content.trimEnd().split('\n').length;
                const sizeKb = (new Blob([file.content]).size / 1024).toFixed(1);
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(file.id)}
                      className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50/70 text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <FileCode2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isSelected ? 'text-teal-700' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-xs font-semibold">
                              {file.filename}
                            </span>
                            <span className="shrink-0 font-mono tabular-nums text-[11px] text-slate-400">
                              {sizeKb} KB
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                            {file.description}
                          </p>
                          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-400">
                            {lineCount} baris · {file.language}
                          </div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        <div className="lg:col-span-8 space-y-3">
          {activeFile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-mono text-slate-800">{activeFile.path}</span>
                <span>{activeFile.description}</span>
              </div>
              <CodeViewer
                title={activeFile.filename}
                path={activeFile.path}
                filename={activeFile.filename}
                content={activeFile.content}
                maxHeightClass="max-h-[620px]"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
