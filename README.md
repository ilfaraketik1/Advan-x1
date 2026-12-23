# Advan-x1 — Kernel Kit & Konfigurator GKI 5.10

Studio konfigurasi interaktif (web app) sekaligus paket file siap kompilasi untuk **Advan X1 (MediaTek Helio G100 / MT6789, 8 GB LPDDR4X, 128 GB UFS 2.2, 120 Hz, Dido OS Android 14)**.

## Catatan Penting: `linux-5.10.y` vs Android Common Kernel (ACK)

Branch `linux-5.10.y` di `kernel.org` adalah Linux mainline standar tanpa patch Android GKI 2.0, KMI symbol list, dan vendor hook MediaTek, sehingga **tidak bisa langsung booting di Advan X1**. Gunakan branch Android Common Kernel (`android12-5.10`, `android13-5.10`, atau `android14-5.15`) yang cocok dengan hasil `adb shell uname -r` perangkat Anda.

## Isi Repositori

- `kernel/arch/arm64/configs/vendor/advan_x1_gki.fragment` — Konfigurasi KMI-safe (`CONFIG_LTO_CLANG_FULL=y`, `CONFIG_HZ=250`, TCP BBR + FQ, ZRAM LZ4/ZSTD, `mq-deadline` & `bfq`, EAS + `CONFIG_UCLAMP_TASK=y`, KernelSU Kprobes).
- `kernel/build.sh` — Skrip kompilasi menggunakan AOSP Clang 17.0.2 (`LLVM=1 LLVM_IAS=1`).
- `kernel/anykernel/anykernel.sh` — Template paket flashable AnyKernel3.
- `kernel/magisk-ksu-module/` — Modul runtime KernelSU/Magisk (`module.prop`, `post-fs-data.sh`, `service.sh`).
- `.github/workflows/build-kernel.yml` — Workflow utama dengan pilihan dropdown preset (`daily-gaming`, `esports-120`, `battery`, `minimal-kmi`, `custom`).
- `.github/workflows/build-daily-gaming.yml` — Workflow khusus preset **Daily + Gaming** (HZ 250, ZRAM LZ4, BBR + FQ, `mq-deadline`, KernelSU Kprobes).
- `.github/workflows/build-esports-120hz.yml` — Workflow khusus preset **Esports 120Hz** (HZ 300, ZRAM LZ4, BBR + FQ, `mq-deadline`, KernelSU Kprobes).
- `.github/workflows/build-battery-saver.yml` — Workflow khusus preset **Hemat Baterai** (HZ 250, ZRAM ZSTD, BBR + `fq_codel`, BFQ, KernelSU Kprobes).
- `.github/workflows/build-minimal-kmi.yml` — Workflow khusus preset **Minimal KMI-Safe** (HZ 250, ZRAM LZ4, `mq-deadline`, tanpa KernelSU & tanpa BFQ).
- `kernel/arch/arm64/configs/vendor/presets/` — Fragment konfigurasi terpisah untuk tiap preset.
- `src/` — Aplikasi web konfigurator **Advan X1 Kernel Kit** (unduh paket ZIP kustom, audit KMI, editor profil per-app gaming).

## Menjalankan Konfigurator Lokal

```bash
npm install
npm run dev
```

## Menjalankan Build Kernel di GitHub Actions

1. Cek versi kernel perangkat dengan `adb shell uname -r`.
2. Buka tab **Actions** → **Build Advan X1 Kernel (GKI)** → **Run workflow**.
3. Isi `kernel_branch` sesuai versi kernel Advan X1 Anda.
4. Matikan fitur **RAM Expansion (+8 GB)** di Pengaturan Dido OS dan selalu backup `stock_boot.img` sebelum flashing.