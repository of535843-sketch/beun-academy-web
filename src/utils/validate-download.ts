import { z } from 'zod';
import { type DownloadPlatform, type PlatformDownload } from '../data/downloads';
import { RELEASE_HOSTS_ALLOWLIST } from '../data/site';
import { isValidIsoDate } from './format-date';

export const ALLOWED_RELEASE_HOSTS: readonly string[] = RELEASE_HOSTS_ALLOWLIST;

const SHA256_REGEX = /^[a-f0-9]{64}$/i;

const PLATFORM_EXTENSIONS: Record<
  DownloadPlatform,
  { required: readonly string[]; forbidden: readonly string[] }
> = {
  android: {
    required: ['.apk'],
    forbidden: ['.exe', '.msi', '.msix', '.dmg', '.pkg', '.appimage'],
  },
  windows: {
    required: ['.exe', '.msi', '.msix'],
    forbidden: ['.apk', '.aab', '.ipa', '.dmg'],
  },
};

export const platformDownloadSchema = z.object({
  platform: z.enum(['android', 'windows']),
  label: z.string().trim().min(1),
  title: z.string().trim().min(1),
  status: z.enum(['available', 'coming_soon', 'maintenance', 'unreleased']),
  releaseChannel: z.enum(['stable', 'beta', 'rc', 'unreleased']),
  statusSummary: z.string().trim().min(1),
  note: z.string().trim().min(1),
  version: z.string().trim().min(1).optional(),
  publishedAt: z.string().trim().optional(),
  fileName: z.string().trim().min(1).optional(),
  fileSizeBytes: z.number().int().positive().finite().optional(),
  architecture: z.string().trim().min(1).optional(),
  minimumOs: z.string().trim().min(1).optional(),
  downloadUrl: z.string().trim().min(1).optional(),
  releaseNotesUrl: z.string().trim().min(1).optional(),
  sha256: z.string().trim().optional(),
  checksumWaived: z.boolean().optional(),
  signatureStatus: z.enum(['signed', 'unsigned', 'unknown']),
});

export interface UrlValidationResult {
  valid: boolean;
  reason?: string;
}

export interface DownloadValidationOptions {
  allowedHosts?: readonly string[];
  /** When true (default), isDownloadActive rejects non-stable channels (beta/rc/unreleased). */
  requireStable?: boolean;
}

export interface DownloadValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  data?: PlatformDownload;
}

export function isValidSha256(value: string | null | undefined): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  return SHA256_REGEX.test(value.trim());
}

/**
 * Validates that a release URL uses HTTPS, belongs to the exact host allowlist,
 * contains no credentials, and carries no query/tracking parameters.
 */
export function validateReleaseUrl(
  rawUrl: string | null | undefined,
  allowedHosts: readonly string[] = ALLOWED_RELEASE_HOSTS,
): UrlValidationResult {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'URL boş veya geçersiz.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'URL sözdizimi geçersiz.' };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: `Yalnızca HTTPS protokolüne izin verilir (alınan: ${parsed.protocol}).`,
    };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'URL içinde kullanıcı adı veya şifre bulunamaz.' };
  }

  if (parsed.search.length > 0) {
    return {
      valid: false,
      reason: 'İndirme bağlantısında sorgu veya takip parametresi bulunmamalıdır.',
    };
  }

  const normalizedHost = parsed.hostname.toLowerCase();
  const normalizedAllowlist = allowedHosts.map((host) => host.toLowerCase());
  if (!normalizedAllowlist.includes(normalizedHost)) {
    return {
      valid: false,
      reason: `İzin verilmeyen release host: ${normalizedHost}.`,
    };
  }

  return { valid: true };
}

function getFileExtension(input: string): string | null {
  const cleaned = input.trim().toLowerCase();
  const lastSlash = cleaned.lastIndexOf('/');
  const baseName = lastSlash >= 0 ? cleaned.slice(lastSlash + 1) : cleaned;
  const dotIndex = baseName.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === baseName.length - 1) {
    return null;
  }
  return baseName.slice(dotIndex);
}

function checkPlatformExtension(
  platform: DownloadPlatform,
  targetLabel: string,
  value: string,
  requireExpected: boolean,
): string | null {
  const ext = getFileExtension(value);
  const rules = PLATFORM_EXTENSIONS[platform];

  if (ext && rules.forbidden.includes(ext)) {
    return `${platform} paketi için uyumsuz dosya uzantısı (${ext}) algılandı (${targetLabel}).`;
  }

  if (requireExpected && (!ext || !rules.required.includes(ext))) {
    return `${platform} paketi için beklenen uzantı (${rules.required.join(', ')}) bulunamadı (${targetLabel}).`;
  }

  return null;
}

/**
 * Validates a PlatformDownload record against Master Prompt §10 and ADR-003.
 */
