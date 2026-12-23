#!/usr/bin/env bash
# ==============================================================================
# Build Script Kernel Advan X1 (MediaTek Helio G100 / MT6789)
# Target Branch : android12-5.10 (verifikasi dengan `adb shell uname -r`)
# Compiler      : AOSP Clang 17.0.2 (clang-r487747c)
# ==============================================================================
set -euo pipefail

KERNEL_DIR="${KERNEL_DIR:-$(pwd)/kernel-src}"
OUT_DIR="${OUT_DIR:-$(pwd)/out}"
FRAGMENT_FILE="${FRAGMENT_FILE:-$(pwd)/kernel/arch/arm64/configs/vendor/advan_x1_gki.fragment}"
TOOLCHAIN_DIR="${TOOLCHAIN_DIR:-$(pwd)/toolchain/clang-r487747c}"
ANYKERNEL_DIR="${ANYKERNEL_DIR:-$(pwd)/AnyKernel3}"

ARCH=arm64
SUBARCH=arm64
JOBS="${JOBS:-$(nproc --all)}"
DEFCONFIG="${DEFCONFIG:-gki_defconfig}"
LOCALVERSION="${LOCALVERSION:--AdvanX1-G100-GKI}"
KSU_METHOD="${KSU_METHOD:-kprobes}"

if [ ! -d "$KERNEL_DIR" ]; then
  echo "[INFO] Direktori sumber kernel belum ada di $KERNEL_DIR"
  echo "[INFO] Clone Android Common Kernel (ACK) yang sesuai dengan 'uname -r' Advan X1:"
  echo "  git clone --depth=1 -b android12-5.10 https://android.googlesource.com/kernel/common kernel-src"
  exit 1
fi

if [ ! -x "$TOOLCHAIN_DIR/bin/clang" ]; then
  echo "[INFO] Mengunduh AOSP Clang 17.0.2 (clang-r487747c)..."
  mkdir -p "$TOOLCHAIN_DIR"
  curl -sSL "https://android.googlesource.com/platform/prebuilts/clang/host/linux-x86/+archive/refs/tags/android-14.0.0_r1/clang-r487747c.tar.gz" | tar -xz -C "$TOOLCHAIN_DIR"
fi

export PATH="$TOOLCHAIN_DIR/bin:$PATH"
echo "[INFO] Clang version: $(clang --version | head -n1)"

if [ "$KSU_METHOD" != "off" ] && [ ! -d "$KERNEL_DIR/KernelSU" ] && [ ! -d "$KERNEL_DIR/drivers/kernelsu" ]; then
  echo "[INFO] Menambahkan KernelSU-Next (ref: next)..."
  (
    cd "$KERNEL_DIR"
    curl -LSs "https://raw.githubusercontent.com/rifsxd/KernelSU-Next/next/kernel/setup.sh" | bash -s next
  )
fi

if [ -f "$FRAGMENT_FILE" ]; then
  mkdir -p "$KERNEL_DIR/arch/arm64/configs/vendor"
  cp "$FRAGMENT_FILE" "$KERNEL_DIR/arch/arm64/configs/vendor/advan_x1_gki.fragment"
fi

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
  echo "[INFO] 60 baris terakhir dari log:"
  tail -n 60 "$BUILD_LOG" || true
  echo "=================================================================="
}

echo "[STEP 1/3] Membuat defconfig ($DEFCONFIG)..."
if ! make "${MAKE_ARGS[@]}" "$DEFCONFIG" 2>&1 | tee -a "$BUILD_LOG"; then
  print_error_summary
  exit 1
fi

if [ -f "$KERNEL_DIR/arch/arm64/configs/vendor/advan_x1_gki.fragment" ]; then
  echo "[STEP 2/3] Menggabungkan fragment Advan X1..."
  if ! (
    cd "$KERNEL_DIR"
    scripts/kconfig/merge_config.sh -m -O "$OUT_DIR" \
      "$OUT_DIR/.config" \
      arch/arm64/configs/vendor/advan_x1_gki.fragment
  ) 2>&1 | tee -a "$BUILD_LOG"; then
    print_error_summary
    exit 1
  fi

  # Hindari build stop karena warning compiler baru (Clang 17 di kernel 5.10)
  if [ -x "$KERNEL_DIR/scripts/config" ]; then
    "$KERNEL_DIR/scripts/config" --file "$OUT_DIR/.config" --disable WERROR || true
  fi

  if ! make "${MAKE_ARGS[@]}" olddefconfig 2>&1 | tee -a "$BUILD_LOG"; then
    print_error_summary
    exit 1
  fi
fi

echo "[INFO] Verifikasi parameter inti:"
grep -E 'CONFIG_(LTO_CLANG|HZ=|UCLAMP_TASK|TCP_CONG_BBR|DEFAULT_TCP_CONG|ZRAM|MQ_IOSCHED_DEADLINE|IOSCHED_BFQ|KSU|KPROBES)=' "$OUT_DIR/.config" || true

echo "[INFO] Status memori & disk sebelum kompilasi:"
free -h || true
df -h / || true

echo "[STEP 3/3] Kompilasi Image.gz (Helio G100 / arm64) dengan -j$JOBS..."
set +e
make "${MAKE_ARGS[@]}" Image.gz 2>&1 | tee -a "$BUILD_LOG"
BUILD_RC="${PIPESTATUS[0]}"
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
[ -f "$ARTIFACT_IMG" ] || ARTIFACT_IMG="$OUT_DIR/arch/arm64/boot/Image"
echo "[DONE] Kernel berhasil dikompilasi: $ARTIFACT_IMG"
ls -lh "$ARTIFACT_IMG"

if [ -d "$ANYKERNEL_DIR" ]; then
  cp "$ARTIFACT_IMG" "$ANYKERNEL_DIR/"
  [ -f "$(pwd)/kernel/anykernel/anykernel.sh" ] && cp "$(pwd)/kernel/anykernel/anykernel.sh" "$ANYKERNEL_DIR/anykernel.sh"
  ZIP_NAME="AdvanX1-HelioG100-$(date +%Y%m%d-%H%M).zip"
  (
    cd "$ANYKERNEL_DIR"
    zip -r9 "../$ZIP_NAME" . -x ".git*" "README.md" "*.zip"
  )
  echo "[DONE] Paket flashable AnyKernel3: $(pwd)/$ZIP_NAME"
fi
