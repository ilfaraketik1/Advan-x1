#!/system/bin/sh
# post-fs-data.sh — Advan X1 (MediaTek Helio G100 / MT6789)
apply_val() {
  [ -w "$1" ] && echo "$2" > "$1" 2>/dev/null
}

apply_val /proc/sys/vm/swappiness "60"
apply_val /proc/sys/vm/vfs_cache_pressure "100"
apply_val /proc/sys/vm/dirty_ratio "20"
apply_val /proc/sys/vm/dirty_background_ratio "10"

if grep -qw "bbr" /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null; then
  apply_val /proc/sys/net/ipv4/tcp_congestion_control "bbr"
fi
apply_val /proc/sys/net/core/default_qdisc "fq"

if [ -f /sys/block/sda/queue/scheduler ] && grep -qw "mq-deadline" /sys/block/sda/queue/scheduler 2>/dev/null; then
  apply_val /sys/block/sda/queue/scheduler "mq-deadline"
fi

if [ -w /sys/block/zram0/comp_algorithm ] && grep -qw "lz4" /sys/block/zram0/comp_algorithm 2>/dev/null; then
  echo "lz4" > /sys/block/zram0/comp_algorithm 2>/dev/null
fi
exit 0
