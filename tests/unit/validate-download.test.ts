import { describe, expect, it } from 'vitest';
import { downloads, type PlatformDownload } from '../../src/data/downloads';
import {
  formatFileSize,
  getPrimaryDownload,
  isDownloadActive,
  isValidSha256,
  validateDownload,
  validateReleaseUrl,
} from '../../src/utils/validate-download';

const VALID_SHA256 = 'a3f5c8d2e1b4097f6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b';

function makeValidAndroidDownload(overrides: Partial<PlatformDownload> = {}): PlatformDownload {
  return {
    platform: 'android',
    label: 'Android',
    title: 'Android Uygulaması',
    status: 'available',
    releaseChannel: 'stable',
    statusSummary: 'İndirilebilir',
    note: 'Doğrulanmış Android sürümü.',
    version: '1.0.0',
    publishedAt: '2026-12-21',
    fileName: 'beun-academy-1.0.0.apk',
    fileSizeBytes: 24_576_000,
    minimumOs: 'Android 8.0+',
    downloadUrl:
      'https://github.com/beun-academy/releases/releases/download/v1.0.0/beun-academy-1.0.0.apk',
    releaseNotesUrl: 'https://github.com/beun-academy/releases/releases/tag/v1.0.0',
    sha256: VALID_SHA256,
    checksumWaived: false,
    signatureStatus: 'signed',
    ...overrides,
  };
}

function makeValidWindowsDownload(overrides: Partial<PlatformDownload> = {}): PlatformDownload {
  return {
    platform: 'windows',
    label: 'Windows',
    title: 'Windows Masaüstü',
    status: 'available',
    releaseChannel: 'stable',
    statusSummary: 'İndirilebilir',
    note: 'Doğrulanmış Windows sürümü.',
    version: '1.0.0',
    publishedAt: '2026-12-21',
    fileName: 'beun-academy-setup-1.0.0-x64.exe',
    fileSizeBytes: 68_157_440,
    architecture: 'x64',
    minimumOs: 'Windows 10/11',
    downloadUrl:
      'https://github.com/beun-academy/releases/releases/download/v1.0.0/beun-academy-setup-1.0.0-x64.exe',
    sha256: VALID_SHA256,
    checksumWaived: false,
    signatureStatus: 'signed',
    ...overrides,
  };
}

describe('default downloads data', () => {
  it('keeps android unreleased and windows coming_soon without active URLs or fake metadata', () => {
    expect(downloads.android.status).toBe('unreleased');
    expect(downloads.android.releaseChannel).toBe('unreleased');
    expect(downloads.android.downloadUrl).toBeUndefined();
    expect(downloads.android.version).toBeUndefined();
    expect(downloads.android.fileSizeBytes).toBeUndefined();
    expect(downloads.android.sha256).toBeUndefined();

    expect(downloads.windows.status).toBe('coming_soon');
    expect(downloads.windows.releaseChannel).toBe('unreleased');
    expect(downloads.windows.downloadUrl).toBeUndefined();
    expect(downloads.windows.version).toBeUndefined();
    expect(downloads.windows.fileSizeBytes).toBeUndefined();
    expect(downloads.windows.sha256).toBeUndefined();

    expect(validateDownload(downloads.android).valid).toBe(true);
    expect(validateDownload(downloads.windows).valid).toBe(true);
    expect(isDownloadActive(downloads.android)).toBe(false);
    expect(isDownloadActive(downloads.windows)).toBe(false);
    expect(getPrimaryDownload(downloads, 'android')).toBeNull();
    expect(getPrimaryDownload(downloads, 'windows')).toBeNull();
  });
});

describe('validateReleaseUrl', () => {
  it('accepts HTTPS URLs from allowlisted hosts without query parameters', () => {
    expect(
      validateReleaseUrl('https://github.com/org/repo/releases/download/v1.0.0/app.apk').valid,
    ).toBe(true);
    expect(
      validateReleaseUrl('https://release-assets.githubusercontent.com/asset/app.apk').valid,
    ).toBe(true);
    expect(validateReleaseUrl('https://objects.githubusercontent.com/bucket/app.exe').valid).toBe(
      true,
    );
  });

  it('rejects non-HTTPS schemes', () => {
    expect(
      validateReleaseUrl('http://github.com/org/repo/releases/download/v1/app.apk').valid,
    ).toBe(false);
    expect(validateReleaseUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateReleaseUrl('data:application/octet-stream;base64,AA==').valid).toBe(false);
  });

  it('rejects disallowed hosts and spoofed subdomains', () => {
    expect(validateReleaseUrl('https://evil.example.com/app.apk').valid).toBe(false);
    expect(validateReleaseUrl('https://github.com.evil.com/app.apk').valid).toBe(false);
    expect(validateReleaseUrl('https://user:pass@github.com/org/repo/app.apk').valid).toBe(false);
  });

  it('rejects URLs containing query or tracking parameters', () => {
    expect(
      validateReleaseUrl('https://github.com/org/repo/releases/download/v1/app.apk?utm_source=web')
        .valid,
    ).toBe(false);
    expect(
      validateReleaseUrl('https://github.com/org/repo/releases/download/v1/app.apk?ref=abc').valid,
    ).toBe(false);
  });
});

