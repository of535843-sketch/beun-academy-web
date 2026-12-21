import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';

const DIST_DIR = resolve(process.cwd(), 'dist');

if (!existsSync(DIST_DIR)) {
  console.error(`[check-links] Build directory not found: ${DIST_DIR}. Run "npm run build" first.`);
  process.exit(1);
}

/**
 * Recursively collects all HTML files inside a directory.
 * @param {string} dir
 * @returns {string[]}
 */
function collectHtmlFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHtmlFiles(fullPath));
    } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.html') {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Extracts id attributes from an HTML string for fragment validation.
 * @param {string} html
 * @returns {Set<string>}
 */
function extractIds(html) {
  const ids = new Set();
  const idRegex = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  let match;
  while ((match = idRegex.exec(html)) !== null) {
    ids.add(match[1] ?? match[2]);
  }
  return ids;
}

/**
 * Splits a srcset attribute value into individual URL candidates.
 * @param {string} srcset
 * @returns {string[]}
 */
function parseSrcset(srcset) {
  return srcset
    .split(',')
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);
}

/**
 * Determines whether a URL should be skipped by the local internal link checker.
 * @param {string} rawUrl
 * @returns {boolean}
 */
function isExternalOrSpecial(rawUrl) {
  if (!rawUrl) return true;
  const trimmed = rawUrl.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('//')
  );
}

/**
 * Resolves a local path reference to an existing file in dist/.
 * @param {string} currentFile
 * @param {string} pathname
 * @returns {string | null}
 */
function resolveLocalTarget(currentFile, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    decoded = pathname;
  }

  const baseTarget = decoded.startsWith('/')
    ? join(DIST_DIR, decoded.replace(/^\/+/, ''))
    : resolve(dirname(currentFile), decoded);

  const normalized = normalize(baseTarget);
  if (!normalized.startsWith(DIST_DIR)) {
    return null;
  }

  const candidates = [normalized];
  if (!extname(normalized)) {
    candidates.push(join(normalized, 'index.html'));
    candidates.push(`${normalized}.html`);
  }

  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

/**
 * Extracts attribute references (href, src, srcset) from an HTML document,
 * ignoring HTML comments and script/style body content.
 * @param {string} html
 * @returns {Array<{ attr: string; url: string }>}
 */
function extractLinks(html) {
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const refs = [];
  const attrRegex = /\b(href|src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = attrRegex.exec(cleaned)) !== null) {
    const attr = match[1].toLowerCase();
    const value = (match[2] ?? match[3] ?? '').trim();
    if (!value) continue;

    if (attr === 'srcset') {
      for (const candidate of parseSrcset(value)) {
        refs.push({ attr, url: candidate });
      }
    } else {
      refs.push({ attr, url: value });
    }
  }
  return refs;
}

const htmlFiles = collectHtmlFiles(DIST_DIR);
if (htmlFiles.length === 0) {
  console.error('[check-links] No HTML files found in dist/.');
  process.exit(1);
}

const idCache = new Map();
const getFileIds = (filePath) => {
  if (!idCache.has(filePath)) {
    idCache.set(filePath, extractIds(readFileSync(filePath, 'utf8')));
  }
  return idCache.get(filePath);
};

const errors = [];
let checkedCount = 0;

for (const file of htmlFiles) {
  const relSource = file.slice(DIST_DIR.length).replace(/\\/g, '/') || '/';
  const html = readFileSync(file, 'utf8');
  const refs = extractLinks(html);

  for (const { attr, url } of refs) {
    if (isExternalOrSpecial(url)) continue;

    checkedCount += 1;

    if (url.startsWith('#')) {
      const fragment = url.slice(1);
      if (fragment && !getFileIds(file).has(fragment)) {
        errors.push(`${relSource}: missing same-page anchor "${url}" (${attr})`);
      }
      continue;
    }

    const [pathWithQuery, fragment = ''] = url.split('#');
    const [pathname] = pathWithQuery.split('?');

    if (pathname.startsWith('file:')) {
      errors.push(`${relSource}: forbidden file:// reference "${url}" (${attr})`);
      continue;
    }

    const resolvedTarget = resolveLocalTarget(file, pathname);
    if (!resolvedTarget) {
      errors.push(`${relSource}: broken local ${attr} "${url}"`);
      continue;
    }

    if (fragment && extname(resolvedTarget).toLowerCase() === '.html') {
      if (!getFileIds(resolvedTarget).has(fragment)) {
        const relTarget = resolvedTarget.slice(DIST_DIR.length).replace(/\\/g, '/');
        errors.push(
          `${relSource}: missing anchor "#${fragment}" in ${relTarget} (${attr}="${url}")`,
        );
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`[check-links] FAILED with ${errors.length} broken internal reference(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[check-links] OK — Checked ${checkedCount} internal link/asset reference(s) across ${htmlFiles.length} HTML file(s).`,
);
