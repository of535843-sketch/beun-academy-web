import { describe, expect, it } from 'vitest';
import {
  assertUniqueAnnouncementSlugs,
  filterPublishedAnnouncements,
  getAnnouncementNeighbors,
  getPublishedAnnouncements,
  getRecentAnnouncements,
  resolveAnnouncementSlug,
  sortAnnouncementsByDate,
  type AnnouncementEntry,
} from '../../src/utils/announcements';

function makeEntry(
  id: string,
  overrides: Partial<AnnouncementEntry['data']> = {},
): AnnouncementEntry {
  return {
    id,
    data: {
      title: `Duyuru ${id}`,
      date: '2026-12-21',
      summary: 'Özet metin.',
      category: 'Duyuru',
      draft: false,
      featured: false,
      ...overrides,
    },
  };
}

describe('announcements utilities', () => {
  it('resolves explicit slug before falling back to id without extension', () => {
    expect(resolveAnnouncementSlug(makeEntry('dosya.md', { slug: 'ozel-slug' }))).toBe('ozel-slug');
    expect(resolveAnnouncementSlug(makeEntry('web-sitesi-yayinda.md'))).toBe('web-sitesi-yayinda');
  });

  it('throws on duplicate slugs', () => {
    const entries = [
      makeEntry('a.md', { slug: 'ayni-slug' }),
      makeEntry('b.md', { slug: 'ayni-slug' }),
    ];
    expect(() => assertUniqueAnnouncementSlugs(entries)).toThrow(/ayni-slug/);
    expect(() => getPublishedAnnouncements(entries)).toThrow(/ayni-slug/);
  });

  it('filters draft announcements out by default', () => {
    const entries = [
      makeEntry('published.md', { draft: false }),
      makeEntry('draft.md', { draft: true }),
      makeEntry('implicit-published.md', { draft: undefined }),
    ];

    const published = filterPublishedAnnouncements(entries);
    expect(published.map((e) => e.id)).toEqual(['published.md', 'implicit-published.md']);

    const withDrafts = filterPublishedAnnouncements(entries, true);
    expect(withDrafts).toHaveLength(3);
  });

  it('sorts announcements newest-first without mutating input', () => {
    const entries = [
      makeEntry('eski.md', { date: '2026-10-01' }),
      makeEntry('en-yeni.md', { date: '2026-12-21' }),
      makeEntry('orta.md', { date: '2026-11-15' }),
    ];

    const sorted = sortAnnouncementsByDate(entries);
    expect(sorted.map((e) => e.id)).toEqual(['en-yeni.md', 'orta.md', 'eski.md']);
    expect(entries.map((e) => e.id)).toEqual(['eski.md', 'en-yeni.md', 'orta.md']);
  });

  it('limits recent announcements to at most 3 by default and excludes drafts', () => {
    const entries = [
      makeEntry('d1.md', { date: '2026-12-21' }),
      makeEntry('d2.md', { date: '2026-12-20' }),
      makeEntry('draft-newest.md', { date: '2026-12-25', draft: true }),
      makeEntry('d3.md', { date: '2026-12-19' }),
      makeEntry('d4.md', { date: '2026-12-18' }),
    ];

    const recent = getRecentAnnouncements(entries);
    expect(recent).toHaveLength(3);
    expect(recent.map((e) => e.id)).toEqual(['d1.md', 'd2.md', 'd3.md']);
  });

  it('computes prev (older) and next (newer) announcement neighbors accurately', () => {
    const entries = [
      makeEntry('yeni', { date: '2026-12-21' }),
      makeEntry('orta', { date: '2026-11-21' }),
      makeEntry('eski', { date: '2026-10-21' }),
    ];

    const middle = getAnnouncementNeighbors(entries, 'orta');
    expect(middle.prev?.id).toBe('eski');
    expect(middle.next?.id).toBe('yeni');

    const newest = getAnnouncementNeighbors(entries, 'yeni');
    expect(newest.prev?.id).toBe('orta');
    expect(newest.next).toBeNull();

    const oldest = getAnnouncementNeighbors(entries, 'eski');
    expect(oldest.prev).toBeNull();
    expect(oldest.next?.id).toBe('orta');

    expect(getAnnouncementNeighbors(entries, 'yok')).toEqual({ prev: null, next: null });
  });
});