describe('isValidSha256', () => {
  it('accepts 64-char hex strings and rejects malformed values', () => {
    expect(isValidSha256(VALID_SHA256)).toBe(true);
    expect(isValidSha256(VALID_SHA256.toUpperCase())).toBe(true);
    expect(isValidSha256(VALID_SHA256.slice(0, 63))).toBe(false);
    expect(isValidSha256(`${VALID_SHA256}a`)).toBe(false);
    expect(isValidSha256('g'.repeat(64))).toBe(false);
    expect(isValidSha256('')).toBe(false);
    expect(isValidSha256(null)).toBe(false);
  });
});

describe('validateDownload', () => {
  it('accepts valid available android and windows releases', () => {
    const android = makeValidAndroidDownload();
    const windows = makeValidWindowsDownload();

    expect(validateDownload(android)).toMatchObject({ valid: true, errors: [] });
    expect(validateDownload(windows)).toMatchObject({ valid: true, errors: [] });
    expect(isDownloadActive(android)).toBe(true);
    expect(isDownloadActive(windows)).toBe(true);
    expect(getPrimaryDownload([android, windows], 'android')).toEqual(android);
    expect(getPrimaryDownload([android, windows], 'windows')).toEqual(windows);
  });

  it('rejects available download missing required metadata or SHA-256', () => {
    const missingSha = makeValidAndroidDownload({ sha256: undefined, checksumWaived: false });
    expect(validateDownload(missingSha).valid).toBe(false);
    expect(isDownloadActive(missingSha)).toBe(false);

    const waivedSha = makeValidAndroidDownload({ sha256: undefined, checksumWaived: true });
    const waivedResult = validateDownload(waivedSha);
    expect(waivedResult.valid).toBe(false);
    expect(waivedResult.errors.length).toBeGreaterThan(0);

    const missingSize = makeValidAndroidDownload({ fileSizeBytes: undefined });
    expect(validateDownload(missingSize).valid).toBe(false);

    const invalidDate = makeValidAndroidDownload({ publishedAt: '2026-02-30' });
    expect(validateDownload(invalidDate).valid).toBe(false);
  });

  it('blocks non-stable channels from being returned as active default downloads', () => {
    const beta = makeValidAndroidDownload({ releaseChannel: 'beta' });
    const rc = makeValidAndroidDownload({ releaseChannel: 'rc' });

    const betaValidation = validateDownload(beta);
    expect(betaValidation.valid).toBe(true);
    expect(betaValidation.warnings.length).toBeGreaterThan(0);
    expect(isDownloadActive(beta)).toBe(false);
    expect(isDownloadActive(rc)).toBe(false);
    expect(isDownloadActive(beta, { requireStable: false })).toBe(true);
    expect(getPrimaryDownload([beta, rc], 'android')).toBeNull();
  });

  it('rejects active downloadUrl when status is coming_soon, maintenance, or unreleased', () => {
    const url = 'https://github.com/org/repo/releases/download/v1.0.0/app.apk';
    for (const status of ['coming_soon', 'maintenance', 'unreleased'] as const) {
      const result = validateDownload(makeValidAndroidDownload({ status, downloadUrl: url }));
      expect(result.valid).toBe(false);
      expect(isDownloadActive(makeValidAndroidDownload({ status, downloadUrl: url }))).toBe(false);
    }
  });

  it('rejects APK files disguised as Windows installers and EXE files for Android', () => {
    const apkAsWindows = makeValidWindowsDownload({
      fileName: 'beun-academy.apk',
      downloadUrl: 'https://github.com/org/repo/releases/download/v1.0.0/beun-academy.apk',
    });
    expect(validateDownload(apkAsWindows).valid).toBe(false);
    expect(isDownloadActive(apkAsWindows)).toBe(false);

    const exeAsAndroid = makeValidAndroidDownload({
      fileName: 'beun-academy.exe',
      downloadUrl: 'https://github.com/org/repo/releases/download/v1.0.0/beun-academy.exe',
    });
    expect(validateDownload(exeAsAndroid).valid).toBe(false);
    expect(isDownloadActive(exeAsAndroid)).toBe(false);

    const msiAsAndroid = makeValidAndroidDownload({
      fileName: 'beun-academy.msi',
      downloadUrl: 'https://github.com/org/repo/releases/download/v1.0.0/beun-academy.msi',
    });
    expect(validateDownload(msiAsAndroid).valid).toBe(false);
  });
});

describe('formatFileSize', () => {
  it('formats bytes in Turkish decimal notation and handles invalid inputs safely', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1,5 KB');
    expect(formatFileSize(1024 * 1024 * 24.5)).toBe('24,5 MB');
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1,0 GB');
    expect(formatFileSize(0)).toBe('');
    expect(formatFileSize(-100)).toBe('');
    expect(formatFileSize(Number.NaN)).toBe('');
    expect(formatFileSize(undefined)).toBe('');
  });
});
