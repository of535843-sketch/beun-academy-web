import { describe, expect, it } from 'vitest';
import { downloads, type PlatformDownload } from '../../src/data/downloads';
import { resolveSiteUrl } from '../../src/data/site';
import {
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildPageTitle,
  buildSeoMetadata,
  buildSoftwareApplicationJsonLd,
} from '../../src/utils/metadata';

describe('metadata utilities', () => {
  it('omits canonical URL when domain is unverified or invalid', () => {
    expect(resolveSiteUrl(null)).toBeNull();
    expect(resolveSiteUrl('')).toBeNull();
    expect(resolveSiteUrl('http://insecure.example.com')).toBeNull();
    expect(buildCanonicalUrl('/indir/', null)).toBeNull();
    expect(buildCanonicalUrl('/indir/', 'http://not-https.example')).toBeNull();

    const seo = buildSeoMetadata({
      title: 'İndirme Merkezi',
      description: 'Resmî sürüm indirme sayfası.',
      path: '/indir/',
      siteUrlOverride: null,
    });
    expect(seo.canonicalUrl).toBeNull();
    expect(seo.og.url).toBeNull();
  });

  it('builds canonical and Open Graph URLs when a verified HTTPS siteUrl is configured', () => {
    const seo = buildSeoMetadata({
      title: 'İndirme Merkezi',
      description: '  Resmî   indirme sayfası. ',
      path: '/indir/',
      image: '/og/beun-academy-og.webp',
      siteUrlOverride: 'https://example.edu.tr',
    });

    expect(seo.title).toBe('İndirme Merkezi | BEÜN Academy');
    expect(seo.description).toBe('Resmî indirme sayfası.');
    expect(seo.canonicalUrl).toBe('https://example.edu.tr/indir/');
    expect(seo.og.url).toBe('https://example.edu.tr/indir/');
    expect(seo.og.image).toBe('https://example.edu.tr/og/beun-academy-og.webp');
    expect(seo.twitter.card).toBe('summary_large_image');
  });

  it('avoids duplicating site name in page titles', () => {
    expect(buildPageTitle('BEÜN Academy')).toBe('BEÜN Academy');
    expect(buildPageTitle('Duyurular | BEÜN Academy')).toBe('Duyurular | BEÜN Academy');
    expect(buildPageTitle('SSS')).toBe('SSS | BEÜN Academy');
  });

  it('emits Organization JSON-LD without fake URLs, ratings, or contact data', () => {
    const org = buildOrganizationJsonLd({
      name: 'BEÜN Academy',
      description: 'Tanıtım ve indirme merkezi.',
      siteUrl: null,
      institutionUrl: null,
      supportEmail: null,
    });

    expect(org['@type']).toBe('Organization');
    expect(org.url).toBeUndefined();
    expect(org.sameAs).toBeUndefined();
    expect(org.email).toBeUndefined();
    expect(org.aggregateRating).toBeUndefined();
    expect(org.review).toBeUndefined();
  });

  it('emits SoftwareApplication JSON-LD with zero fake ratings/reviews and omits unreleased binary fields', () => {
    const unreleasedApp = buildSoftwareApplicationJsonLd(downloads.android, {
      name: 'BEÜN Academy',
      description: 'Mobil uygulama.',
      siteUrl: null,
    });

    expect(unreleasedApp['@type']).toBe('SoftwareApplication');
    expect(unreleasedApp.operatingSystem).toBe('Android');
    expect(unreleasedApp.softwareVersion).toBeUndefined();
    expect(unreleasedApp.downloadUrl).toBeUndefined();
    expect(unreleasedApp.aggregateRating).toBeUndefined();
    expect(unreleasedApp.review).toBeUndefined();
    expect(unreleasedApp.offers).toBeUndefined();

    const activeAndroid: PlatformDownload = {
      ...downloads.android,
      status: 'available',
      releaseChannel: 'stable',
      signatureStatus: 'signed',
      version: '1.2.0',
      publishedAt: '2026-12-21',
      fileName: 'beun-academy-1.2.0.apk',
      fileSizeBytes: 12_345_678,
      downloadUrl: 'https://github.com/org/repo/releases/download/v1.2.0/beun-academy-1.2.0.apk',
      sha256: 'a'.repeat(64),
    };
    const activeApp = buildSoftwareApplicationJsonLd(activeAndroid, {
      name: 'BEÜN Academy',
      description: 'Mobil uygulama.',
      siteUrl: 'https://example.edu.tr',
    });

    expect(activeApp.softwareVersion).toBe('1.2.0');
    expect(activeApp.datePublished).toBe('2026-12-21');
    expect(activeApp.downloadUrl).toBe(activeAndroid.downloadUrl);
    expect(activeApp.aggregateRating).toBeUndefined();
    expect(activeApp.review).toBeUndefined();
  });
});
