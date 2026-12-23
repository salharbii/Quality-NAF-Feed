import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import { fmtDate, startOfTodayISO } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export default async function Dashboard() {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role === 'lab') redirect('/lab');

  const count = async (build: (q: any) => any) => {
    const { count } = await build(supabase.from('samples').select('*', { count: 'exact', head: true }));
    return count ?? 0;
  };

  const [today, pass, fail, pending, ncr, recent] = await Promise.all([
    count((q) => q.gte('sampled_at', startOfTodayISO())),
    count((q) => q.eq('status', 'PASS')),
    count((q) => q.eq('status', 'FAIL')),
    count((q) => q.eq('status', 'PENDING')),
    supabase.from('ncr_records').select('*', { count: 'exact', head: true }).neq('status', 'Closed').then((r: any) => r.count ?? 0),
    supabase
      .from('samples')
      .select('id, sample_no, sampled_at, status, product:products(name_ar,name_en)')
      .order('sampled_at', { ascending: false })
      .limit(8),
  ]);

  const cards = [
    { label: t('today'), value: today, color: 'text-slate-900' },
    { label: t('pass'), value: pass, color: 'text-emerald-700' },
    { label: t('fail'), value: fail, color: 'text-red-700' },
    { label: t('pending'), value: pending, color: 'text-amber-700' },
    { label: t('open_ncr'), value: ncr, color: 'text-red-700' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className={`mt-1 text-3xl font-bold ${c.color}`}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 text-sm font-semibold">{t('recent')}</h2>
        <table className="w-full">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('sample_no')}</th>
              <th className="th">{t('product')}</th>
              <th className="th">{t('sampled_at')}</th>
              <th className="th">{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {(recent.data ?? []).map((s: any) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="td font-medium">
                  <Link className="text-brand-700 underline-offset-2 hover:underline" href={`/samples/${s.id}`}>{s.sample_no}</Link>
                </td>
                <td className="td">{pick(lang, s.product?.name_ar, s.product?.name_en)}</td>
                <td className="td">{fmtDate(s.sampled_at, lang)}</td>
                <td className="td"><StatusBadge status={s.status} lang={lang} /></td>
              </tr>
            ))}
            {!recent.data?.length && (
              <tr><td className="td text-slate-500" colSpan={4}>{t('no_data')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
