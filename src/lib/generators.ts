import {
  PRESET_CONFIGS,
  type AppProfile,
  type AuditItem,
  type GeneratedFile,
  type KernelConfig,
} from '../types/kernel';

export function getClangRepoInfo(version: KernelConfig['clangVersion']) {
  if (version === '14.0.7') {
    return {
      revision: 'clang-r450784e',
      tag: 'android13-release',
      url: 'https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/tags/android-13.0.0_r1/clang-r450784e.tar.gz',
      note: 'Standar utama Android 12/13 GKI 5.10 (paling minim mismatch ABI).',
    };
  }
  if (version === '17.0.2') {
    return {
      revision: 'clang-r487747c',
      tag: 'android14-release',
      url: 'https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/tags/android-14.0.0_r1/clang-r487747c.tar.gz',
      note: 'Rekomendasi modern untuk android12-5.10 terbaru dan android14-5.15.',
    };
  }
  return {
    revision: 'clang-r536225',
    tag: 'main',
    url: 'https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/heads/main/clang-r536225.tar.gz',
    note: 'Terbaru; mungkin butuh patch warning-as-error (-Wno-*) pada 5.10 lama.',
  };
}

export function getKsuRepoInfo(fork: KernelConfig['ksuFork']) {
  if (fork === 'ksu-next') {
    return {
      name: 'KernelSU-Next',
      setupUrl: 'https://raw.githubusercontent.com/rifsxd/KernelSU-Next/next/kernel/setup.sh',
      ref: 'next',
    };
  }
  if (fork === 'sukisu') {
    return {
      name: 'SukiSU-Ultra',
      setupUrl: 'https://raw.githubusercontent.com/SukiSU-Ultra/SukiSU-Ultra/main/kernel/setup.sh',
      ref: 'main',
    };
  }
  return {
    name: 'KernelSU (v0.9.5)',
    setupUrl: 'https://raw.githubusercontent.com/tiann/KernelSU/main/kernel/setup.sh',
    ref: 'v0.9.5',
  };
}

export function runKmiAudit(config: KernelConfig): AuditItem[] {
  const items: AuditItem[] = [];

  if (config.sourceBranch === 'linux-5.10.y') {
    items.push({
      level: 'risk',
      category: 'Sumber Kernel',
      title: 'kernel.org linux-5.10.y tidak bisa langsung boot di Advan X1',
      detail:
        'Branch mainline kernel.org tidak memiliki patch Android GKI 2.0, KMI symbol list, dan vendor hook MediaTek. Gunakan branch Android Common Kernel (android12-5.10 / android13-5.10 / android14-5.15) yang cocok dengan hasil `adb shell uname -r`.',
    });
  } else {
    items.push({
      level: 'ok',
      category: 'Sumber Kernel',
      title: `Target ACK ${config.sourceBranch}`,
      detail:
        'Pastikan branch ini cocok persis dengan versi KMI di Advan X1 Anda (cek melalui `adb shell uname -r`).',
    });
  }

  if (config.ltoMode === 'full') {
    items.push({
      level: 'ok',
      category: 'LTO & Compiler',
      title: 'CONFIG_LTO_CLANG_FULL aktif (KMI-Safe)',
      detail:
        'Cocok dengan standar GKI produksi. Perlu RAM build minimal 16 GB atau swap besar saat linking vmlinux.',
    });
  } else if (config.ltoMode === 'thin') {
    items.push({
      level: 'warn',
      category: 'LTO & Compiler',
      title: 'ThinLTO mempercepat kompilasi tetapi ubah default GKI',
      detail:
        'Bagus untuk uji coba build cepat. Untuk rilis harian yang paling stabil di Helio G100, pertimbangkan Full LTO.',
    });
  } else {
    items.push({
      level: 'warn',
      category: 'LTO & Compiler',
      title: 'LTO dimatikan',
      detail:
        'Hanya direkomendasikan saat debugging. Performa dan efisiensi kode sedikit lebih rendah dibanding Full LTO.',
    });
  }

  if (config.timerHz === 250) {
    items.push({
      level: 'ok',
      category: 'Timer HZ',
      title: 'HZ 250 sesuai default GKI 5.10',
      detail:
        'Keseimbangan optimal antara responsivitas layar 120 Hz dan konsumsi daya baterai 5000 mAh tanpa memicu regresi KMI.',
    });
  } else if (config.timerHz === 300) {
    items.push({
      level: 'warn',
      category: 'Timer HZ',
      title: 'HZ 300 bukan default GKI stock',
      detail:
        'Memberi pembagian tick halus untuk 60/120 fps, namun tetap uji stabilitas modul vendor MediaTek sebelum pemakaian harian.',
    });
  } else {
    items.push({
      level: 'risk',
      category: 'Timer HZ',
      title: 'HZ 1000 meningkatkan wake-up CPU',
      detail:
        'Pada Helio G100, HZ 1000 dapat menambah konsumsi daya baterai dan suhu idle lebih cepat dibanding HZ 250.',
    });
  }

  if (!config.enableEasUclamp) {
    items.push({
      level: 'risk',
      category: 'Scheduler EAS',
      title: 'CONFIG_UCLAMP_TASK nonaktif',
      detail:
        'MediaTek Helio G100 sangat mengandalkan Utilization Clamping + schedutil untuk distribusi beban 2× A76 & 6× A55. Menonaktifkannya berisiko membuat frame drop dan thermal throttling.',
    });
  } else {
    items.push({
      level: 'ok',
      category: 'Scheduler EAS',
      title: 'EAS + UClamp (schedutil) dipertahankan',
      detail:
        'Menjaga pembagian beban big.LITTLE 2× Cortex-A76 dan 6× Cortex-A55 tetap efisien untuk gaming durasi panjang.',
    });
  }

  if (config.ksuMethod === 'manual') {
    items.push({
      level: 'warn',
      category: 'KernelSU',
      title: 'Metode Manual Hook butuh patch file fs/ & kernel/',
      detail:
        'Pastikan hook (`exec.c`, `open.c`, `read_write.c`, `stat.c`) diterapkan bersih dan tidak mengubah layout `struct task_struct` demi menjaga KMI.',
    });
  } else if (config.ksuMethod === 'kprobes') {
    items.push({
      level: 'ok',
      category: 'KernelSU',
      title: 'KernelSU mode Kprobes aktif',
      detail:
        'Minim perubahan struktur kernel inti (lebih KMI-safe). Gunakan build.sh untuk menambahkan flag CONFIG_KPROBES=y.',
    });
  }

  if (config.swappiness > 80) {
    items.push({
      level: 'warn',
      category: 'Memori ZRAM',
      title: `vm.swappiness=${config.swappiness} terlalu agresif untuk RAM 8 GB`,
      detail:
        'Menempatkan data aktif ke ZRAM terlalu cepat dapat memicu stutter saat game berat. Kisaran ideal adalah 45–60.',
    });
  }

  if (config.clangVersion === '19.0.1' && config.sourceBranch.includes('5.10')) {
    items.push({
      level: 'warn',
      category: 'Compiler',
      title: 'Clang 19 dengan kernel 5.10 berpotensi error -Werror',
      detail:
        'Gunakan Clang 14.0.7 atau 17.0.2 untuk kompatibilitas paling mulus di kernel GKI 5.10.',
    });
  }

  return items;
}

