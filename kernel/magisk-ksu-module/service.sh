#!/system/bin/sh
# service.sh — Guard pasca-boot untuk Advan X1 (Helio G100 / Dido OS Android 14)
MODDIR="${0%/*}"
until [ "$(getprop sys.boot_completed)" = "1" ]; do sleep 2; done
sleep 5

apply_val() {
  [ -w "$1" ] && echo "$2" > "$1" 2>/dev/null
}

apply_val /proc/sys/vm/swappiness "60"
apply_val /proc/sys/vm/vfs_cache_pressure "100"
if grep -qw "bbr" /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null; then
  apply_val /proc/sys/net/ipv4/tcp_congestion_control "bbr"
fi
apply_val /proc/sys/net/core/default_qdisc "fq"
if [ -f /sys/block/sda/queue/scheduler ] && grep -qw "mq-deadline" /sys/block/sda/queue/scheduler 2>/dev/null; then
  apply_val /sys/block/sda/queue/scheduler "mq-deadline"
fi
for gov in /sys/devices/system/cpu/cpufreq/policy*/scaling_governor; do
  if [ -w "$gov" ] && grep -qw "schedutil" "$(dirname "$gov")/scaling_available_governors" 2>/dev/null; then
    echo "schedutil" > "$gov" 2>/dev/null
  fi
done
apply_val /sys/block/sda/queue/read_ahead_kb "128"
apply_val /sys/block/sda/queue/iostats "0"
exit 0
