import { createClient } from '@supabase/supabase-js';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { fmtDate, fmtNum, specText } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import LangToggle from '@/components/LangToggle';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

export default async function PublicSamplePage({ params }: { params: { token: string } }) {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const { data: s } = await supabase.rpc('get_sample_by_token', { p_token: params.token });

  if (!s) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-lg font-semibold text-red-700">{t('qr_not_found')}</p>
        <LangToggle />
      </main>
    );
  }

  const info: [string, string][] = [
    [t('product'), pick(lang, s.product?.ar, s.product?.en)],
    [t('batch'), s.batch_number ?? '—'],
    [t('line'), pick(lang, s.line?.ar, s.line?.en)],
    [t('stage'), pick(lang, s.stage?.ar, s.stage?.en)],
    [t('sample_type'), pick(lang, s.sample_type?.ar, s.sample_type?.en)],
    [t('sampled_at'), fmtDate(s.sampled_at, lang)],
    [t('collector'), s.collector ?? '—'],
    [t('inspector'), s.inspector ?? '—'],
  ];

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 px-4 py-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500">{s.factory_name || t('app_name')}</div>
          <h1 className="text-lg font-bold">{t('public_title')}</h1>
        </div>
        <LangToggle />
      </div>

      <div className="card flex items-center justify-between">
        <span className="text-lg font-bold" dir="ltr">{s.sample_no}</span>
        <StatusBadge status={s.status} lang={lang} big />
      </div>

      <div className="card grid grid-cols-2 gap-x-4 gap-y-3">
        {info.map(([k, v]) => (
          <div key={k}>
            <div className="text-xs text-slate-500">{k}</div>
            <div className="text-sm font-medium">{v}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 text-sm font-semibold">{t('results')}</h2>
        <table className="w-full">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('test')}</th>
              <th className="th">{t('value')}</th>
              <th className="th">{t('spec')}</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {(s.results ?? []).map((r: any) => (
              <tr key={r.code} className="border-b border-slate-100">
                <td className="td">{pick(lang, r.name_ar, r.name_en)}</td>
                <td className="td" dir="ltr">{fmtNum(r.value)} {r.unit ?? ''}</td>
                <td className="td text-slate-600" dir="ltr">
                  {r.spec_min == null && r.spec_max == null ? '—' : specText(r.spec_min, r.spec_max, '—')}
                </td>
                <td className="td">
                  {r.is_conforming === true && <span className="text-emerald-700">✓</span>}
                  {r.is_conforming === false && <span className="font-bold text-red-700">✗</span>}
                </td>
              </tr>
            ))}
            {!(s.results ?? []).length && (
              <tr><td className="td text-slate-500" colSpan={4}>{t('no_data')}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {(s.notes || s.corrective_actions) && (
        <div className="card flex flex-col gap-2 text-sm">
          {s.notes && (<div><div className="text-xs text-slate-500">{t('notes')}</div>{s.notes}</div>)}
          {s.corrective_actions && (<div><div className="text-xs text-slate-500">{t('corrective_actions')}</div>{s.corrective_actions}</div>)}
        </div>
      )}
    </main>
  );
}
