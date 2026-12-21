export type AnnouncementCategory = 'Uygulama' | 'Sürüm' | 'Bakım' | 'Duyuru';

export interface AnnouncementCoverImage {
  src: string;
  alt: string;
}

export interface AnnouncementFrontmatter {
  title: string;
  slug?: string;
  date: string;
  updatedAt?: string | null;
  summary: string;
  category: AnnouncementCategory;
  draft?: boolean;
  featured?: boolean;
  version?: string;
  coverImage?: AnnouncementCoverImage;
}

/**
 * Structural announcement entry compatible with Astro Content Collections
 * (`CollectionEntry<'announcements'>`) and plain unit-test fixtures.
 */
export interface AnnouncementEntry {
  id: string;
  slug?: string;
  data: AnnouncementFrontmatter;
}

export interface AnnouncementQueryOptions {
  /** Must remain false in production builds so drafts are never exposed. */
  includeDrafts?: boolean;
}

export interface AnnouncementNeighbors<T extends AnnouncementEntry = AnnouncementEntry> {
  /** Chronologically older announcement (previous in timeline). */
  prev: T | null;
  /** Chronologically newer announcement (next in timeline). */
  next: T | null;
}

/**
 * Resolves the canonical URL slug for an announcement entry.
 * Prefers explicit frontmatter slug; otherwise falls back to entry.slug or id without extension.
 */
export function resolveAnnouncementSlug(entry: AnnouncementEntry): string {
  const explicit = entry.data.slug?.trim();
  if (explicit) {
    return explicit;
  }

  if (entry.slug?.trim()) {
    return entry.slug.trim();
  }

  return entry.id.trim().replace(/\.(md|mdx)$/i, '');
}

/**
 * Ensures all announcement entries map to unique slugs.
 * Throws a descriptive error listing any duplicates.
 */
export function assertUniqueAnnouncementSlugs<T extends AnnouncementEntry>(
  entries: readonly T[],
): void {
  const seen = new Map<string, number>();
  const duplicates = new Set<string>();

  for (const entry of entries) {
    const slug = resolveAnnouncementSlug(entry);
    if (!slug) {
      throw new Error(`Duyuru slug değeri boş olamaz (id: "${entry.id}").`);
    }
    const count = (seen.get(slug) ?? 0) + 1;
    seen.set(slug, count);
    if (count > 1) {
      duplicates.add(slug);
    }
  }

  if (duplicates.size > 0) {
    throw new Error(`Yinelenen duyuru slug değeri bulundu: ${Array.from(duplicates).join(', ')}`);
  }
}

/**
 * Excludes draft announcements unless includeDrafts is explicitly true.
 */
export function filterPublishedAnnouncements<T extends AnnouncementEntry>(
  entries: readonly T[],
  includeDrafts = false,
): T[] {
  if (includeDrafts) {
    return [...entries];
  }
  return entries.filter((entry) => entry.data.draft !== true);
}

/**
 * Sorts announcements newest-first by ISO YYYY-MM-DD date.
 * Ties are ordered deterministically by slug ascending. Does not mutate input.
 */
export function sortAnnouncementsByDate<T extends AnnouncementEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const dateDiff = b.data.date.localeCompare(a.data.date);
    if (dateDiff !== 0) {
      return dateDiff;
    }
    return resolveAnnouncementSlug(a).localeCompare(resolveAnnouncementSlug(b), 'tr');
  });
}

/**
 * Validates unique slugs across all entries, filters drafts, and returns entries newest-first.
 */
export function getPublishedAnnouncements<T extends AnnouncementEntry>(
  entries: readonly T[],
  options: AnnouncementQueryOptions = {},
): T[] {
  assertUniqueAnnouncementSlugs(entries);
  const filtered = filterPublishedAnnouncements(entries, options.includeDrafts ?? false);
  return sortAnnouncementsByDate(filtered);
}

/**
 * Returns at most `limit` (default 3) published announcements ordered newest-first.
 */
export function getRecentAnnouncements<T extends AnnouncementEntry>(
  entries: readonly T[],
  limit = 3,
  options: AnnouncementQueryOptions = {},
): T[] {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 3;
  return getPublishedAnnouncements(entries, options).slice(0, safeLimit);
}

/**
 * Finds the chronologically older (`prev`) and newer (`next`) announcements
 * relative to `currentSlug` within a list of published announcements.
 */
export function getAnnouncementNeighbors<T extends AnnouncementEntry>(
  entries: readonly T[],
  currentSlug: string,
): AnnouncementNeighbors<T> {
  const ordered = sortAnnouncementsByDate(entries);
  const index = ordered.findIndex((entry) => resolveAnnouncementSlug(entry) === currentSlug);

  if (index === -1) {
    return { prev: null, next: null };
  }

  return {
    prev: ordered[index + 1] ?? null,
    next: ordered[index - 1] ?? null,
  };
}
