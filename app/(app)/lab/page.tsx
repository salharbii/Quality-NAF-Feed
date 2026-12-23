import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import { fmtDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

type SP = { q?: string; status?: string; from?: string; to?: string; mine?: string };

export default async function LabPage({ searchParams }: { searchParams: SP }) {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin' && profile.role !== 'lab') redirect('/');

  let query = supabase
    .from('lab_samples')
    .select(
      `id, lab_no, received_at, sample_name, status, quality_sample_no,
       product:products(name_ar,name_en),
       analyst:profiles!lab_samples_analyst_id_fkey(full_name)`
    )
    .order('received_at', { ascending: false })
    .limit(200);

  if (searchParams.status) query = query.eq('status', searchParams.status);
  if (searchParams.mine) query = query.eq('analyst_id', profile.id);
  if (searchParams.from) query = query.gte('received_at', `${searchParams.from}T00:00:00+03:00`);
  if (searchParams.to) query = query.lte('received_at', `${searchParams.to}T23:59:59+03:00`);
  const q = (searchParams.q ?? '').trim().replace(/[%,()*]/g, '');
  if (q) query = query.or(`lab_no.ilike.%${q}%,sample_name.ilike.%${q}%`);

  const { data, error } = await query;

  const exportQs = new URLSearchParams({ lang });
  (['q', 'status', 'from', 'to', 'mine'] as const).forEach((k) => {
    const v = searchParams[k];
    if (v) exportQs.set(k, v);
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold">{t('lab')}</h1>
          <p className="text-sm text-slate-600">{t('lab_hint')}</p>
        </div>
        <Link href="/lab/new" className="btn-primary">+ {t('lab_new')}</Link>
      </div>

      <form method="get" className="card grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2">
          <label className="label">{t('search')}</label>
          <input className="input" name="q" defaultValue={searchParams.q ?? ''} placeholder={t('lab_no') + ' / ' + t('lab_sample_name')} />
        </div>
        <div>
          <label className="label">{t('status')}</label>
          <select className="input" name="status" defaultValue={searchParams.status ?? ''}>
            <option value="">{t('all')}</option>
            <option value="PASS">{t('pass')}</option>
            <option value="FAIL">{t('fail')}</option>
            <option value="PENDING">{t('pending')}</option>
          </select>
        </div>
        <div>
          <label className="label">{t('from')}</label>
          <input className="input" type="date" name="from" defaultValue={searchParams.from ?? ''} />
        </div>
        <div>
          <label className="label">{t('to')}</label>
          <input className="input" type="date" name="to" defaultValue={searchParams.to ?? ''} />
        </div>
        <div className="flex items-end gap-2">
          <label className="flex items-center gap-2 pb-2 text-xs">
            <input type="checkbox" name="mine" value="1" defaultChecked={!!searchParams.mine} />
            {t('lab_mine')}
          </label>
          <button className="btn-primary ms-auto">{t('search')}</button>
        </div>
      </form>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <a className="btn-secondary" href={`/api/export/lab?${exportQs.toString()}`} download>⬇ {t('export_excel')}</a>
        <span className="text-xs text-slate-500">{t('lab_export_note')}</span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('lab_no')}</th>
              <th className="th">{t('lab_received')}</th>
              <th className="th">{t('lab_sample_name')}</th>
              <th className="th">{t('product')}</th>
              <th className="th">{t('lab_analyst')}</th>
              <th className="th">{t('lab_linked')}</th>
              <th className="th">{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((s: any) => (
              <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="td font-medium" dir="ltr">
                  <Link className="text-brand-700 hover:underline" href={`/lab/${s.id}`}>{s.lab_no}</Link>
                </td>
                <td className="td whitespace-nowrap">{fmtDate(s.received_at, lang)}</td>
                <td className="td">{s.sample_name}</td>
                <td className="td">{pick(lang, s.product?.name_ar, s.product?.name_en) || '—'}</td>
                <td className="td">{s.analyst?.full_name ?? '—'}</td>
                <td className="td" dir="ltr">{s.quality_sample_no ?? '—'}</td>
                <td className="td"><StatusBadge status={s.status} lang={lang} /></td>
              </tr>
            ))}
            {!data?.length && (
              <tr><td className="td text-slate-500" colSpan={7}>{t('lab_empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">{t('limit_note')}</p>
    </div>
  );
}
