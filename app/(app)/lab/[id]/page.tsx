import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import { fmtDate, fmtNum } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import LabResultsEditor from '@/components/LabResultsEditor';
import LabDeleteButton from '@/components/LabDeleteButton';

export default async function LabSamplePage({ params }: { params: { id: string } }) {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin' && profile.role !== 'lab') redirect('/');

  const { data: s } = await supabase
    .from('lab_samples')
    .select(
      `id, lab_no, received_at, sample_name, source, notes, status, analyst_id, quality_sample_no,
       product:products(name_ar,name_en),
       analyst:profiles!lab_samples_analyst_id_fkey(full_name)`
    )
    .eq('id', params.id)
    .maybeSingle();
  if (!s) notFound();

  const [fields, results, history] = await Promise.all([
    supabase.from('lab_test_fields').select('id, code, name_ar, name_en, unit, spec_min, spec_max, is_active').order('sort_order'),
    supabase.from('lab_results').select('id, field_id, value, spec_min, spec_max, is_conforming').eq('lab_sample_id', s.id),
    supabase
      .from('lab_result_history')
      .select('id, changed_at, field_id, old_value, new_value, reason, changer:profiles!lab_result_history_changed_by_fkey(full_name)')
      .eq('lab_sample_id', s.id)
      .order('changed_at', { ascending: false })
      .limit(100),
  ]);

  const used = new Set((results.data ?? []).map((r: any) => r.field_id));
  const shown = (fields.data ?? []).filter((f: any) => f.is_active || used.has(f.id));
  const nameOf: Record<string, string> = {};
  (fields.data ?? []).forEach((f: any) => (nameOf[f.id] = pick(lang, f.name_ar, f.name_en)));

  const canEdit = profile.role === 'admin' || s.analyst_id === profile.id;

  const info: [string, string][] = [
    [t('lab_sample_name'), s.sample_name],
    [t('product'), pick(lang, (s as any).product?.name_ar, (s as any).product?.name_en) || '—'],
    [t('lab_source'), s.source ?? '—'],
    [t('lab_received'), fmtDate(s.received_at, lang)],
    [t('lab_analyst'), (s as any).analyst?.full_name ?? '—'],
    [t('lab_linked'), s.quality_sample_no ?? '—'],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/lab" className="text-sm text-slate-500 hover:underline">← {t('lab')}</Link>
        <h1 className="text-xl font-bold" dir="ltr">{s.lab_no}</h1>
        <StatusBadge status={s.status} lang={lang} big />
      </div>

      <div className="card grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {info.map(([k, v]) => (
          <div key={k}>
            <div className="text-xs text-slate-500">{k}</div>
            <div className="text-sm font-medium">{v}</div>
          </div>
        ))}
      </div>

      {!canEdit && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('lab_other_hint')}</p>}

      <LabResultsEditor
        sample={{ id: s.id, notes: s.notes }}
        fields={shown}
        results={results.data ?? []}
        canEdit={canEdit}
      />

      <div className="card overflow-x-auto">
        <h2 className="mb-2 text-sm font-semibold">{t('lab_history')}</h2>
        <table className="w-full min-w-[560px]">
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
                <td className="td">{nameOf[h.field_id] ?? '—'}</td>
                <td className="td" dir="ltr">{fmtNum(h.old_value)}</td>
                <td className="td" dir="ltr">{fmtNum(h.new_value)}</td>
                <td className="td">{h.reason}</td>
                <td className="td">{h.changer?.full_name ?? '—'}</td>
              </tr>
            ))}
            {!history.data?.length && <tr><td className="td text-slate-500" colSpan={6}>{t('no_data')}</td></tr>}
          </tbody>
        </table>
      </div>

      {profile.role === 'admin' && <LabDeleteButton id={s.id} />}
    </div>
  );
}
