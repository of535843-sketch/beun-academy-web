import { describe, expect, it } from 'vitest';
import {
  formatDateShort,
  formatDateTurkish,
  isValidIsoDate,
  parseIsoDate,
} from '../../src/utils/format-date';

describe('format-date utilities', () => {
  it('parses valid ISO YYYY-MM-DD dates and rejects invalid calendar dates', () => {
    expect(parseIsoDate('2026-12-21')).toEqual({ year: 2026, month: 12, day: 21 });
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });

    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-00-10')).toBe(false);
    expect(isValidIsoDate('21-12-2026')).toBe(false);
    expect(isValidIsoDate('2026-12-21T10:00:00Z')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  it('formats dates in Turkish locale without timezone off-by-one shifts', () => {
    expect(formatDateTurkish('2026-01-01')).toBe('1 Ocak 2026');
    expect(formatDateTurkish('2026-12-21')).toBe('21 Aralık 2026');
    expect(formatDateTurkish('2026-05-19')).toBe('19 Mayıs 2026');
  });

  it('formats compact Turkish numeric dates safely', () => {
    expect(formatDateShort('2026-01-05')).toBe('05.01.2026');
    expect(formatDateShort('2026-12-21')).toBe('21.12.2026');
  });

  it('returns fallback string for invalid dates instead of throwing', () => {
    expect(formatDateTurkish('not-a-date')).toBe('');
    expect(formatDateTurkish('2026-02-30', 'Tarih belirtilmedi')).toBe('Tarih belirtilmedi');
    expect(formatDateShort(undefined, '—')).toBe('—');
  });
});
