import { ADVAN_X1_SPECS, type KernelConfig } from '../types/kernel';
import { CodeViewer } from './CodeViewer';

interface GuideViewProps {
  config: KernelConfig;
}

export function GuideView({ config }: GuideViewProps) {
  const preflightCmds = `# 1. Cek versi kernel & KMI asli di Advan X1 (WAJIB sebelum compile!)
adb shell uname -r

# Contoh output GKI 5.10:
# 5.10.198-android12-9-00050-g...  -> gunakan branch android12-5.10
# 5.10.198-android13-4-00012-g...  -> gunakan branch android13-5.10
# 5.15.137-android14-11-00001-g... -> gunakan branch android14-5.15

# 2. Ambil konfigurasi kernel aktif dari perangkat (jika tersedia)
adb shell "zcat /proc/config.gz" > stock_config.txt

# 3. Cek I/O scheduler & algoritma TCP yang tersedia saat ini
adb shell "cat /sys/block/${config.blockDevice}/queue/scheduler"
adb shell "cat /proc/sys/net/ipv4/tcp_available_congestion_control"`;

  const flashCmds = `# Pemulihan cepat jika terjadi bootloop setelah flashing boot.img:
adb reboot bootloader
fastboot flash boot stock_boot.img
fastboot reboot

# Tips: Untuk perangkat A/B slot, cek slot aktif terlebih dahulu:
fastboot getvar current-slot`;

  return (
    <div className="space-y-10">
      <div className="border-b border-slate-200 pb-5 max-w-3xl">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Panduan Build &amp; Flashing Aman — Advan X1
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Proses kompilasi kernel Linux ARM64 tidak bisa dijalankan langsung di browser atau container Node.js ini. Ikuti alur di bawah menggunakan <strong>GitHub Actions</strong> (gratis di repo <code className="font-mono text-xs">ilfaraketik1/Advan-x1</code>) atau PC Linux x86_64.
        </p>
      </div>

      {/* Step-by-step ordered sections */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              1. Cek Versi Kernel &amp; KMI Asli
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Jangan langsung menggunakan branch <code className="font-mono text-xs">linux-5.10.y</code> dari kernel.org. Sambungkan Advan X1 ke PC (USB Debugging aktif) atau jalankan di Termux untuk memastikan branch Android Common Kernel (ACK) yang tepat.
            </p>
            <CodeViewer
              title="Perintah Cek Perangkat"
              filename="check_advan_x1.sh"
              content={preflightCmds}
              maxHeightClass="max-h-[300px]"
            />
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              2. Jalankan Build di GitHub Actions
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              <li>
                Push isi folder <code className="font-mono text-xs">kernel/</code> dan <code className="font-mono text-xs">.github/workflows/build-kernel.yml</code> ke repositori GitHub <code className="font-mono text-xs">ilfaraketik1/Advan-x1</code>.
              </li>
              <li>
                Buka tab <strong>Actions</strong> → pilih workflow <strong>Build Advan X1 Kernel (GKI)</strong> → klik <strong>Run workflow</strong>.
              </li>
              <li>
                Masukkan <code className="font-mono text-xs">kernel_branch</code> sesuai hasil <code className="font-mono text-xs">uname -r</code> Anda (misalnya <code className="font-mono text-xs">{config.sourceBranch === 'linux-5.10.y' ? 'android12-5.10' : config.sourceBranch}</code>).
              </li>
              <li>
                Setelah selesai, unduh artefak ZIP AnyKernel3 (<code className="font-mono text-xs">AdvanX1-HelioG100-*.zip</code>) dari halaman ringkasan run.
              </li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              3. Optimasi Wajib di Dido OS
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              <li>
                <strong>Matikan Virtual RAM (+8 GB)</strong> di Pengaturan Dido OS. Dengan RAM fisik 8 GB LPDDR4X, menonaktifkan ekspansi RAM ke UFS 2.2 mengurangi keausan storage dan menjaga I/O tetap responsif saat gaming.
              </li>
              <li>
                Pasang modul KernelSU/Magisk dari folder <code className="font-mono text-xs">kernel/magisk-ksu-module/</code> agar parameter <code className="font-mono text-xs">vm.swappiness={config.swappiness}</code>, <code className="font-mono text-xs">tcp_congestion_control={config.tcpCong}</code>, dan <code className="font-mono text-xs">{config.ioScheduler}</code> diterapkan otomatis setelah boot selesai.
              </li>
              <li>
                Hindari mengunci governor CPU ke <code className="font-mono text-xs">performance</code> secara permanen. Gunakan <code className="font-mono text-xs">schedutil</code> + UClamp agar 2× Cortex-A76 tidak cepat thermal throttling.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              4. Backup &amp; Pemulihan Bootloop
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Selalu simpan salinan <code className="font-mono text-xs">stock_boot.img</code> dari firmware Advan X1 yang sama sebelum memasang kernel custom.
            </p>
            <CodeViewer
              title="Pemulihan Fastboot"
              filename="recovery_boot.sh"
              content={flashCmds}
              maxHeightClass="max-h-[240px]"
            />
          </section>
        </div>

        {/* Right: Hardware Reference Table */}
        <aside className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden lg:sticky lg:top-24">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Referensi Hardware Advan X1
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Basis penentuan parameter defconfig &amp; sysctl.
              </p>
            </div>
            <dl className="divide-y divide-slate-100">
              {ADVAN_X1_SPECS.map((spec) => (
                <div key={spec.label} className="px-5 py-3.5 flex flex-col gap-0.5">
                  <dt className="text-xs font-medium text-slate-500">{spec.label}</dt>
                  <dd className="text-sm font-semibold text-slate-900 tabular-nums">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
