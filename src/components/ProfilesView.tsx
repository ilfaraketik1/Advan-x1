import { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { AppProfile, IoScheduler } from '../types/kernel';
import { CodeViewer } from './CodeViewer';

interface ProfilesViewProps {
  profiles: AppProfile[];
  onAddProfile: (profile: Omit<AppProfile, 'id'>) => void;
  onUpdateProfile: (id: string, patch: Partial<AppProfile>) => void;
  onDeleteProfile: (id: string) => void;
  onResetProfiles: () => void;
  generatedScript: string;
}

export function ProfilesView({
  profiles,
  onAddProfile,
  onUpdateProfile,
  onDeleteProfile,
  onResetProfiles,
  generatedScript,
}: ProfilesViewProps) {
  const [label, setLabel] = useState('');
  const [packageName, setPackageName] = useState('');
  const [a76MinMhz, setA76MinMhz] = useState(1400);
  const [uclampMin, setUclampMin] = useState(40);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pkg = packageName.trim();
    const name = label.trim() || pkg;
    if (!pkg) return;
    onAddProfile({
      label: name,
      packageName: pkg,
      mode: uclampMin >= 35 ? 'esports' : 'balanced',
      a76MinMhz,
      a76MaxMhz: 2200,
      uclampMin,
      ioScheduler: 'mq-deadline',
      swappiness: 45,
    });
    setLabel('');
    setPackageName('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Profil Per-App Gaming (KernelSU)
          </h1>
          <p className="text-sm text-slate-600">
            Atur batas minimum CPU cluster besar (<code className="font-mono text-xs">policy6</code> — 2× Cortex-A76),
            UClamp, dan swappiness saat membuka game tertentu. Governor tetap <code className="font-mono text-xs">schedutil</code> agar suhu aman.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetProfiles}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Daftar</span>
        </button>
      </div>

      {/* Add new package form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
      >
        <label className="sm:col-span-3 space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Nama Aplikasi / Game</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Honkai: Star Rail"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </label>

        <label className="sm:col-span-4 space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Package Name Android</span>
          <input
            type="text"
            required
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder="com.HoYoverse.hkrpgoversea"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
          />
        </label>

        <label className="sm:col-span-2 space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">A76 Min (MHz)</span>
          <select
            value={a76MinMhz}
            onChange={(e) => setA76MinMhz(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono tabular-nums text-xs text-slate-900"
          >
            <option value={800}>800</option>
            <option value={1200}>1200</option>
            <option value={1400}>1400</option>
            <option value={1500}>1500</option>
            <option value={1700}>1700</option>
          </select>
        </label>

        <label className="sm:col-span-1 space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">UClamp</span>
          <input
            type="number"
            min={0}
            max={80}
            step={5}
            value={uclampMin}
            onChange={(e) => setUclampMin(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono tabular-nums text-xs text-slate-900"
          />
        </label>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah</span>
          </button>
        </div>
      </form>

      {/* Profiles Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Aplikasi</th>
                <th className="px-4 py-3">A76 Min (MHz)</th>
                <th className="px-4 py-3">A76 Max (MHz)</th>
                <th className="px-4 py-3">UClamp Min (%)</th>
                <th className="px-4 py-3">I/O Scheduler</th>
                <th className="px-4 py-3">Swappiness</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    Belum ada profil aplikasi. Tambahkan game melalui formulir di atas.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 text-xs">{p.label}</div>
                      <div className="font-mono text-[11px] text-slate-500">{p.packageName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.a76MinMhz}
                        onChange={(e) =>
                          onUpdateProfile(p.id, { a76MinMhz: Number(e.target.value) })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1 font-mono tabular-nums text-xs text-slate-900"
                      >
                        <option value={500}>500</option>
                        <option value={800}>800</option>
                        <option value={1200}>1200</option>
                        <option value={1400}>1400</option>
                        <option value={1500}>1500</option>
                        <option value={1700}>1700</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.a76MaxMhz}
                        onChange={(e) =>
                          onUpdateProfile(p.id, { a76MaxMhz: Number(e.target.value) })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1 font-mono tabular-nums text-xs text-slate-900"
                      >
                        <option value={1800}>1800</option>
                        <option value={2000}>2000</option>
                        <option value={2200}>2200</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={80}
                        step={5}
                        value={p.uclampMin}
                        onChange={(e) =>
                          onUpdateProfile(p.id, { uclampMin: Number(e.target.value) })
                        }
                        className="w-20 rounded border border-slate-200 px-2 py-1 font-mono tabular-nums text-xs text-slate-900"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.ioScheduler}
                        onChange={(e) =>
                          onUpdateProfile(p.id, { ioScheduler: e.target.value as IoScheduler })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900"
                      >
                        <option value="mq-deadline">mq-deadline</option>
                        <option value="bfq">bfq</option>
                        <option value="kyber">kyber</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={10}
                        max={100}
                        step={5}
                        value={p.swappiness}
                        onChange={(e) =>
                          onUpdateProfile(p.id, { swappiness: Number(e.target.value) })
                        }
                        className="w-20 rounded border border-slate-200 px-2 py-1 font-mono tabular-nums text-xs text-slate-900"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id)}
                        aria-label={`Hapus profil ${p.label}`}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generated profile_switch.sh preview */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Pratinjau <span className="font-mono text-base">profile_switch.sh</span>
        </h2>
        <CodeViewer
          title="profile_switch.sh"
          path="kernel/magisk-ksu-module/profile_switch.sh"
          filename="profile_switch.sh"
          content={generatedScript}
          maxHeightClass="max-h-[420px]"
        />
      </div>
    </div>
  );
}
