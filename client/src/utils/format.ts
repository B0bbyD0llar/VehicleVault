import type { TranslationKey } from '../i18n/translations.js';

/**
 * Format an ISO date string (YYYY-MM-DD or full ISO timestamp) to Dutch display format (DD-MM-YYYY).
 * Returns fallback (default '—') if null/undefined/empty.
 */
export function formatDisplayDate(dateStr?: string | null, fallback = '—'): string {
  if (!dateStr || typeof dateStr !== 'string') return fallback;
  const clean = dateStr.trim();
  if (!clean) return fallback;

  // If already in DD-MM-YYYY format
  if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) {
    return clean;
  }

  // Handle YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss.sssZ
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [_, year, month, day] = isoMatch;
    return `${day}-${month}-${year}`;
  }

  // Handle other parseable date strings
  const parsed = new Date(clean);
  if (!isNaN(parsed.getTime())) {
    const day = String(parsed.getDate()).padStart(2, '0');
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const year = parsed.getFullYear();
    return `${day}-${month}-${year}`;
  }

  return clean;
}

/**
 * Format an ISO date or timestamp into Dutch display format with time (DD-MM-YYYY HH:mm).
 */
export function formatDisplayDateTime(dateStr?: string | null, fallback = '—'): string {
  if (!dateStr || typeof dateStr !== 'string') return fallback;
  const clean = dateStr.trim();
  if (!clean) return fallback;

  const d = new Date(clean);
  if (isNaN(d.getTime())) return clean;

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}-${month}-${year} ${hours}:${minutes}`;
}

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

/**
 * Formats a date into a short human-friendly relative time string in the UI language
 * (e.g. 'Just now', '2h ago', 'Yesterday', '5d ago'). Pass `t` from useLanguage().
 */
export function formatRelativeTime(dateStr: string | null | undefined, t: Translate): string {
  if (!dateStr) return t('relativeNever');
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return t('relativeUnknown');

  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return t('relativeJustNow');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t('relativeMinutesAgo', { count: diffMin });
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t('relativeHoursAgo', { count: diffHours });
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return t('yesterday');
  if (diffDays < 30) return t('relativeDaysAgo', { count: diffDays });
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return t('relativeMonthsAgo', { count: diffMonths });
  return t('relativeYearsAgo', { count: Math.floor(diffDays / 365) });
}

