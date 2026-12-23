export type SourceBranch =
  | 'android12-5.10'
  | 'android13-5.10'
  | 'android14-5.15'
  | 'linux-5.10.y';

export type ClangVersion = '14.0.7' | '17.0.2' | '19.0.1';
export type LtoMode = 'full' | 'thin' | 'off';
export type TimerHz = 250 | 300 | 1000;
export type TcpCong = 'bbr' | 'cubic' | 'westwood';
export type Qdisc = 'fq' | 'fq_codel' | 'cake';
export type ZramAlgo = 'lz4' | 'zstd';
export type IoScheduler = 'mq-deadline' | 'bfq' | 'kyber';
export type KsuMethod = 'off' | 'kprobes' | 'manual';
export type KsuFork = 'ksu-next' | 'ksu-v095' | 'sukisu';

export interface KernelConfig {
  localVersion: string;
  sourceBranch: SourceBranch;
  customSourceUrl: string;
  clangVersion: ClangVersion;
  ltoMode: LtoMode;
  timerHz: TimerHz;
  enableEasUclamp: boolean;
  tcpCong: TcpCong;
  qdisc: Qdisc;
  zramEnabled: boolean;
  zramDefaultAlgo: ZramAlgo;
  zstdSupport: boolean;
  ioScheduler: IoScheduler;
  enableBfq: boolean;
  swappiness: number;
  vfsCachePressure: number;
  dirtyRatio: number;
  dirtyBackgroundRatio: number;
  blockDevice: string;
  ksuMethod: KsuMethod;
  ksuFork: KsuFork;
  enableAnyKernel3: boolean;
  disableVirtualRamHint: boolean;
  enforceSchedutil: boolean;
}

export interface AppProfile {
  id: string;
  packageName: string;
  label: string;
  mode: 'esports' | 'balanced' | 'battery';
  a76MinMhz: number;
  a76MaxMhz: number;
  uclampMin: number;
  ioScheduler: IoScheduler;
  swappiness: number;
}

export interface SavedPreset {
  id: string;
  name: string;
  updatedAt: string;
  config: KernelConfig;
}

export interface AuditItem {
  level: 'ok' | 'warn' | 'risk';
  title: string;
  detail: string;
  category: string;
}

export interface GeneratedFile {
  id: string;
  path: string;
  filename: string;
  description: string;
  language: 'kconfig' | 'bash' | 'yaml' | 'markdown' | 'ini';
  content: string;
}

export const DEFAULT_CONFIG: KernelConfig = {
  localVersion: '-AdvanX1-G100-GKI',
  sourceBranch: 'android12-5.10',
  customSourceUrl: 'https://android.googlesource.com/kernel/common',
  clangVersion: '17.0.2',
  ltoMode: 'full',
  timerHz: 250,
  enableEasUclamp: true,
  tcpCong: 'bbr',
  qdisc: 'fq',
  zramEnabled: true,
  zramDefaultAlgo: 'lz4',
  zstdSupport: true,
  ioScheduler: 'mq-deadline',
  enableBfq: true,
  swappiness: 60,
  vfsCachePressure: 100,
  dirtyRatio: 20,
  dirtyBackgroundRatio: 10,
  blockDevice: 'sda',
  ksuMethod: 'kprobes',
  ksuFork: 'ksu-next',
  enableAnyKernel3: true,
  disableVirtualRamHint: true,
  enforceSchedutil: true,
};