export function generateDefconfigFragment(config: KernelConfig): string {
  const lines: string[] = [
    '# Advan X1 (MediaTek Helio G100 / MT6789) - GKI Config Fragment',
    `# Target branch : ${config.sourceBranch}`,
    `# Compiler      : AOSP Clang ${config.clangVersion} (LLVM=1 LLVM_IAS=1)`,
    '# Letakkan di   : arch/arm64/configs/vendor/advan_x1_gki.fragment',
    '#',
    '# PENTING: Selalu bandingkan dengan `zcat /proc/config.gz` dari perangkat',
    '# agar simbol CONFIG_ yang sudah built-in (=y) atau module (=m) tetap KMI-safe.',
    '',
    '# Identitas kernel',
    `CONFIG_LOCALVERSION="${config.localVersion}"`,
    '# CONFIG_LOCALVERSION_AUTO is not set',
    '',
    '# Optimasi Compiler & LTO (Wajib untuk GKI agar ringan & stabil)',
  ];

  if (config.ltoMode === 'full') {
    lines.push('CONFIG_LTO_CLANG=y');
    lines.push('CONFIG_LTO_CLANG_FULL=y');
    lines.push('# CONFIG_LTO_CLANG_THIN is not set');
    lines.push('# CONFIG_THINLTO is not set');
  } else if (config.ltoMode === 'thin') {
    lines.push('CONFIG_LTO_CLANG=y');
    lines.push('CONFIG_LTO_CLANG_THIN=y');
    lines.push('# CONFIG_LTO_CLANG_FULL is not set');
  } else {
    lines.push('# CONFIG_LTO_CLANG_FULL is not set');
    lines.push('# CONFIG_LTO_CLANG_THIN is not set');
    lines.push('CONFIG_LTO_NONE=y');
  }

  lines.push('');
  lines.push('# Timer Frequency (Seimbang untuk layar 120Hz & baterai 5000mAh)');
  if (config.timerHz === 250) {
    lines.push('CONFIG_HZ_250=y');
    lines.push('# CONFIG_HZ_300 is not set');
    lines.push('# CONFIG_HZ_1000 is not set');
    lines.push('CONFIG_HZ=250');
  } else if (config.timerHz === 300) {
    lines.push('# CONFIG_HZ_250 is not set');
    lines.push('CONFIG_HZ_300=y');
    lines.push('# CONFIG_HZ_1000 is not set');
    lines.push('CONFIG_HZ=300');
  } else {
    lines.push('# CONFIG_HZ_250 is not set');
    lines.push('# CONFIG_HZ_300 is not set');
    lines.push('CONFIG_HZ_1000=y');
    lines.push('CONFIG_HZ=1000');
  }

  lines.push('');
  lines.push('# Scheduler EAS + Utilization Clamping (2x Cortex-A76 + 6x Cortex-A55)');
  if (config.enableEasUclamp) {
    lines.push('CONFIG_ENERGY_MODEL=y');
    lines.push('CONFIG_CPU_FREQ_GOV_SCHEDUTIL=y');
    lines.push('CONFIG_UCLAMP_TASK=y');
    lines.push('CONFIG_UCLAMP_TASK_GROUP=y');
    lines.push('CONFIG_UCLAMP_BUCKETS_COUNT=20');
  } else {
    lines.push('# CONFIG_UCLAMP_TASK is not set');
  }

  lines.push('');
  lines.push('# Jaringan & Gaming Ping Stabil');
  lines.push('CONFIG_TCP_CONG_ADVANCED=y');
  lines.push('CONFIG_TCP_CONG_BBR=y');
  if (config.tcpCong === 'cubic') {
    lines.push('CONFIG_TCP_CONG_CUBIC=y');
    lines.push('CONFIG_DEFAULT_CUBIC=y');
    lines.push('CONFIG_DEFAULT_TCP_CONG="cubic"');
  } else if (config.tcpCong === 'westwood') {
    lines.push('CONFIG_TCP_CONG_WESTWOOD=y');
    lines.push('CONFIG_DEFAULT_WESTWOOD=y');
    lines.push('CONFIG_DEFAULT_TCP_CONG="westwood"');
  } else {
    lines.push('CONFIG_DEFAULT_BBR=y');
    lines.push('CONFIG_DEFAULT_TCP_CONG="bbr"');
  }

  lines.push('CONFIG_NET_SCH_FQ=y');
  if (config.qdisc === 'fq_codel') {
    lines.push('CONFIG_NET_SCH_FQ_CODEL=y');
  } else if (config.qdisc === 'cake') {
    lines.push('CONFIG_NET_SCH_CAKE=y');
  }

  lines.push('');
  lines.push('# Manajemen Memori (LPDDR4X 8GB + ZRAM)');
  if (config.zramEnabled) {
    lines.push('# Catatan: Beberapa gki_defconfig membangun ZRAM sebagai module (=m).');
    lines.push('CONFIG_ZRAM=y');
    lines.push('CONFIG_CRYPTO_LZ4=y');
    lines.push('CONFIG_LZ4_COMPRESS=y');
    lines.push('CONFIG_LZ4_DECOMPRESS=y');
    if (config.zramDefaultAlgo === 'lz4') {
      lines.push('CONFIG_ZRAM_DEF_COMP_LZ4=y');
      lines.push('# CONFIG_ZRAM_DEF_COMP_ZSTD is not set');
      lines.push('CONFIG_ZRAM_DEF_COMP="lz4"');
    } else {
      lines.push('CONFIG_ZRAM_DEF_COMP_ZSTD=y');
      lines.push('# CONFIG_ZRAM_DEF_COMP_LZ4 is not set');
      lines.push('CONFIG_ZRAM_DEF_COMP="zstd"');
    }
  }
  if (config.zstdSupport) {
    lines.push('CONFIG_CRYPTO_ZSTD=y');
    lines.push('CONFIG_ZSTD_COMPRESS=y');
    lines.push('CONFIG_ZSTD_DECOMPRESS=y');
  }

  lines.push('');
  lines.push('# I/O Scheduler (Optimal untuk storage UFS 2.2 Advan X1)');
  lines.push('CONFIG_MQ_IOSCHED_DEADLINE=y');
  if (config.ioScheduler === 'kyber') {
    lines.push('CONFIG_MQ_IOSCHED_KYBER=y');
  }
  if (config.enableBfq || config.ioScheduler === 'bfq') {
    lines.push('CONFIG_IOSCHED_BFQ=y');
  }

  if (config.ksuMethod !== 'off') {
    lines.push('');
    lines.push(
      `# KernelSU (${getKsuRepoInfo(config.ksuFork).name} - mode ${config.ksuMethod === 'kprobes' ? 'Kprobes' : 'Manual Hook'})`
    );
    lines.push('CONFIG_KSU=y');
    if (config.ksuMethod === 'kprobes') {
      lines.push('CONFIG_KPROBES=y');
      lines.push('CONFIG_HAVE_KPROBES=y');
      lines.push('CONFIG_KPROBE_EVENTS=y');
    } else {
      lines.push('# Manual hook diaktifkan - pastikan patch fs/ dan kernel/ sudah diterapkan');
      lines.push('# CONFIG_KSU_WITH_KPROBES is not set');
    }
  }

  return lines.join('\n') + '\n';
}