export function validateDownload(
  input: unknown,
  options: DownloadValidationOptions = {},
): DownloadValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const allowedHosts = options.allowedHosts ?? ALLOWED_RELEASE_HOSTS;

  const parsedResult = platformDownloadSchema.safeParse(input);
  if (!parsedResult.success) {
    for (const issue of parsedResult.error.issues) {
      const path = issue.path.join('.') || 'root';
      errors.push(`${path}: ${issue.message}`);
    }
    return { valid: false, errors, warnings };
  }

  const data: PlatformDownload = parsedResult.data;
  const isAvailable = data.status === 'available';

  if (data.publishedAt && !isValidIsoDate(data.publishedAt)) {
    errors.push('publishedAt geçerli bir ISO YYYY-MM-DD tarihi olmalıdır.');
  }

  if (data.releaseNotesUrl) {
    const notesCheck = validateReleaseUrl(data.releaseNotesUrl, allowedHosts);
    if (!notesCheck.valid) {
      errors.push(`releaseNotesUrl geçersiz: ${notesCheck.reason}`);
    }
  }

  if (data.fileName) {
    const extErr = checkPlatformExtension(data.platform, 'fileName', data.fileName, isAvailable);
    if (extErr) {
      errors.push(extErr);
    }
  }

  if (!isAvailable) {
    if (data.downloadUrl) {
      errors.push(`status "${data.status}" durumundayken aktif downloadUrl tanımlanamaz.`);
    }
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      data,
    };
  }

  // status === 'available' checks
  if (data.signatureStatus !== 'signed') {
    errors.push('available durumunda imzalı paket beyanı zorunludur.');
  }
  if (!data.version) {
    errors.push('available durumunda version zorunludur.');
  }

  if (!data.publishedAt) {
    errors.push('available durumunda publishedAt (YYYY-MM-DD) zorunludur.');
  }

  if (!data.fileName) {
    errors.push('available durumunda fileName zorunludur.');
  }

  if (typeof data.fileSizeBytes !== 'number' || data.fileSizeBytes <= 0) {
    errors.push('available durumunda pozitif fileSizeBytes zorunludur.');
  }

  if (!data.downloadUrl) {
    errors.push('available durumunda downloadUrl zorunludur.');
  } else {
    const urlCheck = validateReleaseUrl(data.downloadUrl, allowedHosts);
    if (!urlCheck.valid) {
      errors.push(`downloadUrl geçersiz: ${urlCheck.reason}`);
    } else {
      const parsedUrl = new URL(data.downloadUrl);
      const urlExtErr = checkPlatformExtension(
        data.platform,
        'downloadUrl',
        parsedUrl.pathname,
        true,
      );
      if (urlExtErr) {
        errors.push(urlExtErr);
      }
    }
  }

  if (data.releaseChannel === 'unreleased') {
    errors.push('available durumunda releaseChannel "unreleased" olamaz.');
  } else if (data.releaseChannel !== 'stable') {
    warnings.push(
      `releaseChannel "${data.releaseChannel}" kararlı sürüm değildir; varsayılan indirme olarak gösterilmemelidir.`,
    );
  }

  if (data.sha256) {
    if (!isValidSha256(data.sha256)) {
      errors.push('sha256 değeri 64 karakter hexadecimal formatında olmalıdır.');
    }
  } else {
    errors.push('available durumunda geçerli 64 karakter SHA-256 zorunludur.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    data,
  };
}

/**
 * Returns true strictly when a package is available, passes all schema/security rules,
 * and (unless requireStable is explicitly false) belongs to the `stable` channel.
 */
export function isDownloadActive(
  download: PlatformDownload | null | undefined,
  options: DownloadValidationOptions = {},
): boolean {
  if (!download || download.status !== 'available') {
    return false;
  }

  const requireStable = options.requireStable ?? true;
  if (requireStable && download.releaseChannel !== 'stable') {
    return false;
  }

  return validateDownload(download, options).valid;
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

const SIZE_NUMBER_FORMATTER = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Formats byte counts into readable Turkish units (e.g. "12,4 MB").
 * Returns an empty string for invalid, negative, zero, or non-finite values.
 */
export function formatFileSize(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '';
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }

  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < SIZE_UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${SIZE_NUMBER_FORMATTER.format(value)} ${SIZE_UNITS[unitIndex]}`;
}

/**
 * Returns the active, validated, stable download entry for the specified platform,
 * or null if none is currently safe to serve.
 */
export function getPrimaryDownload(
  source: readonly PlatformDownload[] | Record<string, PlatformDownload>,
  platform: DownloadPlatform = 'android',
  options: DownloadValidationOptions = {},
): PlatformDownload | null {
  const list = Array.isArray(source) ? source : Object.values(source);
  const candidate = list.find(
    (entry) =>
      entry.platform === platform && isDownloadActive(entry, { ...options, requireStable: true }),
  );

  return candidate ?? null;
}
