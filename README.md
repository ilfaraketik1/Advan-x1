# Advan-x1 — Kernel Kit & Konfigurator GKI 5.10

Studio konfigurasi interaktif (web app) sekaligus paket file siap kompilasi untuk **Advan X1 (MediaTek Helio G100 / MT6789, 8 GB LPDDR4X, 128 GB UFS 2.2, 120 Hz, Dido OS Android 14)**.

## Catatan Penting: `linux-5.10.y` vs Android Common Kernel (ACK)

Branch `linux-5.10.y` di `kernel.org` adalah Linux mainline standar tanpa patch Android GKI 2.0, KMI symbol list, dan vendor hook MediaTek, sehingga **tidak bisa langsung booting di Advan X1**. Gunakan branch Android Common Kernel (`android12-5.10`, `android13-5.10`, atau `android14-5.15`) yang cocok dengan hasil `adb shell uname -r` perangkat Anda.

## Isi Repositori

- `kernel/arch/arm64/configs/vendor/advan_x1_gki.fragment` — Konfigurasi KMI-safe (`CONFIG_LTO_CLANG_FULL=y`, `CONFIG_HZ=250`, TCP BBR + FQ, ZRAM LZ4/ZSTD, `mq-deadline` & `bfq`, EAS + `CONFIG_UCLAMP_TASK=y`, KernelSU Kprobes).
- `kernel/build.sh` — Skrip kompilasi menggunakan AOSP Clang 17.0.2 (`LLVM=1 LLVM_IAS=1`).
- `kernel/anykernel/anykernel.sh` — Template paket flashable AnyKernel3.
- `kernel/magisk-ksu-module/` — Modul runtime KernelSU/Magisk (`module.prop`, `post-fs-data.sh`, `service.sh`).
- `.github/workflows/build-kernel.yml` — **1 Workflow All-in-One** dengan 18 opsi input (`preset`, URL/branch kernel, Clang version, LTO, HZ, EAS/UClamp, TCP, qdisc, ZRAM, I/O scheduler, swappiness, vfs_cache_pressure, KernelSU method & fork, localversion, build jobs) + otomatis membuat zip AnyKernel3 & modul runtime tweak.
- `kernel/arch/arm64/configs/vendor/presets/` — Fragment konfigurasi referensi tiap preset.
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