export function generateBuildScript(config: KernelConfig): string {
  const clang = getClangRepoInfo(config.clangVersion);
  const ksu = getKsuRepoInfo(config.ksuFork);
  const isUpstream = config.sourceBranch === 'linux-5.10.y';

  return `#!/usr/bin/env bash
# ==============================================================================
# Build Script Kernel Advan X1 (MediaTek Helio G100 / MT6789)
# Target Branch : ${config.sourceBranch}
# Compiler      : AOSP Clang ${config.clangVersion} (${clang.revision})
# ==============================================================================
set -euo pipefail

# Konfigurasi dasar
KERNEL_DIR="\${KERNEL_DIR:-$(pwd)/kernel-src}"
OUT_DIR="\${OUT_DIR:-$(pwd)/out}"
FRAGMENT_FILE="\${FRAGMENT_FILE:-$(pwd)/arch/arm64/configs/vendor/advan_x1_gki.fragment}"
TOOLCHAIN_DIR="\${TOOLCHAIN_DIR:-$(pwd)/toolchain/clang-${clang.revision}}"
ANYKERNEL_DIR="\${ANYKERNEL_DIR:-$(pwd)/AnyKernel3}"

ARCH=arm64
SUBARCH=arm64
JOBS="\${JOBS:-$(nproc --all)}"
DEFCONFIG="\${DEFCONFIG:-gki_defconfig}"
LOCALVERSION="${config.localVersion}"
KSU_METHOD="${config.ksuMethod}"

# Verifikasi sumber kernel
if [ ! -d "$KERNEL_DIR" ]; then
  echo "[INFO] Direktori sumber kernel belum ada di $KERNEL_DIR"
  echo "[INFO] Clone Android Common Kernel (ACK) yang sesuai dengan 'uname -r' Advan X1:"
${
  isUpstream
    ? `  echo "  PERINGATAN: linux-5.10.y dari kernel.org TIDAK mengandung patch GKI/KMI Android!"
  echo "  Gunakan: git clone --depth=1 -b android12-5.10 https://android.googlesource.com/kernel/common kernel-src"`
    : `  echo "  git clone --depth=1 -b ${config.sourceBranch} ${config.customSourceUrl} kernel-src"`
}
  exit 1
fi

# Verifikasi toolchain AOSP Clang (Jangan gunakan GCC!)
if [ ! -x "$TOOLCHAIN_DIR/bin/clang" ]; then
  echo "[INFO] Mengunduh AOSP Clang ${config.clangVersion} (${clang.revision})..."
  mkdir -p "$TOOLCHAIN_DIR"
  curl -sSL "${clang.url}" | tar -xz -C "$TOOLCHAIN_DIR"
fi

export PATH="$TOOLCHAIN_DIR/bin:$PATH"
echo "[INFO] Clang version: $(clang --version | head -n1)"

# Integrasi KernelSU (opsional)
if [ "$KSU_METHOD" != "off" ] && [ ! -d "$KERNEL_DIR/KernelSU" ] && [ ! -d "$KERNEL_DIR/drivers/kernelsu" ]; then
  echo "[INFO] Menambahkan ${ksu.name} (ref: ${ksu.ref})..."
  (
    cd "$KERNEL_DIR"
    curl -LSs "${ksu.setupUrl}" | bash -s ${ksu.ref}
  )
  if [ "$KSU_METHOD" = "manual" ]; then
    echo "[WARN] Metode Manual Hook dipilih. Pastikan patch hook exec/open/read_write/stat sudah diterapkan ke kernel-src."
  fi
fi

# Salin config fragment ke kernel tree
if [ -f "$FRAGMENT_FILE" ]; then
  mkdir -p "$KERNEL_DIR/arch/arm64/configs/vendor"
  cp "$FRAGMENT_FILE" "$KERNEL_DIR/arch/arm64/configs/vendor/advan_x1_gki.fragment"
fi

# Flag make standar GKI LLVM/Clang
MAKE_ARGS=(
  -C "$KERNEL_DIR"
  O="$OUT_DIR"
  ARCH="$ARCH"
  SUBARCH="$SUBARCH"
  LLVM=1
  LLVM_IAS=1
  HOSTCC=gcc
  HOSTCXX=g++
  CC=clang
  LD=ld.lld
  AR=llvm-ar
  NM=llvm-nm
  OBJCOPY=llvm-objcopy
  OBJDUMP=llvm-objdump
  STRIP=llvm-strip
  CROSS_COMPILE=aarch64-linux-gnu-
  CROSS_COMPILE_COMPAT=arm-linux-gnueabi-
  CLANG_TRIPLE=aarch64-linux-gnu-
  KCFLAGS="-Wno-error"
  LOCALVERSION="$LOCALVERSION"
  -j"$JOBS"
)

mkdir -p "$OUT_DIR"
BUILD_LOG="$OUT_DIR/build.log"
: > "$BUILD_LOG"

print_error_summary() {
  echo ""
  echo "=================================================================="
  echo "[ERROR] Build gagal! Baris error utama dari $BUILD_LOG:"
  echo "=================================================================="
  grep -nE "error:|fatal error:|undefined reference|not found|No rule to make target|FAILED:" "$BUILD_LOG" | head -n 60 || true
  echo "=================================================================="
  tail -n 60 "$BUILD_LOG" || true
  echo "=================================================================="
}

echo "[STEP 1/3] Membuat defconfig ($DEFCONFIG)..."
if ! make "\${MAKE_ARGS[@]}" "$DEFCONFIG" 2>&1 | tee -a "$BUILD_LOG"; then
  print_error_summary
  exit 1
fi

if [ -f "$KERNEL_DIR/arch/arm64/configs/vendor/advan_x1_gki.fragment" ]; then
  echo "[STEP 2/3] Menggabungkan fragment Advan X1..."
  if ! (
    cd "$KERNEL_DIR"
    scripts/kconfig/merge_config.sh -m -O "$OUT_DIR" \\
      "$OUT_DIR/.config" \\
      arch/arm64/configs/vendor/advan_x1_gki.fragment
  ) 2>&1 | tee -a "$BUILD_LOG"; then
    print_error_summary
    exit 1
  fi

  if [ -x "$KERNEL_DIR/scripts/config" ]; then
    "$KERNEL_DIR/scripts/config" --file "$OUT_DIR/.config" --disable WERROR || true
  fi

  if ! make "\${MAKE_ARGS[@]}" olddefconfig 2>&1 | tee -a "$BUILD_LOG"; then
    print_error_summary
    exit 1
  fi
fi

# Cek KMI simbol sensitif (peringatan jika CONFIG_LTO_CLANG_FULL / HZ berubah)
echo "[INFO] Verifikasi parameter inti:"
grep -E 'CONFIG_(LTO_CLANG|HZ=|UCLAMP_TASK|TCP_CONG_BBR|DEFAULT_TCP_CONG|ZRAM|MQ_IOSCHED_DEADLINE|IOSCHED_BFQ|KSU|KPROBES)=' "$OUT_DIR/.config" || true

echo "[INFO] Status memori & disk sebelum kompilasi:"
free -h || true
df -h / || true

echo "[STEP 3/3] Kompilasi Image.gz (Helio G100 / arm64) dengan -j$JOBS..."
set +e
make "\${MAKE_ARGS[@]}" Image.gz 2>&1 | tee -a "$BUILD_LOG"
BUILD_RC="\${PIPESTATUS[0]}"
set -e

if [ "$BUILD_RC" -ne 0 ]; then
  if [ "$BUILD_RC" -eq 137 ] || [ "$BUILD_RC" -eq 143 ]; then
    echo ""
    echo "[ERROR] Proses dihentikan oleh sistem (exit code $BUILD_RC - kemungkinan kehabisan RAM saat LTO Clang Full atau runner timeout/cancel)."
    echo "[SARAN] Coba pilih lto_mode: thin atau kurangi build_jobs menjadi 2 atau 1."
  fi
  print_error_summary
  exit "$BUILD_RC"
fi

ARTIFACT_IMG="$OUT_DIR/arch/arm64/boot/Image.gz"
if [ ! -f "$ARTIFACT_IMG" ]; then
  ARTIFACT_IMG="$OUT_DIR/arch/arm64/boot/Image"
fi
echo "[DONE] Kernel berhasil dikompilasi: $ARTIFACT_IMG"
ls -lh "$ARTIFACT_IMG"
${
  config.enableAnyKernel3
    ? `
# Paketkan ke AnyKernel3 jika tersedia
if [ -d "$ANYKERNEL_DIR" ]; then
  cp "$ARTIFACT_IMG" "$ANYKERNEL_DIR/"
  [ -f "$(pwd)/anykernel/anykernel.sh" ] && cp "$(pwd)/anykernel/anykernel.sh" "$ANYKERNEL_DIR/anykernel.sh"
  ZIP_NAME="AdvanX1-HelioG100-${config.sourceBranch}-$(date +%Y%m%d-%H%M).zip"
  (
    cd "$ANYKERNEL_DIR"
    zip -r9 "../$ZIP_NAME" . -x ".git*" "README.md" "*.zip"
  )
  echo "[DONE] Paket flashable AnyKernel3: $(pwd)/$ZIP_NAME"
fi`
    : ''
}
`;
}

