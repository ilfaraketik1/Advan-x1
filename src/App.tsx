import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APP_PROFILES,
  DEFAULT_CONFIG,
  type AppProfile,
  type KernelConfig,
  type SavedPreset,
} from './types/kernel';
import {
  generateAllFiles,
  generateProfileSwitchScript,
  runKmiAudit,
} from './lib/generators';
import { downloadBundleZip } from './lib/download';
import { TopBar, type AppTab } from './components/TopBar';
import { ConfiguratorView } from './components/ConfiguratorView';
import { FileBrowserView } from './components/FileBrowserView';
import { ProfilesView } from './components/ProfilesView';
import { GuideView } from './components/GuideView';

const STORAGE_CONFIG = 'advan_x1_kernel_config_v1';
const STORAGE_PROFILES = 'advan_x1_app_profiles_v1';
const STORAGE_PRESETS = 'advan_x1_saved_presets_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('konfigurator');
  const [config, setConfig] = useState<KernelConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...loadJson<Partial<KernelConfig>>(STORAGE_CONFIG, {}),
  }));
  const [profiles, setProfiles] = useState<AppProfile[]>(() =>
    loadJson<AppProfile[]>(STORAGE_PROFILES, DEFAULT_APP_PROFILES)
  );
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() =>
    loadJson<SavedPreset[]>(STORAGE_PRESETS, [])
  );
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES, JSON.stringify(profiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS, JSON.stringify(savedPresets));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPresets]);

  const files = useMemo(() => generateAllFiles(config, profiles), [config, profiles]);
  const auditItems = useMemo(() => runKmiAudit(config), [config]);
  const profileScript = useMemo(
    () => generateProfileSwitchScript(profiles, config),
    [profiles, config]
  );

  const handleConfigChange = (patch: Partial<KernelConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const handleSavePreset = (name: string) => {
    const newPreset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      config: { ...config },
    };
    setSavedPresets((prev) => [newPreset, ...prev].slice(0, 12));
  };

  const handleLoadPreset = (preset: SavedPreset) => {
    setConfig({ ...DEFAULT_CONFIG, ...preset.config });
  };

  const handleDeletePreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddProfile = (profile: Omit<AppProfile, 'id'>) => {
    setProfiles((prev) => [...prev, { ...profile, id: `${Date.now()}` }]);
  };

  const handleUpdateProfile = (id: string, patch: Partial<AppProfile>) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleResetProfiles = () => {
    setProfiles(DEFAULT_APP_PROFILES);
  };

  const handleDownloadZip = async () => {
    setIsExporting(true);
    try {
      const safeBranch = config.sourceBranch.replace(/[^a-zA-Z0-9.-]/g, '_');
      await downloadBundleZip(files, `AdvanX1-KernelKit-${safeBranch}.zip`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadZip={handleDownloadZip}
        isExporting={isExporting}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'konfigurator' && (
          <ConfiguratorView
            config={config}
            onChange={handleConfigChange}
            onReset={handleResetConfig}
            files={files}
            auditItems={auditItems}
            savedPresets={savedPresets}
            onSavePreset={handleSavePreset}
            onLoadPreset={handleLoadPreset}
            onDeletePreset={handleDeletePreset}
          />
        )}

        {activeTab === 'files' && <FileBrowserView files={files} />}

        {activeTab === 'profiles' && (
          <ProfilesView
            profiles={profiles}
            onAddProfile={handleAddProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
            onResetProfiles={handleResetProfiles}
            generatedScript={profileScript}
          />
        )}

        {activeTab === 'guide' && <GuideView config={config} />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Advan X1 Kernel Kit · MediaTek Helio G100 (MT6789)</span>
          <span>MIT License · ilfaraketik1/Advan-x1</span>
        </div>
      </footer>
    </div>
  );
}
