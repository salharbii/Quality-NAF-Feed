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

// تاريخ ثابت الترتيب للملصقات: 2026-12-23 02:20 (أرقام لاتينية، توقيت الرياض، 24 ساعة)
export function fmtLabelDate(d: string | Date | null | undefined): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', numberingSystem: 'latn',
  } as any).formatToParts(new Date(d));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${g('year')}-${g('month')}-${g('day')} ${g('hour')}:${g('minute')}`;
}