export function generatePostFsDataScript(config: KernelConfig): string {
  return `#!/system/bin/sh
# ==============================================================================
# post-fs-data.sh — Advan X1 (MediaTek Helio G100 / MT6789)
# Dipasang melalui KernelSU atau Magisk Module
# ==============================================================================
MODDIR="\${0%/*}"

apply_val() {
  local target="$1"
  local value="$2"
  if [ -w "$target" ]; then
    echo "$value" > "$target" 2>/dev/null
  fi
}

# 1. Manajemen Memori (LPDDR4X 8GB + ZRAM)
apply_val /proc/sys/vm/swappiness "${config.swappiness}"
apply_val /proc/sys/vm/vfs_cache_pressure "${config.vfsCachePressure}"
apply_val /proc/sys/vm/dirty_ratio "${config.dirtyRatio}"
apply_val /proc/sys/vm/dirty_background_ratio "${config.dirtyBackgroundRatio}"

# 2. Jaringan Gaming (TCP ${config.tcpCong.toUpperCase()} + Qdisc ${config.qdisc.toUpperCase()})
if grep -qw "${config.tcpCong}" /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null; then
  apply_val /proc/sys/net/ipv4/tcp_congestion_control "${config.tcpCong}"
fi
apply_val /proc/sys/net/core/default_qdisc "${config.qdisc}"

# 3. I/O Scheduler UFS 2.2 (/sys/block/${config.blockDevice}/queue/scheduler)
BLOCK_SCHED="/sys/block/${config.blockDevice}/queue/scheduler"
if [ -f "$BLOCK_SCHED" ] && grep -qw "${config.ioScheduler}" "$BLOCK_SCHED" 2>/dev/null; then
  apply_val "$BLOCK_SCHED" "${config.ioScheduler}"
fi

# 4. Catatan ZRAM (Algoritma kompresi default: ${config.zramDefaultAlgo})
# Jangan lupa matikan RAM Expansion (+8GB) di Pengaturan Dido OS agar UFS 2.2 awet.
if [ -w /sys/block/zram0/comp_algorithm ]; then
  if grep -qw "${config.zramDefaultAlgo}" /sys/block/zram0/comp_algorithm 2>/dev/null; then
    echo "${config.zramDefaultAlgo}" > /sys/block/zram0/comp_algorithm 2>/dev/null
  fi
fi

# Catatan: Beberapa nilai dapat di-reset oleh init.mt6789.rc saat late-boot.
# File service.sh di modul ini akan menerapkan ulang setelah sys.boot_completed=1.
exit 0
`;
}

export function generateServiceScript(config: KernelConfig): string {
  return `#!/system/bin/sh
# ==============================================================================
# service.sh — Guard pasca-boot untuk Advan X1 (Helio G100 / Dido OS Android 14)
# Dijalankan otomatis setelah sys.boot_completed=1
# ==============================================================================
MODDIR="\${0%/*}"

# Tunggu hingga sistem benar-benar selesai booting
until [ "$(getprop sys.boot_completed)" = "1" ]; do
  sleep 2
done
sleep 5

apply_val() {
  local target="$1"
  local value="$2"
  if [ -w "$target" ]; then
    echo "$value" > "$target" 2>/dev/null
  fi
}

# Terapkan ulang parameter sysctl setelah init.mt6789.rc selesai
apply_val /proc/sys/vm/swappiness "${config.swappiness}"
apply_val /proc/sys/vm/vfs_cache_pressure "${config.vfsCachePressure}"
apply_val /proc/sys/vm/dirty_ratio "${config.dirtyRatio}"
apply_val /proc/sys/vm/dirty_background_ratio "${config.dirtyBackgroundRatio}"

if grep -qw "${config.tcpCong}" /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null; then
  apply_val /proc/sys/net/ipv4/tcp_congestion_control "${config.tcpCong}"
fi
apply_val /proc/sys/net/core/default_qdisc "${config.qdisc}"

BLOCK_SCHED="/sys/block/${config.blockDevice}/queue/scheduler"
if [ -f "$BLOCK_SCHED" ] && grep -qw "${config.ioScheduler}" "$BLOCK_SCHED" 2>/dev/null; then
  apply_val "$BLOCK_SCHED" "${config.ioScheduler}"
fi

${
  config.enforceSchedutil
    ? `# Pertahankan governor schedutil agar EAS + UClamp tetap aktif dan suhu terjaga
for gov in /sys/devices/system/cpu/cpufreq/policy*/scaling_governor; do
  if [ -w "$gov" ] && grep -qw "schedutil" "$(dirname "$gov")/scaling_available_governors" 2>/dev/null; then
    echo "schedutil" > "$gov" 2>/dev/null
  fi
done`
    : '# Penjagaan governor schedutil dinonaktifkan oleh pengguna.'
}

# Set read_ahead_kb seimbang untuk storage UFS 2.2 (128 KB)
apply_val "/sys/block/${config.blockDevice}/queue/read_ahead_kb" "128"
apply_val "/sys/block/${config.blockDevice}/queue/iostats" "0"

# Log verifikasi ringan untuk dicek pengguna
{
  echo "=== Advan X1 Runtime Tweak ($(date)) ==="
  echo "kernel    : $(uname -r)"
  echo "swappiness: $(cat /proc/sys/vm/swappiness 2>/dev/null)"
  echo "vfs_cache : $(cat /proc/sys/vm/vfs_cache_pressure 2>/dev/null)"
  echo "tcp_cong  : $(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)"
  echo "qdisc     : $(cat /proc/sys/net/core/default_qdisc 2>/dev/null)"
  echo "scheduler : $(cat "$BLOCK_SCHED" 2>/dev/null)"
} > "$MODDIR/last_apply.log" 2>/dev/null

exit 0
`;
}

export function generateModuleProp(config: KernelConfig): string {
  return `id=advan_x1_g100_tweak
name=Advan X1 Helio G100 Runtime Tweak
version=v1.0.0
versionCode=100
author=ilfaraketik1
description=Tweak sysctl, TCP ${config.tcpCong.toUpperCase()}+${config.qdisc.toUpperCase()}, ZRAM ${config.zramDefaultAlgo.toUpperCase()}, dan I/O ${config.ioScheduler} untuk Advan X1 (MT6789)
`;
}

export function generateAnyKernelScript(config: KernelConfig): string {
  return `# AnyKernel3 Ramdisk Mod Script
# Target: Advan X1 (MediaTek Helio G100 / MT6789)
properties() { '
kernel.string=Advan X1 Helio G100 ${config.localVersion}
do.devicecheck=0
do.modules=0
do.systemless=1
do.cleanup=1
do.cleanuponabort=0
device.name1=X1
device.name2=AdvanX1
device.name3=advan_x1
supported.versions=
supported.patchlevels=
supported.vendorpatchlevels=
'; }

block=auto;
is_slot_device=1;
ramdisk_compression=auto;

. tools/ak3-core.sh;

# Selalu backup boot.img stock sebelum flashing!
dump_boot;
write_boot;
`;
}

