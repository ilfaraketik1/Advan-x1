import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_CONFIG,
  PRESET_CONFIGS,
  type AuditItem,
  type ClangVersion,
  type GeneratedFile,
  type IoScheduler,
  type KernelConfig,
  type KsuFork,
  type KsuMethod,
  type LtoMode,
  type Qdisc,
  type SavedPreset,
  type SourceBranch,
  type TcpCong,
  type TimerHz,
  type ZramAlgo,
} from '../types/kernel';
import { getClangRepoInfo } from '../lib/generators';
import { CodeViewer } from './CodeViewer';

interface ConfiguratorViewProps {
  config: KernelConfig;
  onChange: (patch: Partial<KernelConfig>) => void;
  onReset: () => void;
  files: GeneratedFile[];
  auditItems: AuditItem[];
  savedPresets: SavedPreset[];
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
}

const PREVIEW_TABS = ['defconfig', 'build', 'postfs', 'workflow'] as const;

export function ConfiguratorView({
  config,
  onChange,
  onReset,
  files,
  auditItems,
  savedPresets,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: ConfiguratorViewProps) {
  const [activePreview, setActivePreview] = useState<(typeof PREVIEW_TABS)[number]>('defconfig');
  const [presetName, setPresetName] = useState('');

  const previewFile =
    files.find((f) => f.id === activePreview) ?? files[0];
  const clangInfo = getClangRepoInfo(config.clangVersion);

  const riskCount = auditItems.filter((i) => i.level === 'risk').length;
  const warnCount = auditItems.filter((i) => i.level === 'warn').length;

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  };

  return (
    <div className="space-y-8">
      {/* Compact Hero Header */}
      <section className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>Advan X1</span>
            <span aria-hidden="true">·</span>
            <span>MediaTek Helio G100 (MT6789)</span>
            <span aria-hidden="true">·</span>
            <span>Android 14 / Dido OS</span>
            <span aria-hidden="true">·</span>
            <span>8 GB LPDDR4X &amp; UFS 2.2</span>
          </div>
          <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Konfigurator Kernel GKI &amp; Tweak Runtime
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Sesuaikan konfigurasi <code className="font-mono text-xs text-slate-800">gki_defconfig</code>,
            skrip kompilasi Clang (<code className="font-mono text-xs text-slate-800">LLVM=1 LLVM_IAS=1</code>),
            workflow GitHub Actions, serta parameter <code className="font-mono text-xs text-slate-800">post-fs-data.sh</code>.
            Semua file dibuat langsung di browser dan siap dikompilasi di Ubuntu x86_64 atau GitHub Actions.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Default</span>
          </button>
        </div>
      </section>

      {/* Honest Technical Notice about linux-5.10.y */}
      <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <div className="space-y-1 text-sm text-amber-950">
            <h2 className="font-semibold">
              Catatan penting soal link kernel.org <span className="font-mono text-xs">linux-5.10.y</span>
            </h2>
            <p className="leading-relaxed text-amber-900">
              Branch <code className="font-mono text-xs">linux-5.10.y</code> adalah kernel Linux mainline biasa tanpa patch Android GKI 2.0, simbol KMI, atau vendor hook MediaTek, sehingga tidak bisa langsung booting di Advan X1. Gunakan branch Android Common Kernel (<code className="font-mono text-xs">android12-5.10</code>, <code className="font-mono text-xs">android13-5.10</code>, atau <code className="font-mono text-xs">android14-5.15</code>) yang sama persis dengan output <code className="font-mono text-xs">adb shell uname -r</code> perangkat Anda.
            </p>
          </div>
        </div>
      </section>

      {/* Preset Bar */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/70 p-1">
          {PRESET_CONFIGS.map((preset) => {
            const isMatch =
              config.ltoMode === preset.config.ltoMode &&
              config.timerHz === preset.config.timerHz &&
              config.zramDefaultAlgo === preset.config.zramDefaultAlgo &&
              config.ioScheduler === preset.config.ioScheduler &&
              config.swappiness === preset.config.swappiness &&
              config.ksuMethod === preset.config.ksuMethod;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.config)}
                title={preset.summary}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isMatch
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSavePreset} className="flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Simpan preset kustom..."
            className="w-48 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Simpan</span>
          </button>
        </form>
      </section>

      {savedPresets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-500">Preset tersimpan:</span>
          {savedPresets.map((sp) => (
            <span
              key={sp.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1"
            >
              <button
                type="button"
                onClick={() => onLoadPreset(sp)}
                className="font-medium text-slate-800 hover:text-teal-700 cursor-pointer"
              >
                {sp.name}
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(sp.id)}
                aria-label={`Hapus preset ${sp.name}`}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Main 2-Column Split Workbench */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Configuration Form */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
          {/* 01. Sumber Kernel & Compiler */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                01. Sumber Kernel &amp; Compiler Clang
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Kernel GKI 5.10 MediaTek dioptimalkan untuk LLVM/Clang, bukan GCC.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Branch sumber kernel</span>
                <select
                  value={config.sourceBranch}
                  onChange={(e) => {
                    const branch = e.target.value as SourceBranch;
                    onChange({
                      sourceBranch: branch,
                      customSourceUrl:
                        branch === 'linux-5.10.y'
                          ? 'https://git.kernel.org/pub/scm/linux/kernel/git/stable/linux.git'
                          : 'https://android.googlesource.com/kernel/common',
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="android12-5.10">android12-5.10 (ACK GKI 5.10)</option>
                  <option value="android13-5.10">android13-5.10 (ACK GKI 5.10)</option>
                  <option value="android14-5.15">android14-5.15 (ACK GKI 5.15)</option>
                  <option value="linux-5.10.y">linux-5.10.y (kernel.org - referensi)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">AOSP Clang version</span>
                <select
                  value={config.clangVersion}
                  onChange={(e) => onChange({ clangVersion: e.target.value as ClangVersion })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="14.0.7">Clang 14.0.7 (clang-r450784e)</option>
                  <option value="17.0.2">Clang 17.0.2 (clang-r487747c)</option>
                  <option value="19.0.1">Clang 19.0.1 (clang-r536225)</option>
                </select>
                <span className="block text-[11px] text-slate-500">{clangInfo.note}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">Mode LTO Clang</span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['full', 'thin', 'off'] as LtoMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ ltoMode: mode })}
                      className={`whitespace-nowrap rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        config.ltoMode === mode
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode === 'full' ? 'Full LTO' : mode === 'thin' ? 'ThinLTO' : 'Off'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Localversion label</span>
                <input
                  type="text"
                  value={config.localVersion}
                  onChange={(e) => onChange({ localVersion: e.target.value })}
                  placeholder={DEFAULT_CONFIG.localVersion}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />
              </label>
            </div>
          </div>

          {/* 02. Timer, EAS & CPU */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                02. Timer 120 Hz &amp; Scheduler EAS (Helio G100)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Membagi beban 2× Cortex-A76 dan 6× Cortex-A55 tanpa throttling dini.
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Timer Frequency (<code className="font-mono">CONFIG_HZ</code>)
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {([250, 300, 1000] as TimerHz[]).map((hz) => (
                  <button
                    key={hz}
                    type="button"
                    onClick={() => onChange({ timerHz: hz })}
                    className={`whitespace-nowrap rounded-md py-1.5 font-mono tabular-nums text-xs font-semibold transition-colors cursor-pointer ${
                      config.timerHz === hz
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {hz} Hz{hz === 250 ? ' (GKI)' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enableEasUclamp}
                  onChange={(e) => onChange({ enableEasUclamp: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    Pertahankan EAS + UClamp (<code className="font-mono text-xs">CONFIG_UCLAMP_TASK=y</code>)
                  </span>
                  <span className="block text-xs text-slate-500">
                    Wajib untuk stabilitas frame pacing dan efisiensi termal Helio G100.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enforceSchedutil}
                  onChange={(e) => onChange({ enforceSchedutil: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    Kunci governor ke <code className="font-mono text-xs">schedutil</code> di service.sh
                  </span>
                  <span className="block text-xs text-slate-500">
                    Mencegah governor terkunci di <code className="font-mono text-[11px]">performance</code> yang memicu overheat saat sesi game panjang.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* 03. Memori ZRAM & UFS 2.2 */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                03. Memori ZRAM (8 GB LPDDR4X) &amp; UFS 2.2
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Matikan fitur Virtual RAM (+8 GB) di Dido OS agar I/O UFS 2.2 tetap kencang.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">Kompresi ZRAM default</span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['lz4', 'zstd'] as ZramAlgo[]).map((algo) => (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => onChange({ zramDefaultAlgo: algo })}
                      className={`whitespace-nowrap rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        config.zramDefaultAlgo === algo
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {algo === 'lz4' ? 'LZ4 (Gaming)' : 'ZSTD (Harian)'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">I/O Scheduler UFS 2.2</span>
                <select
                  value={config.ioScheduler}
                  onChange={(e) => onChange({ ioScheduler: e.target.value as IoScheduler })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="mq-deadline">mq-deadline (Rekomendasi UFS 2.2)</option>
                  <option value="bfq">bfq (Interaktivitas multitasking)</option>
                  <option value="kyber">kyber (Latensi antrean rendah)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.zstdSupport}
                  onChange={(e) => onChange({ zstdSupport: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Aktifkan dukungan ZSTD Compress/Decompress</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enableBfq}
                  onChange={(e) => onChange({ enableBfq: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Sertakan modul BFQ (<code className="font-mono">CONFIG_IOSCHED_BFQ</code>)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">vm.swappiness</span>
                  <span className="font-mono tabular-nums font-semibold text-teal-800">{config.swappiness}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={config.swappiness}
                  onChange={(e) => onChange({ swappiness: Number(e.target.value) })}
                  className="w-full accent-teal-700"
                />
                <span className="block text-[11px] text-slate-500">Rekomendasi RAM 8 GB: 45–60.</span>
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">vm.vfs_cache_pressure</span>
                  <span className="font-mono tabular-nums font-semibold text-teal-800">
                    {config.vfsCachePressure}
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  step={5}
                  value={config.vfsCachePressure}
                  onChange={(e) => onChange({ vfsCachePressure: Number(e.target.value) })}
                  className="w-full accent-teal-700"
                />
                <span className="block text-[11px] text-slate-500">Default seimbang: 100.</span>
              </label>
            </div>
          </div>

          {/* 04. Jaringan & KernelSU */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                04. Jaringan Gaming &amp; KernelSU
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Mengurangi ping spike pada 4G/Wi-Fi 5 dan opsi root KMI-safe.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">TCP Congestion Control</span>
                <select
                  value={config.tcpCong}
                  onChange={(e) => onChange({ tcpCong: e.target.value as TcpCong })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="bbr">bbr (Rekomendasi ping stabil)</option>
                  <option value="cubic">cubic (Default standar Linux)</option>
                  <option value="westwood">westwood (Wi-Fi lossy)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Default Queue Discipline</span>
                <select
                  value={config.qdisc}
                  onChange={(e) => onChange({ qdisc: e.target.value as Qdisc })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="fq">fq (Pasangan terbaik BBR)</option>
                  <option value="fq_codel">fq_codel (Anti-bufferbloat ringan)</option>
                  <option value="cake">cake (Kualitas antrean tinggi)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">Integrasi KernelSU</span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['off', 'kprobes', 'manual'] as KsuMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => onChange({ ksuMethod: method })}
                      className={`whitespace-nowrap rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        config.ksuMethod === method
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {method === 'off' ? 'Nonaktif' : method === 'kprobes' ? 'Kprobes' : 'Manual'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Sumber KernelSU</span>
                <select
                  value={config.ksuFork}
                  disabled={config.ksuMethod === 'off'}
                  onChange={(e) => onChange({ ksuFork: e.target.value as KsuFork })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="ksu-next">KernelSU-Next (aktif untuk 5.10)</option>
                  <option value="ksu-v095">KernelSU v0.9.5 (klasik)</option>
                  <option value="sukisu">SukiSU-Ultra</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Sticky Live Preview & KMI Audit */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
              {PREVIEW_TABS.map((tabId) => {
                const file = files.find((f) => f.id === tabId);
                if (!file) return null;
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActivePreview(tabId)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activePreview === tabId
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {file.filename}
                  </button>
                );
              })}
            </div>

            <CodeViewer
              title={previewFile.filename}
              path={previewFile.path}
              filename={previewFile.filename}
              content={previewFile.content}
              maxHeightClass="max-h-[420px]"
            />
          </div>

          {/* KMI & Hardware Audit Checklist */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Pemeriksaan KMI &amp; Helio G100
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>{auditItems.length} poin</span>
                {warnCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-700">{warnCount} perlu cek</span>
                  </>
                )}
                {riskCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-rose-700">{riskCount} peringatan</span>
                  </>
                )}
              </div>
            </div>

            <ul className="divide-y divide-slate-100">
              {auditItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 px-5 py-3.5">
                  {item.level === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  ) : item.level === 'warn' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                      <span className="text-[11px] text-slate-500">
                        · {item.level === 'ok' ? 'Aman' : item.level === 'warn' ? 'Perlu Cek' : 'Peringatan'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
