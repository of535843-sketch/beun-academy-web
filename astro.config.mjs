import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const rawSiteUrl = process.env.PUBLIC_SITE_URL || process.env.SITE_URL || '';

function resolveVerifiedSiteUrl(value) {
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return undefined;
    return parsed.origin;
  } catch {
    return undefined;
  }
}

const verifiedSiteUrl = resolveVerifiedSiteUrl(rawSiteUrl);

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  ...(verifiedSiteUrl ? { site: verifiedSiteUrl } : {}),
  integrations: verifiedSiteUrl
    ? [
        sitemap({
          filter: (page) =>
            !['/404', '/gizlilik/', '/kullanim/'].some((path) =>
              new URL(page).pathname.startsWith(path),
            ),
        }),
      ]
    : [],
  security: {
    checkOrigin: true,
  },
});