export function generateWorkflowYaml(config: KernelConfig): string {
  const defaultBranch =
    config.sourceBranch === 'linux-5.10.y' ? 'android12-5.10' : config.sourceBranch;
  const defaultSourceUrl =
    config.sourceBranch === 'linux-5.10.y'
      ? 'https://android.googlesource.com/kernel/common'
      : config.customSourceUrl;

  return `name: Build Advan X1 Kernel (All-in-One)

on:
  workflow_dispatch:
    inputs:
      preset:
        description: 'Preset dasar (pilih custom untuk memakai semua opsi di bawah)'
        required: true
        type: choice
        default: 'custom'
        options:
          - daily-gaming
          - esports-120
          - battery
          - minimal-kmi
          - custom
      kernel_source_url:
        description: 'URL Git sumber kernel (ACK atau repo OEM)'
        required: true
        type: string
        default: '${defaultSourceUrl}'
      kernel_branch:
        description: 'Branch kernel (harus cocok dengan adb shell uname -r)'
        required: true
        type: choice
        default: '${defaultBranch}'
        options:
          - android12-5.10
          - android13-5.10
          - android14-5.15
          - linux-5.10.y
      defconfig:
        description: 'Nama defconfig'
        required: true
        type: string
        default: 'gki_defconfig'
      clang_version:
        description: 'Versi AOSP Clang (LLVM=1 LLVM_IAS=1)'
        required: true
        type: choice
        default: '${config.clangVersion}'
        options:
          - '17.0.2'
          - '14.0.7'
          - '19.0.1'
      lto_mode:
        description: '[custom] Mode LTO Clang'
        required: false
        type: choice
        default: '${config.ltoMode}'
        options:
          - full
          - thin
          - 'off'
      timer_hz:
        description: '[custom] Timer Frequency CONFIG_HZ'
        required: false
        type: choice
        default: '${config.timerHz}'
        options:
          - '250'
          - '300'
          - '1000'
      eas_uclamp:
        description: '[custom] Pertahankan EAS + UClamp (schedutil)'
        required: false
        type: boolean
        default: ${config.enableEasUclamp}
      tcp_cong:
        description: '[custom] TCP Congestion Control'
        required: false
        type: choice
        default: '${config.tcpCong}'
        options:
          - bbr
          - cubic
          - westwood
      qdisc:
        description: '[custom] Default Queue Discipline'
        required: false
        type: choice
        default: '${config.qdisc}'
        options:
          - fq
          - fq_codel
          - cake
      zram_algo:
        description: '[custom] Algoritma kompresi ZRAM default'
        required: false
        type: choice
        default: '${config.zramDefaultAlgo}'
        options:
          - lz4
          - zstd
      io_scheduler:
        description: '[custom] I/O Scheduler UFS 2.2 (/sys/block/${config.blockDevice})'
        required: false
        type: choice
        default: '${config.ioScheduler}'
        options:
          - mq-deadline
          - bfq
          - kyber
      swappiness:
        description: 'Runtime vm.swappiness (10-100)'
        required: false
        type: string
        default: '${config.swappiness}'
      vfs_cache_pressure:
        description: 'Runtime vm.vfs_cache_pressure (50-150)'
        required: false
        type: string
        default: '${config.vfsCachePressure}'
      ksu_method:
        description: 'Metode KernelSU'
        required: true
        type: choice
        default: '${config.ksuMethod}'
        options:
          - kprobes
          - manual
          - 'off'
      ksu_fork:
        description: 'Sumber KernelSU'
        required: false
        type: choice
        default: '${config.ksuFork}'
        options:
          - ksu-next
          - ksu-v095
          - sukisu
      localversion:
        description: 'Label LOCALVERSION (contoh: -AdvanX1-G100-GKI)'
        required: false
        type: string
        default: '${config.localVersion}'
      build_jobs:
        description: 'Jumlah thread make (2 disarankan untuk Full LTO di runner gratis)'
        required: false
        type: choice
        default: '2'
        options:
          - auto
          - '4'
          - '2'
          - '1'

jobs:
  build:
    runs-on: ubuntu-22.04
    timeout-minutes: 180
    permissions:
      contents: write
    steps:
      - name: Checkout Advan-x1 config repo
        uses: actions/checkout@v4

      - name: Maximize disk space & add swap (cegah exit code 143 / OOM saat LTO vmlinux.o)
        run: |
          sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc \\
            /opt/hostedtoolcache/CodeQL /usr/share/swift || true
          sudo apt-get clean || true
          FREE_GB=$(df -BG / | awk 'NR==2 {gsub("G","",$4); print $4}')
          echo "[INFO] Sisa ruang disk: \${FREE_GB}G"
          if [ "$FREE_GB" -ge 60 ]; then
            SWAP_GB=24
          elif [ "$FREE_GB" -ge 45 ]; then
            SWAP_GB=16
          elif [ "$FREE_GB" -ge 34 ]; then
            SWAP_GB=12
          else
            SWAP_GB=4
          fi
          SWAP_FILE="/swapfile_kernel"
          sudo swapoff "$SWAP_FILE" 2>/dev/null || true
          sudo rm -f "$SWAP_FILE"
          echo "[INFO] Menambahkan swapfile tambahan \${SWAP_GB}G di $SWAP_FILE untuk LTO vmlinux.o..."
          sudo fallocate -l "\${SWAP_GB}G" "$SWAP_FILE" || sudo dd if=/dev/zero of="$SWAP_FILE" bs=1G count="$SWAP_GB" status=none
          sudo chmod 600 "$SWAP_FILE"
          sudo mkswap "$SWAP_FILE"
          sudo swapon "$SWAP_FILE"
          sudo sysctl -w vm.swappiness=20 || true
          free -h
          swapon --show || true
          df -h

      - name: Install build dependencies & cross-compilers
        run: |
          sudo apt-get update
          sudo apt-get install -y --no-install-recommends \\
            bc binutils-aarch64-linux-gnu binutils-arm-linux-gnueabi \\
            bison build-essential bzip2 ccache cpio curl \\
            device-tree-compiler flex g++ gcc \\
            gcc-aarch64-linux-gnu gcc-arm-linux-gnueabi \\
            git gzip kmod libdw-dev libelf-dev libncurses-dev \\
            libssl-dev lz4 make openssl pahole pkg-config \\
            python-is-python3 python3 rsync swig tar unzip \\
            xz-utils zip zlib1g-dev zstd

      - name: Resolve preset & generate config fragment
        id: cfg
        env:
          IN_PRESET: \${{ inputs.preset }}
          IN_CLANG: \${{ inputs.clang_version }}
          IN_LTO: \${{ inputs.lto_mode }}
          IN_HZ: \${{ inputs.timer_hz }}
          IN_EAS: \${{ inputs.eas_uclamp }}
          IN_TCP: \${{ inputs.tcp_cong }}
          IN_QDISC: \${{ inputs.qdisc }}
          IN_ZRAM: \${{ inputs.zram_algo }}
          IN_IO: \${{ inputs.io_scheduler }}
          IN_SWAPPINESS: \${{ inputs.swappiness }}
          IN_VFS: \${{ inputs.vfs_cache_pressure }}
          IN_KSU_METHOD: \${{ inputs.ksu_method }}
          IN_KSU_FORK: \${{ inputs.ksu_fork }}
          IN_LOCALVER: \${{ inputs.localversion }}
          IN_JOBS: \${{ inputs.build_jobs }}
        run: |
          set -euo pipefail

          case "$IN_CLANG" in
            "14.0.7")
              CLANG_REV="clang-r450784e"
              CLANG_URL="https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/tags/android-13.0.0_r1/clang-r450784e.tar.gz"
              ;;
            "19.0.1")
              CLANG_REV="clang-r536225"
              CLANG_URL="https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/heads/main/clang-r536225.tar.gz"
              ;;
            *)
              CLANG_REV="clang-r487747c"
              CLANG_URL="https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/tags/android-14.0.0_r1/clang-r487747c.tar.gz"
              ;;
          esac

          case "$IN_KSU_FORK" in
            "ksu-v095")
              KSU_URL="https://raw.githubusercontent.com/tiann/KernelSU/main/kernel/setup.sh"
              KSU_REF="v0.9.5"
              ;;
            "sukisu")
              KSU_URL="https://raw.githubusercontent.com/SukiSU-Ultra/SukiSU-Ultra/main/kernel/setup.sh"
              KSU_REF="main"
              ;;
            *)
              KSU_URL="https://raw.githubusercontent.com/rifsxd/KernelSU-Next/next/kernel/setup.sh"
              KSU_REF="next"
              ;;
          esac

          LTO="$IN_LTO"
          HZ_VAL="$IN_HZ"
          EAS="$IN_EAS"
          TCP="$IN_TCP"
          QDISC="$IN_QDISC"
          ZRAM="$IN_ZRAM"
          IO_SCHED="$IN_IO"
          SWAPPINESS="$IN_SWAPPINESS"
          VFS_PRESSURE="$IN_VFS"
          KSU_METHOD="$IN_KSU_METHOD"
          LOCALVER="$IN_LOCALVER"
          INCLUDE_BFQ="true"

          case "$IN_PRESET" in
            "daily-gaming")
              LTO="full"; HZ_VAL="250"; EAS="true"; TCP="bbr"; QDISC="fq"
              ZRAM="lz4"; IO_SCHED="mq-deadline"; SWAPPINESS="60"; VFS_PRESSURE="100"
              LOCALVER="-AdvanX1-DailyGaming"; INCLUDE_BFQ="true"
              ;;
            "esports-120")
              LTO="full"; HZ_VAL="300"; EAS="true"; TCP="bbr"; QDISC="fq"
              ZRAM="lz4"; IO_SCHED="mq-deadline"; SWAPPINESS="45"; VFS_PRESSURE="80"
              LOCALVER="-AdvanX1-Esports120Hz"; INCLUDE_BFQ="true"
              ;;
            "battery")
              LTO="full"; HZ_VAL="250"; EAS="true"; TCP="bbr"; QDISC="fq_codel"
              ZRAM="zstd"; IO_SCHED="bfq"; SWAPPINESS="70"; VFS_PRESSURE="100"
              LOCALVER="-AdvanX1-Battery"; INCLUDE_BFQ="true"
              ;;
            "minimal-kmi")
              LTO="full"; HZ_VAL="250"; EAS="true"; TCP="bbr"; QDISC="fq"
              ZRAM="lz4"; IO_SCHED="mq-deadline"; SWAPPINESS="60"; VFS_PRESSURE="100"
              KSU_METHOD="off"; LOCALVER="-AdvanX1-MinimalKMI"; INCLUDE_BFQ="false"
              ;;
          esac

          FRAGMENT="$(pwd)/kernel/arch/arm64/configs/vendor/advan_x1_active.fragment"
          mkdir -p "$(dirname "$FRAGMENT")"
          {
            echo "# Auto-generated by Build Advan X1 Kernel (All-in-One)"
            echo "# Preset: $IN_PRESET"
            echo "CONFIG_LOCALVERSION=\\"$LOCALVER\\""
            echo "# CONFIG_LOCALVERSION_AUTO is not set"
            echo ""
            if [ "$LTO" = "full" ]; then
              echo "CONFIG_LTO_CLANG=y"
              echo "CONFIG_LTO_CLANG_FULL=y"
              echo "# CONFIG_LTO_CLANG_THIN is not set"
            elif [ "$LTO" = "thin" ]; then
              echo "CONFIG_LTO_CLANG=y"
              echo "CONFIG_LTO_CLANG_THIN=y"
              echo "# CONFIG_LTO_CLANG_FULL is not set"
            else
              echo "# CONFIG_LTO_CLANG_FULL is not set"
              echo "# CONFIG_LTO_CLANG_THIN is not set"
              echo "CONFIG_LTO_NONE=y"
            fi
            echo ""
            echo "CONFIG_HZ_\${HZ_VAL}=y"
            echo "CONFIG_HZ=\${HZ_VAL}"
            echo ""
            if [ "$EAS" = "true" ]; then
              echo "CONFIG_ENERGY_MODEL=y"
              echo "CONFIG_CPU_FREQ_GOV_SCHEDUTIL=y"
              echo "CONFIG_UCLAMP_TASK=y"
              echo "CONFIG_UCLAMP_TASK_GROUP=y"
              echo "CONFIG_UCLAMP_BUCKETS_COUNT=20"
            fi
            echo ""
            echo "CONFIG_TCP_CONG_ADVANCED=y"
            echo "CONFIG_TCP_CONG_BBR=y"
            case "$TCP" in
              "cubic")
                echo "CONFIG_TCP_CONG_CUBIC=y"
                echo "CONFIG_DEFAULT_CUBIC=y"
                echo 'CONFIG_DEFAULT_TCP_CONG="cubic"'
                ;;
              "westwood")
                echo "CONFIG_TCP_CONG_WESTWOOD=y"
                echo "CONFIG_DEFAULT_WESTWOOD=y"
                echo 'CONFIG_DEFAULT_TCP_CONG="westwood"'
                ;;
              *)
                echo "CONFIG_DEFAULT_BBR=y"
                echo 'CONFIG_DEFAULT_TCP_CONG="bbr"'
                ;;
            esac
            echo "CONFIG_NET_SCH_FQ=y"
            [ "$QDISC" = "fq_codel" ] && echo "CONFIG_NET_SCH_FQ_CODEL=y"
            [ "$QDISC" = "cake" ] && echo "CONFIG_NET_SCH_CAKE=y"
            echo ""
            echo "CONFIG_ZRAM=y"
            echo "CONFIG_CRYPTO_LZ4=y"
            echo "CONFIG_LZ4_COMPRESS=y"
            echo "CONFIG_LZ4_DECOMPRESS=y"
            echo "CONFIG_CRYPTO_ZSTD=y"
            echo "CONFIG_ZSTD_COMPRESS=y"
            echo "CONFIG_ZSTD_DECOMPRESS=y"
            if [ "$ZRAM" = "zstd" ]; then
              echo "CONFIG_ZRAM_DEF_COMP_ZSTD=y"
              echo "# CONFIG_ZRAM_DEF_COMP_LZ4 is not set"
              echo 'CONFIG_ZRAM_DEF_COMP="zstd"'
            else
              echo "CONFIG_ZRAM_DEF_COMP_LZ4=y"
              echo "# CONFIG_ZRAM_DEF_COMP_ZSTD is not set"
              echo 'CONFIG_ZRAM_DEF_COMP="lz4"'
            fi
            echo ""
            echo "CONFIG_MQ_IOSCHED_DEADLINE=y"
            [ "$IO_SCHED" = "kyber" ] && echo "CONFIG_MQ_IOSCHED_KYBER=y"
            if [ "$INCLUDE_BFQ" = "true" ] || [ "$IO_SCHED" = "bfq" ]; then
              echo "CONFIG_IOSCHED_BFQ=y"
            else
              echo "# CONFIG_IOSCHED_BFQ is not set"
            fi
            if [ "$KSU_METHOD" != "off" ]; then
              echo ""
              echo "CONFIG_KSU=y"
              if [ "$KSU_METHOD" = "kprobes" ]; then
                echo "CONFIG_KPROBES=y"
                echo "CONFIG_HAVE_KPROBES=y"
                echo "CONFIG_KPROBE_EVENTS=y"
              else
                echo "# CONFIG_KSU_WITH_KPROBES is not set"
              fi
            fi
          } > "$FRAGMENT"

          JOBS="$IN_JOBS"
          [ "$JOBS" = "auto" ] && JOBS="$(nproc --all)"

          echo "fragment=$FRAGMENT" >> "$GITHUB_OUTPUT"
          echo "clang_rev=$CLANG_REV" >> "$GITHUB_OUTPUT"
          echo "clang_url=$CLANG_URL" >> "$GITHUB_OUTPUT"
          echo "ksu_url=$KSU_URL" >> "$GITHUB_OUTPUT"
          echo "ksu_ref=$KSU_REF" >> "$GITHUB_OUTPUT"
          echo "ksu_method=$KSU_METHOD" >> "$GITHUB_OUTPUT"
          echo "localver=$LOCALVER" >> "$GITHUB_OUTPUT"
          echo "jobs=$JOBS" >> "$GITHUB_OUTPUT"
          echo "tcp=$TCP" >> "$GITHUB_OUTPUT"
          echo "qdisc=$QDISC" >> "$GITHUB_OUTPUT"
          echo "zram=$ZRAM" >> "$GITHUB_OUTPUT"
          echo "io_sched=$IO_SCHED" >> "$GITHUB_OUTPUT"
          echo "swappiness=$SWAPPINESS" >> "$GITHUB_OUTPUT"
          echo "vfs_pressure=$VFS_PRESSURE" >> "$GITHUB_OUTPUT"

          cat "$FRAGMENT"

      - name: Download AOSP Clang
        env:
          CLANG_URL: \${{ steps.cfg.outputs.clang_url }}
        run: |
          mkdir -p toolchain/clang
          curl -sSL "$CLANG_URL" | tar -xz -C toolchain/clang
          toolchain/clang/bin/clang --version

      - name: Clone kernel source
        env:
          SRC_URL: \${{ inputs.kernel_source_url }}
          SRC_BRANCH: \${{ inputs.kernel_branch }}
        run: |
          if [ "$SRC_BRANCH" = "linux-5.10.y" ]; then
            echo "::warning::linux-5.10.y dari kernel.org tidak memiliki patch Android GKI/KMI MediaTek dan tidak dapat langsung booting di Advan X1."
          fi
          git clone --depth=1 -b "$SRC_BRANCH" "$SRC_URL" kernel-src

      - name: Optional KernelSU setup
        if: steps.cfg.outputs.ksu_method != 'off'
        env:
          KSU_URL: \${{ steps.cfg.outputs.ksu_url }}
          KSU_REF: \${{ steps.cfg.outputs.ksu_ref }}
        run: |
          cd kernel-src
          curl -LSs "$KSU_URL" | bash -s "$KSU_REF"

      - name: Build kernel Image.gz with LLVM/Clang
        env:
          FRAGMENT_FILE: \${{ steps.cfg.outputs.fragment }}
          LOCALVERSION: \${{ steps.cfg.outputs.localver }}
          DEFCONFIG: \${{ inputs.defconfig }}
          KSU_METHOD: \${{ steps.cfg.outputs.ksu_method }}
          JOBS: \${{ steps.cfg.outputs.jobs }}
        run: |
          export KERNEL_DIR="$(pwd)/kernel-src"
          export OUT_DIR="$(pwd)/out"
          export TOOLCHAIN_DIR="$(pwd)/toolchain/clang"
          bash kernel/build.sh

      - name: Upload build log on failure or cancel
        if: failure() || cancelled()
        uses: actions/upload-artifact@v4
        with:
          name: advan-x1-build-log-\${{ inputs.preset }}-\${{ inputs.kernel_branch }}
          if-no-files-found: ignore
          path: |
            out/build.log
            out/.config
            kernel/arch/arm64/configs/vendor/advan_x1_active.fragment
          retention-days: 7

      - name: Package AnyKernel3 & Runtime Tweak Module
        env:
          PRESET: \${{ inputs.preset }}
          BRANCH: \${{ inputs.kernel_branch }}
          TCP: \${{ steps.cfg.outputs.tcp }}
          QDISC: \${{ steps.cfg.outputs.qdisc }}
          ZRAM: \${{ steps.cfg.outputs.zram }}
          IO_SCHED: \${{ steps.cfg.outputs.io_sched }}
          SWAPPINESS: \${{ steps.cfg.outputs.swappiness }}
          VFS_PRESSURE: \${{ steps.cfg.outputs.vfs_pressure }}
          LOCALVER: \${{ steps.cfg.outputs.localver }}
        run: |
          git clone --depth=1 https://github.com/osm0sis/AnyKernel3.git AnyKernel3
          sed "s|kernel.string=.*|kernel.string=Advan X1 Helio G100 \${LOCALVER}|" kernel/anykernel/anykernel.sh > AnyKernel3/anykernel.sh
          if [ -f out/arch/arm64/boot/Image.gz ]; then
            cp out/arch/arm64/boot/Image.gz AnyKernel3/
          else
            cp out/arch/arm64/boot/Image AnyKernel3/
          fi
          (
            cd AnyKernel3
            zip -r9 "../AdvanX1-\${PRESET}-\${BRANCH}.zip" . -x ".git*" "README.md"
          )

          mkdir -p runtime-mod
          cat > runtime-mod/module.prop <<EOF
          id=advan_x1_g100_tweak
          name=Advan X1 Helio G100 Runtime Tweak (\${PRESET})
          version=v1.0.0
          versionCode=100
          author=ilfaraketik1
          description=sysctl swappiness=\${SWAPPINESS}, vfs=\${VFS_PRESSURE}, TCP \${TCP}+\${QDISC}, ZRAM \${ZRAM}, I/O \${IO_SCHED}
          EOF
          cp kernel/magisk-ksu-module/post-fs-data.sh runtime-mod/post-fs-data.sh
          cp kernel/magisk-ksu-module/service.sh runtime-mod/service.sh
          sed -i \\
            -e "s|swappiness \\"[0-9]*\\"|swappiness \\"\${SWAPPINESS}\\"|g" \\
            -e "s|vfs_cache_pressure \\"[0-9]*\\"|vfs_cache_pressure \\"\${VFS_PRESSURE}\\"|g" \\
            -e "s|\\"bbr\\"|\\"\${TCP}\\"|g" \\
            -e "s|\\"fq\\"|\\"\${QDISC}\\"|g" \\
            -e "s|\\"mq-deadline\\"|\\"\${IO_SCHED}\\"|g" \\
            -e "s|\\"lz4\\"|\\"\${ZRAM}\\"|g" \\
            runtime-mod/post-fs-data.sh runtime-mod/service.sh
          (
            cd runtime-mod
            zip -r9 "../AdvanX1-RuntimeTweak-\${PRESET}.zip" .
          )

          mkdir -p release-assets
          cp "AdvanX1-\${PRESET}-\${BRANCH}.zip" release-assets/
          cp "AdvanX1-RuntimeTweak-\${PRESET}.zip" release-assets/
          [ -f out/arch/arm64/boot/Image.gz ] && cp out/arch/arm64/boot/Image.gz release-assets/
          [ -f out/.config ] && cp out/.config release-assets/kernel.config
          [ -f kernel/arch/arm64/configs/vendor/advan_x1_active.fragment ] && cp kernel/arch/arm64/configs/vendor/advan_x1_active.fragment release-assets/

      - name: Upload AnyKernel3 zip (terpisah)
        uses: actions/upload-artifact@v4
        with:
          name: AnyKernel3-\${{ inputs.preset }}-\${{ inputs.kernel_branch }}
          path: AdvanX1-\${{ inputs.preset }}-\${{ inputs.kernel_branch }}.zip
          retention-days: 14

      - name: Upload Runtime Tweak Module (terpisah)
        uses: actions/upload-artifact@v4
        with:
          name: RuntimeTweak-\${{ inputs.preset }}
          path: AdvanX1-RuntimeTweak-\${{ inputs.preset }}.zip
          retention-days: 14

      - name: Upload Image.gz saja (terpisah)
        uses: actions/upload-artifact@v4
        with:
          name: Image-gz-\${{ inputs.preset }}-\${{ inputs.kernel_branch }}
          if-no-files-found: ignore
          path: out/arch/arm64/boot/Image.gz
          retention-days: 14

      - name: Upload config & fragment (terpisah)
        uses: actions/upload-artifact@v4
        with:
          name: Config-\${{ inputs.preset }}-\${{ inputs.kernel_branch }}
          if-no-files-found: ignore
          path: |
            release-assets/kernel.config
            release-assets/advan_x1_active.fragment
          retention-days: 14

      - name: Publish direct files to GitHub Releases (tanpa wrapper zip)
        uses: softprops/action-gh-release@v2
        with:
          tag_name: build-\${{ github.run_number }}-\${{ inputs.preset }}
          name: Advan X1 \${{ inputs.preset }} (\${{ inputs.kernel_branch }}) #\${{ github.run_number }}
          files: |
            release-assets/*
          fail_on_unmatched_files: false
`;
}

