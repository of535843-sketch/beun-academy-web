export type DownloadPlatform = 'android' | 'windows';

export type DownloadStatus = 'available' | 'coming_soon' | 'maintenance' | 'unreleased';

export type ReleaseChannel = 'stable' | 'beta' | 'rc' | 'unreleased';

export type SignatureStatus = 'signed' | 'unsigned' | 'unknown';

export interface PlatformDownload {
  platform: DownloadPlatform;
  label: string;
  title: string;
  status: DownloadStatus;
  releaseChannel: ReleaseChannel;
  statusSummary: string;
  note: string;
  version?: string;
  publishedAt?: string;
  fileName?: string;
  fileSizeBytes?: number;
  architecture?: string;
  minimumOs?: string;
  downloadUrl?: string;
  releaseNotesUrl?: string;
  sha256?: string;
  /**
   * Legacy flag retained for compatibility; it never waives the SHA-256 requirement.
   * SHA-256 remains mandatory for every available package.
   */
  checksumWaived?: boolean;
  signatureStatus: SignatureStatus;
}

/**
 * Single source of truth for downloadable packages.
 * Unreleased/coming_soon entries intentionally omit downloadUrl, version,
 * fileSizeBytes, minimumOs, publishedAt, and sha256 until verified artifacts exist.
 */
export const downloads: Record<DownloadPlatform, PlatformDownload> = {
  android: {
    platform: 'android',
    label: 'Android',
    title: 'Android Uygulaması',
    status: 'unreleased',
    releaseChannel: 'unreleased',
    statusSummary: 'Henüz yayımlanmadı',
    note: 'Doğrulanmış ve imzalı Android APK paketi ile gerçek dosyadan hesaplanan SHA-256 doğrulama özeti proje sahibi tarafından onaylandığında indirme bağlantısı bu alanda etkinleştirilecektir.',
    checksumWaived: false,
    signatureStatus: 'unknown',
  },
  windows: {
    platform: 'windows',
    label: 'Windows',
    title: 'Windows Masaüstü',
    status: 'coming_soon',
    releaseChannel: 'unreleased',
    statusSummary: 'Yakında',
    note: 'Windows (EXE/Installer) sürümü henüz yayımlanmadı. Gerçek ve test edilmiş bir Windows kurulum paketi hazırlandığında aynı doğrulama kurallarıyla burada sunulacaktır. Android APK dosyası hiçbir zaman Windows paketi olarak sunulmaz.',
    checksumWaived: false,
    signatureStatus: 'unknown',
  },
};

export const DOWNLOAD_LIST: readonly PlatformDownload[] = [downloads.android, downloads.windows];
