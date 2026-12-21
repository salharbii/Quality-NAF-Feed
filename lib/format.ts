import type { Lang } from './i18n';

export const TZ = 'Asia/Riyadh';

export function fmtDate(d: string | Date | null | undefined, lang: Lang): string {
  if (!d) return '—';
  return new Date(d).toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', {
    timeZone: TZ,
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function fmtNum(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === '') return '—';
  const x = Number(n);
  if (Number.isNaN(x)) return String(n);
  return String(parseFloat(x.toFixed(3)));
}

/** يقبل الأرقام العربية والفاصلة العشرية العربية/الإنجليزية */
export function parseNum(s: string | null | undefined): number | null {
  if (s === null || s === undefined) return null;
  let v = String(s).trim();
  if (!v) return null;
  v = v
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[٫,،]/g, '.');
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function specText(min: number | null, max: number | null, noSpec: string): string {
  if (min == null && max == null) return noSpec;
  if (min != null && max != null) return `${fmtNum(min)} – ${fmtNum(max)}`;
  if (min != null) return `≥ ${fmtNum(min)}`;
  return `≤ ${fmtNum(max)}`;
}

/** بداية اليوم بتوقيت الرياض (السعودية بلا توقيت صيفي) */
export function startOfTodayISO(): string {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  return new Date(`${day}T00:00:00+03:00`).toISOString();
}