export function generateProfileSwitchScript(profiles: AppProfile[], config: KernelConfig): string {
  const caseBlocks = profiles
    .map(
      (p) => `  "${p.packageName}")
    # ${p.label} (${p.mode.toUpperCase()})
    apply_freq "${p.a76MinMhz * 1000}" "${p.a76MaxMhz * 1000}"
    apply_uclamp "${p.uclampMin}"
    apply_io "${p.ioScheduler}"
    apply_val /proc/sys/vm/swappiness "${p.swappiness}"
    echo "[PROFILE] ${p.label} aktif (A76 ${p.a76MinMhz}-${p.a76MaxMhz} MHz, uclamp ${p.uclampMin}%)"
    ;;`
    )
    .join('\n');

  return `#!/system/bin/sh
# ==============================================================================
# profile_switch.sh — Profil Per-App Gaming untuk Advan X1 (Helio G100)
# Mempertahankan governor schedutil + EAS/UClamp agar suhu tetap stabil.
# Contoh pemakaian: sh profile_switch.sh com.mobile.legends
#                   sh profile_switch.sh default
# ==============================================================================
PKG="\${1:-default}"
BIG_POLICY="/sys/devices/system/cpu/cpufreq/policy6" # 2x Cortex-A76
BLOCK_SCHED="/sys/block/${config.blockDevice}/queue/scheduler"

apply_val() {
  [ -w "$1" ] && echo "$2" > "$1" 2>/dev/null
}

apply_freq() {
  local min_khz="$1"
  local max_khz="$2"
  apply_val "$BIG_POLICY/scaling_min_freq" "$min_khz"
  apply_val "$BIG_POLICY/scaling_max_freq" "$max_khz"
}

apply_uclamp() {
  local pct="$1"
  apply_val /dev/cpuctl/top-app/cpu.uclamp.min "$pct"
}

apply_io() {
  local sched="$1"
  if [ -f "$BLOCK_SCHED" ] && grep -qw "$sched" "$BLOCK_SCHED" 2>/dev/null; then
    apply_val "$BLOCK_SCHED" "$sched"
  fi
}

case "$PKG" in
${caseBlocks}
  "default"|*)
    # Kembali ke profil harian seimbang
    apply_freq "500000" "2200000"
    apply_uclamp "0"
    apply_io "${config.ioScheduler}"
    apply_val /proc/sys/vm/swappiness "${config.swappiness}"
    echo "[PROFILE] Default harian aktif"
    ;;
esac
exit 0
`;
}

