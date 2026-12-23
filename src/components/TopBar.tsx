import { Download } from 'lucide-react';

export type AppTab = 'konfigurator' | 'files' | 'profiles' | 'guide';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onDownloadZip: () => void;
  isExporting: boolean;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'konfigurator', label: 'Konfigurator' },
  { id: 'files', label: 'File Build' },
  { id: 'profiles', label: 'Per-App Profile' },
  { id: 'guide', label: 'Panduan Flash' },
];

export function TopBar({ activeTab, onSelectTab, onDownloadZip, isExporting }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('konfigurator')}
          className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 hover:text-teal-800 transition-colors"
        >
          Advan X1 Kernel Kit
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-teal-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExporting}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isExporting ? 'Menyiapkan...' : 'Unduh Paket (.zip)'}</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
