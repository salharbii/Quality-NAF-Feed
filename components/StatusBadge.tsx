import { tr, type Lang } from '@/lib/i18n';

const styles: Record<string, string> = {
  PASS: 'bg-emerald-100 text-emerald-800',
  FAIL: 'bg-red-100 text-red-800',
  PENDING: 'bg-amber-100 text-amber-800',
};

export default function StatusBadge({ status, lang, big }: { status: string; lang: Lang; big?: boolean }) {
  const key = status === 'PASS' ? 'pass' : status === 'FAIL' ? 'fail' : 'pending';
  return (
    <span
      className={`inline-block rounded-full font-semibold ${big ? 'px-5 py-2 text-lg' : 'px-2.5 py-0.5 text-xs'} ${
        styles[status] ?? styles.PENDING
      }`}
    >
      {tr(lang, key)}
    </span>
  );
}