export function generateReadme(config: KernelConfig): string {
  return `# Advan X1 Kernel Kit (MediaTek Helio G100 / MT6789)

Paket konfigurasi KMI-safe, skrip kompilasi Clang (\`LLVM=1 LLVM_IAS=1\`), workflow GitHub Actions, dan modul runtime KernelSU/Magisk untuk **Advan X1**.

## Peringatan Penting: \`linux-5.10.y\` vs Android Common Kernel (ACK)

Branch \`linux-5.10.y\` di \`kernel.org\` adalah Linux mainline standar dan **tidak bisa langsung booting** di Advan X1 karena tidak memiliki patch Android GKI 2.0, simbol KMI, binder/vendor hooks, dan ABI MediaTek.

Sebelum mengompilasi, **selalu cek versi kernel asli** di Advan X1 Anda:

\`\`\`bash
adb shell uname -r
adb shell "zcat /proc/config.gz | head -n 40"
\`\`\`

Pilih branch Android Common Kernel (\`https://android.googlesource.com/kernel/common\`) yang cocok dengan hasil \`uname -r\` (misalnya \`android12-5.10\`, \`android13-5.10\`, atau \`android14-5.15\`).

## Isi Paket

- \`kernel/arch/arm64/configs/vendor/advan_x1_gki.fragment\` — Konfigurasi KMI-safe (LTO ${config.ltoMode.toUpperCase()}, HZ ${config.timerHz}, TCP ${config.tcpCong.toUpperCase()} + ${config.qdisc.toUpperCase()}, ZRAM ${config.zramDefaultAlgo.toUpperCase()}, ${config.ioScheduler})
- \`kernel/build.sh\` — Skrip build menggunakan AOSP Clang ${config.clangVersion} (\`LLVM=1 LLVM_IAS=1\`)
- \`.github/workflows/build-kernel.yml\` — Workflow GitHub Actions untuk kompilasi cloud otomatis
- \`kernel/anykernel/anykernel.sh\` — Template packaging AnyKernel3
- \`kernel/magisk-ksu-module/\` — Modul runtime (\`module.prop\`, \`post-fs-data.sh\`, \`service.sh\`, \`profile_switch.sh\`)

## Tips Wajib Advan X1

1. **Matikan RAM Expansion (+8 GB)** di Pengaturan Dido OS agar penyimpanan **UFS 2.2** tidak cepat aus dan latensi baca/tulis saat gaming tetap stabil.
2. **Jangan kunci governor ke \`performance\` permanen.** Gunakan \`schedutil\` + \`CONFIG_UCLAMP_TASK=y\` (sudah diaktifkan di konfigurasi ini).
3. **Backup \`boot.img\` stock** sebelum melakukan flashing agar aman dipulihkan melalui \`fastboot flash boot stock_boot.img\`.
`;
}

