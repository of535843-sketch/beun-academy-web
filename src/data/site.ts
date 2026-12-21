export interface LegalApprovalState {
  privacy: boolean;
  terms: boolean;
}

export interface BrandColors {
  primary: string;
  accent: string;
}

export interface OfficialAssetsState {
  logo: boolean;
  screenshots: boolean;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  locale: 'tr_TR';
  lang: 'tr';
  /** Confirmed canonical HTTPS origin, or null until domain ownership and HTTPS are verified. */
  siteUrl: string | null;
  /** External admin panel URL, rendered only after the owner supplies a verified HTTPS URL. */
  adminPanelUrl: string | null;
  /** Verified support email address, or null until provided by the owner. */
  supportEmail: string | null;
  /** Verified external support portal URL, or null until provided by the owner. */
  supportUrl: string | null;
  /** Verified official university/institution website URL, or null until approved. */
  institutionUrl: string | null;
  /** Explicit owner/institutional approval flags for legal documents. */
  legalApproval: LegalApprovalState;
  brandColors: BrandColors;
  /** Hosts permitted to serve official release binaries over HTTPS. */
  releaseHostsAllowlist: readonly string[];
  /** Flags indicating whether official owner-supplied brand assets are present. */
  hasOfficialAssets: OfficialAssetsState;
}

/**
 * Validates that a candidate external URL is a syntactically valid HTTPS URL
 * with no embedded credentials.
 */
export function isVerifiedHttpsUrl(url: string | null | undefined): url is string {
  if (typeof url !== 'string') {
    return false;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.hostname) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalizes a canonical site origin from an environment value.
 * Returns null if missing, invalid, or not HTTPS so unverified domains are never emitted.
 */
export function resolveSiteUrl(raw?: string | null): string | null {
  const envValue =
    raw !== undefined
      ? raw
      : (typeof import.meta !== 'undefined' && import.meta.env?.PUBLIC_SITE_URL) ||
        (typeof process !== 'undefined' && process.env?.SITE_URL) ||
        null;

  if (!isVerifiedHttpsUrl(envValue)) {
    return null;
  }

  try {
    return new URL(envValue.trim()).origin;
  } catch {
    return null;
  }
}

export const RELEASE_HOSTS_ALLOWLIST = [
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
] as const;

export const siteConfig: SiteConfig = {
  name: 'BEÜN Academy',
  shortName: 'BEÜN Academy',
  tagline: 'Tanıtım ve indirme bilgileri.',
  description:
    'BEÜN Academy mobil uygulamasını tanıtmak, güncel duyuruları paylaşmak ve sürüm bilgilerini paylaşmak için hazırlanmış web sitesi.',
  locale: 'tr_TR',
  lang: 'tr',
  siteUrl: resolveSiteUrl(),
  adminPanelUrl: null,
  supportEmail: null,
  supportUrl: null,
  institutionUrl: null,
  legalApproval: {
    privacy: false,
    terms: false,
  },
  brandColors: {
    primary: '#0032A0',
    accent: '#E30A17',
  },
  releaseHostsAllowlist: RELEASE_HOSTS_ALLOWLIST,
  hasOfficialAssets: {
    logo: false,
    screenshots: false,
  },
};
