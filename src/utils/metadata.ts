import { type PlatformDownload } from '../data/downloads';
import { isVerifiedHttpsUrl, siteConfig, type SiteConfig } from '../data/site';
import { isDownloadActive } from './validate-download';

export interface SeoMetadataInput {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
  siteUrlOverride?: string | null;
  siteNameOverride?: string;
}

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string | null;
  robots: string;
  og: {
    title: string;
    description: string;
    type: 'website' | 'article';
    url: string | null;
    siteName: string;
    locale: string;
    image: string | null;
  };
  twitter: {
    card: 'summary_large_image' | 'summary';
    title: string;
    description: string;
    image: string | null;
  };
}

/**
 * Collapses whitespace and trims text for safe meta tags.
 */
export function sanitizeMetaText(value: string | null | undefined, fallback = ''): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized || fallback;
}

/**
 * Builds a consistent page title without duplicating the site name suffix.
 */
export function buildPageTitle(pageTitle: string, siteName: string = siteConfig.name): string {
  const cleanPage = sanitizeMetaText(pageTitle);
  const cleanSite = sanitizeMetaText(siteName, siteConfig.name);

  if (!cleanPage || cleanPage.toLowerCase() === cleanSite.toLowerCase()) {
    return cleanSite;
  }

  if (cleanPage.toLowerCase().includes(cleanSite.toLowerCase())) {
    return cleanPage;
  }

  return `${cleanPage} | ${cleanSite}`;
}

/**
 * Generates an absolute canonical HTTPS URL ONLY when a verified HTTPS siteUrl is configured.
 * Returns null if siteUrl is missing or invalid so unverified domains are never fabricated.
 */
export function buildCanonicalUrl(
  path = '/',
  siteUrl: string | null | undefined = siteConfig.siteUrl,
): string | null {
  if (!isVerifiedHttpsUrl(siteUrl)) {
    return null;
  }

  const origin = new URL(siteUrl.trim()).origin;
  const cleanPath = sanitizeMetaText(path, '/');
  const normalizedPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;

  try {
    return new URL(normalizedPath, origin).toString();
  } catch {
    return null;
  }
}

function resolveOgImageUrl(
  image: string | undefined,
  canonicalSiteUrl: string | null | undefined,
): string | null {
  if (!image) {
    return null;
  }

  const trimmed = image.trim();
  if (!trimmed) {
    return null;
  }

  if (isVerifiedHttpsUrl(trimmed as string | null)) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return buildCanonicalUrl(trimmed, canonicalSiteUrl) ?? trimmed;
  }

  return null;
}

/**
 * Builds structured metadata for `<head>`, Open Graph, and Twitter/X tags.
 */
export function buildSeoMetadata(input: SeoMetadataInput): SeoMetadata {
  const siteName = sanitizeMetaText(input.siteNameOverride, siteConfig.name);
  const siteUrl = input.siteUrlOverride !== undefined ? input.siteUrlOverride : siteConfig.siteUrl;
  const title = buildPageTitle(input.title, siteName);
  const description = sanitizeMetaText(input.description, siteConfig.description);
  const canonicalUrl = buildCanonicalUrl(input.path ?? '/', siteUrl);
  const image = resolveOgImageUrl(input.image, siteUrl);
  const type = input.type ?? 'website';
  const robots = input.noindex ? 'noindex, nofollow' : 'index, follow';

  return {
    title,
    description,
    canonicalUrl,
    robots,
    og: {
      title,
      description,
      type,
      url: canonicalUrl,
      siteName,
      locale: siteConfig.locale,
      image,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      image,
    },
  };
}

/**
 * Produces a conservative schema.org/Organization payload using ONLY verified fields.
 * Never fabricates ratings, reviews, phone numbers, addresses, or unverified URLs.
 */
export function buildOrganizationJsonLd(
  config: Pick<
    SiteConfig,
    'name' | 'description' | 'siteUrl' | 'institutionUrl' | 'supportEmail'
  > = siteConfig,
): Record<string, unknown> {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.name,
    description: config.description,
  };

  if (isVerifiedHttpsUrl(config.siteUrl)) {
    jsonLd.url = new URL(config.siteUrl).origin;
  }

  if (isVerifiedHttpsUrl(config.institutionUrl)) {
    jsonLd.sameAs = [config.institutionUrl.trim()];
  }

  if (config.supportEmail?.trim()) {
    jsonLd.email = config.supportEmail.trim();
  }

  return jsonLd;
}

/**
 * Produces a conservative schema.org/SoftwareApplication payload with ZERO fake
 * ratings, reviews, prices, or download counts. Release fields are emitted only
 * when the package passes active stable validation.
 */
export function buildSoftwareApplicationJsonLd(
  download: PlatformDownload,
  config: Pick<SiteConfig, 'name' | 'description' | 'siteUrl'> = siteConfig,
): Record<string, unknown> {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: config.name,
    description: config.description,
    applicationCategory: 'EducationalApplication',
    operatingSystem: download.platform === 'android' ? 'Android' : 'Windows',
  };

  if (isVerifiedHttpsUrl(config.siteUrl)) {
    jsonLd.url = buildCanonicalUrl('/indir/', config.siteUrl);
  }

  if (isDownloadActive(download)) {
    if (download.version) {
      jsonLd.softwareVersion = download.version;
    }
    if (download.publishedAt) {
      jsonLd.datePublished = download.publishedAt;
    }
    if (download.downloadUrl) {
      jsonLd.downloadUrl = download.downloadUrl;
    }
    if (download.fileSizeBytes) {
      jsonLd.fileSize = `${download.fileSizeBytes} bytes`;
    }
  }

  return jsonLd;
}