const PRESET_LOCAL_VERSION: Record<string, string> = {
  'daily-gaming': '-AdvanX1-DailyGaming',
  'esports-120': '-AdvanX1-Esports120Hz',
  battery: '-AdvanX1-Battery',
  'minimal-kmi': '-AdvanX1-MinimalKMI',
};

export function generateAllFiles(config: KernelConfig, profiles: AppProfile[]): GeneratedFile[] {
  const presetFragmentFiles: GeneratedFile[] = PRESET_CONFIGS.map((preset) => {
    const merged: KernelConfig = {
      ...config,
      ...preset.config,
      localVersion: PRESET_LOCAL_VERSION[preset.id] ?? config.localVersion,
    };
    return {
      id: `fragment-${preset.id}`,
      path: `kernel/arch/arm64/configs/vendor/presets/${preset.id}.fragment`,
      filename: `${preset.id}.fragment`,
      description: `Defconfig fragment preset ${preset.label}.`,
      language: 'kconfig',
      content: generateDefconfigFragment(merged),
    };
  });

  return [
    {
      id: 'defconfig',
      path: 'kernel/arch/arm64/configs/vendor/advan_x1_gki.fragment',
      filename: 'advan_x1_gki.fragment',
      description: 'Fragment konfigurasi GKI KMI-safe untuk Advan X1.',
      language: 'kconfig',
      content: generateDefconfigFragment(config),
    },
    {
      id: 'build',
      path: 'kernel/build.sh',
      filename: 'build.sh',
      description: 'Skrip kompilasi Clang LLVM=1 LLVM_IAS=1 & paket AnyKernel3.',
      language: 'bash',
      content: generateBuildScript(config),
    },
    {
      id: 'workflow',
      path: '.github/workflows/build-kernel.yml',
      filename: 'build-kernel.yml',
      description: 'Satu workflow All-in-One dengan 18 opsi input lengkap (preset + custom).',
      language: 'yaml',
      content: generateWorkflowYaml(config),
    },
    ...presetFragmentFiles,
    {
      id: 'postfs',
      path: 'kernel/magisk-ksu-module/post-fs-data.sh',
      filename: 'post-fs-data.sh',
      description: 'Skrip parameter runtime sysctl, TCP BBR, ZRAM, & I/O scheduler.',
      language: 'bash',
      content: generatePostFsDataScript(config),
    },
    {
      id: 'service',
      path: 'kernel/magisk-ksu-module/service.sh',
      filename: 'service.sh',
      description: 'Penjaga pasca-boot agar tweak tidak tertimpa init.mt6789.rc.',
      language: 'bash',
      content: generateServiceScript(config),
    },
    {
      id: 'profile',
      path: 'kernel/magisk-ksu-module/profile_switch.sh',
      filename: 'profile_switch.sh',
      description: 'Skrip pengalih profil per-app (Cortex-A76 min/max & UClamp).',
      language: 'bash',
      content: generateProfileSwitchScript(profiles, config),
    },
    {
      id: 'moduleprop',
      path: 'kernel/magisk-ksu-module/module.prop',
      filename: 'module.prop',
      description: 'Metadata modul KernelSU / Magisk.',
      language: 'ini',
      content: generateModuleProp(config),
    },
    {
      id: 'anykernel',
      path: 'kernel/anykernel/anykernel.sh',
      filename: 'anykernel.sh',
      description: 'Konfigurasi paket flashable AnyKernel3 untuk MT6789.',
      language: 'bash',
      content: generateAnyKernelScript(config),
    },
    {
      id: 'readme',
      path: 'kernel/README.md',
      filename: 'README.md',
      description: 'Dokumentasi instalasi, cek uname -r, dan tips keselamatan.',
      language: 'markdown',
      content: generateReadme(config),
    },
  ];
}
