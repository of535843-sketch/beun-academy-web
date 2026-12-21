const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
}

/**
 * Strictly parses an ISO YYYY-MM-DD calendar date and rejects impossible dates
 * such as 2026-02-30 or 2026-13-01.
 */
export function parseIsoDate(value: string | null | undefined): ParsedIsoDate | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Returns true if the given string is a valid calendar date in YYYY-MM-DD format.
 */
export function isValidIsoDate(value: string | null | undefined): value is string {
  return parseIsoDate(value) !== null;
}

const TURKISH_LONG_FORMATTER = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const TURKISH_NUMERIC_FORMATTER = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formats an ISO YYYY-MM-DD date string in Turkish (e.g. "21 Aralık 2026")
 * using UTC to prevent local timezone off-by-one shifts.
 */
export function formatDateTurkish(value: string | null | undefined, fallback = ''): string {
  const parsed = parseIsoDate(value);
  if (!parsed) {
    return fallback;
  }

  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return TURKISH_LONG_FORMATTER.format(utcDate);
}

/**
 * Formats an ISO YYYY-MM-DD date string as a compact Turkish date (e.g. "21.12.2026")
 * using UTC to prevent timezone shifts.
 */
export function formatDateShort(value: string | null | undefined, fallback = ''): string {
  const parsed = parseIsoDate(value);
  if (!parsed) {
    return fallback;
  }

  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return TURKISH_NUMERIC_FORMATTER.format(utcDate);
}
