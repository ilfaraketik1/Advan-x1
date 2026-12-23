# AnyKernel3 Ramdisk Mod Script
# Target: Advan X1 (MediaTek Helio G100 / MT6789)
properties() { '
kernel.string=Advan X1 Helio G100 -AdvanX1-G100-GKI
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

dump_boot;
write_boot;
