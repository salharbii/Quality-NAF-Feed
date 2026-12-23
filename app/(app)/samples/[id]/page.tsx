import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import { fmtDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import SampleEditor from '@/components/SampleEditor';
import QrPanel from '@/components/QrPanel';
import DeleteSampleButton from '@/components/DeleteSampleButton';

export default async function SampleDetail({ params }: { params: { id: string } }) {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role === 'lab') redirect('/lab');

  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();

  const { data: s } = await supabase
    .from('samples')
    .select(
      `id, sample_no, sampled_at, status, notes, corrective_actions, collector_id, inspector_id,
       product:products(name_ar,name_en),
       batch:batches(batch_number),
       line:production_lines(name_ar,name_en),
       stage:production_stages(name_ar,name_en),
       type:sample_types(name_ar,name_en),
       collector:profiles!samples_collector_id_fkey(full_name),
       inspector:profiles!samples_inspector_id_fkey(full_name)`
    )
    .eq('id', params.id)
    .maybeSingle();
  if (!s) notFound();

  const isStaff = profile.role !== 'viewer';
  const canEdit =
    profile.role === 'admin' ||
    (profile.role === 'inspector' && (s.collector_id === profile.id || s.inspector_id === profile.id));

  const [testFields, results, inspectors, qr, history] = await Promise.all([
    supabase.from('test_fields').select('id, code, name_ar, name_en, unit').eq('is_active', true).order('sort_order'),
    supabase.from('sample_results').select('id, test_field_id, value, spec_enabled, spec_min, spec_max, is_conforming').eq('sample_id', s.id),
    supabase.from('profiles').select('id, full_name').in('role', ['admin', 'inspector']).eq('is_active', true).order('full_name'),
    isStaff
      ? supabase.from('qr_codes').select('token').eq('sample_id', s.id).eq('is_active', true).maybeSingle()
      : Promise.resolve({ data: null }),
    isStaff
      ? supabase
          .from('sample_history')
          .select('id, changed_at, field_name, old_value, new_value, reason, changer:profiles!sample_history_changed_by_fkey(full_name)')
          .eq('sample_id', s.id)
          .order('changed_at', { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] }),
  ]);

  const info: [string, string][] = [
    [t('product'), pick(lang, (s as any).product?.name_ar, (s as any).product?.name_en)],
    [t('batch'), (s as any).batch?.batch_number ?? '—'],
    [t('line'), pick(lang, (s as any).line?.name_ar, (s as any).line?.name_en)],
    [t('stage'), pick(lang, (s as any).stage?.name_ar, (s as any).stage?.name_en)],
    [t('sample_type'), pick(lang, (s as any).type?.name_ar, (s as any).type?.name_en)],
    [t('sampled_at'), fmtDate(s.sampled_at, lang)],
    [t('collector'), (s as any).collector?.full_name ?? '—'],
    [t('inspector'), (s as any).inspector?.full_name ?? '—'],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/samples" className="text-sm text-slate-500 hover:underline">← {t('samples')}</Link>
        <h1 className="text-xl font-bold" dir="ltr">{s.sample_no}</h1>
        <StatusBadge status={s.status} lang={lang} big />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="card grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {info.map(([k, v]) => (
              <div key={k}>
                <div className="text-xs text-slate-500">{k}</div>
                <div className="text-sm font-medium">{v}</div>
              </div>
            ))}
          </div>

          <SampleEditor
            sample={{ id: s.id, notes: s.notes, corrective_actions: s.corrective_actions, inspector_id: s.inspector_id }}
            testFields={testFields.data ?? []}
            results={results.data ?? []}
            inspectors={inspectors.data ?? []}
            canEdit={canEdit}
          />
        </div>

        <div className="flex flex-col gap-4">
          {isStaff && qr.data?.token && (
            <QrPanel sampleId={s.id} token={qr.data.token} isAdmin={profile.role === 'admin'} />
          )}
          {profile.role === 'admin' && <DeleteSampleButton sampleId={s.id} sampleNo={s.sample_no} />}
        </div>
      </div>

      {isStaff && (
        <div className="card overflow-x-auto">
          <h2 className="mb-2 text-sm font-semibold">{t('history')}</h2>
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="th">{t('when')}</th>
                <th className="th">{t('field')}</th>
                <th className="th">{t('old_value')}</th>
                <th className="th">{t('new_value')}</th>
                <th className="th">{t('reason')}</th>
                <th className="th">{t('by')}</th>
              </tr>
            </thead>
            <tbody>
              {(history.data ?? []).map((h: any) => (
                <tr key={h.id} className="border-b border-slate-100">
                  <td className="td whitespace-nowrap">{fmtDate(h.changed_at, lang)}</td>
                  <td className="td" dir="ltr">{h.field_name}</td>
                  <td className="td" dir="ltr">{h.old_value ?? '—'}</td>
                  <td className="td" dir="ltr">{h.new_value ?? '—'}</td>
                  <td className="td">{h.reason}</td>
                  <td className="td">{h.changer?.full_name ?? '—'}</td>
                </tr>
              ))}
              {!history.data?.length && (
                <tr><td className="td text-slate-500" colSpan={6}>{t('no_data')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