export const PRESET_CONFIGS: {
  id: string;
  label: string;
  summary: string;
  config: Partial<KernelConfig>;
}[] = [
  {
    id: 'daily-gaming',
    label: 'Daily + Gaming',
    summary: 'LTO Full, HZ 250, BBR + FQ, ZRAM LZ4/ZSTD, mq-deadline, KSU Kprobes.',
    config: {
      ltoMode: 'full',
      timerHz: 250,
      enableEasUclamp: true,
      tcpCong: 'bbr',
      qdisc: 'fq',
      zramEnabled: true,
      zramDefaultAlgo: 'lz4',
      zstdSupport: true,
      ioScheduler: 'mq-deadline',
      enableBfq: true,
      swappiness: 60,
      vfsCachePressure: 100,
      ksuMethod: 'kprobes',
      enforceSchedutil: true,
    },
  },
  {
    id: 'esports-120',
    label: 'Esports 120Hz',
    summary: 'Fokus frame pacing rendah latensi: LZ4 cepat, swappiness 45, BBR + FQ.',
    config: {
      ltoMode: 'full',
      timerHz: 300,
      enableEasUclamp: true,
      tcpCong: 'bbr',
      qdisc: 'fq',
      zramEnabled: true,
      zramDefaultAlgo: 'lz4',
      zstdSupport: true,
      ioScheduler: 'mq-deadline',
      enableBfq: true,
      swappiness: 45,
      vfsCachePressure: 80,
      ksuMethod: 'kprobes',
      enforceSchedutil: true,
    },
  },
  {
    id: 'battery',
    label: 'Hemat Baterai',
    summary: 'ZSTD rasio tinggi untuk multitasking, BFQ ringan, HZ 250, swappiness 70.',
    config: {
      ltoMode: 'full',
      timerHz: 250,
      enableEasUclamp: true,
      tcpCong: 'bbr',
      qdisc: 'fq_codel',
      zramEnabled: true,
      zramDefaultAlgo: 'zstd',
      zstdSupport: true,
      ioScheduler: 'bfq',
      enableBfq: true,
      swappiness: 70,
      vfsCachePressure: 100,
      ksuMethod: 'kprobes',
      enforceSchedutil: true,
    },
  },
  {
    id: 'minimal-kmi',
    label: 'Minimal KMI-Safe',
    summary: 'Konfigurasi paling konservatif untuk uji boot pertama tanpa KernelSU.',
    config: {
      ltoMode: 'full',
      timerHz: 250,
      enableEasUclamp: true,
      tcpCong: 'bbr',
      qdisc: 'fq',
      zramEnabled: true,
      zramDefaultAlgo: 'lz4',
      zstdSupport: true,
      ioScheduler: 'mq-deadline',
      enableBfq: false,
      swappiness: 60,
      vfsCachePressure: 100,
      ksuMethod: 'off',
      enforceSchedutil: true,
    },
  },
];

export const DEFAULT_APP_PROFILES: AppProfile[] = [
  {
    id: 'mlbb',
    packageName: 'com.mobile.legends',
    label: 'Mobile Legends: Bang Bang',
    mode: 'esports',
    a76MinMhz: 1400,
    a76MaxMhz: 2200,
    uclampMin: 40,
    ioScheduler: 'mq-deadline',
    swappiness: 45,
  },
  {
    id: 'pubgm',
    packageName: 'com.tencent.ig',
    label: 'PUBG Mobile',
    mode: 'esports',
    a76MinMhz: 1500,
    a76MaxMhz: 2200,
    uclampMin: 50,
    ioScheduler: 'mq-deadline',
    swappiness: 40,
  },
  {
    id: 'genshin',
    packageName: 'com.miHoYo.GenshinImpact',
    label: 'Genshin Impact',
    mode: 'balanced',
    a76MinMhz: 1200,
    a76MaxMhz: 2000,
    uclampMin: 35,
    ioScheduler: 'mq-deadline',
    swappiness: 50,
  },
  {
    id: 'ff',
    packageName: 'com.dts.freefireth',
    label: 'Free Fire',
    mode: 'esports',
    a76MinMhz: 1200,
    a76MaxMhz: 2200,
    uclampMin: 35,
    ioScheduler: 'mq-deadline',
    swappiness: 50,
  },
  {
    id: 'codm',
    packageName: 'com.garena.game.codm',
    label: 'Call of Duty: Mobile',
    mode: 'esports',
    a76MinMhz: 1400,
    a76MaxMhz: 2200,
    uclampMin: 45,
    ioScheduler: 'mq-deadline',
    swappiness: 45,
  },
];

export const ADVAN_X1_SPECS = [
  { label: 'Chipset', value: 'MediaTek Helio G100 (MT6789, 6 nm)' },
  { label: 'Konfigurasi CPU', value: '2x Cortex-A76 (2.2 GHz) + 6x Cortex-A55 (2.0 GHz)' },
  { label: 'GPU', value: 'Arm Mali-G57 MC2' },
  { label: 'Memori (RAM)', value: '8 GB LPDDR4X (+8 GB Virtual RAM di Dido OS — matikan untuk gaming)' },
  { label: 'Penyimpanan', value: '128 GB UFS 2.2 (/dev/block/sda)' },
  { label: 'Layar', value: '6.78" FHD+ (1080 × 2460) IPS LCD, 120 Hz' },
  { label: 'Baterai & Pengisian', value: '5000 mAh, 18 W' },
  { label: 'Sistem Operasi', value: 'Dido OS berbasis Android 14' },
];
