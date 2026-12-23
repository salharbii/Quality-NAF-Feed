import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr, pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import SamplesTable from '@/components/SamplesTable';

type SP = { q?: string; status?: string; product?: string; line?: string; from?: string; to?: string };

export default async function SamplesPage({ searchParams }: { searchParams: SP }) {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role === 'lab') redirect('/lab');

  const [{ data: products }, { data: lines }] = await Promise.all([
    supabase.from('products').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
    supabase.from('production_lines').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
  ]);

  let query = supabase
    .from('samples')
    .select(
      `id, sample_no, sampled_at, status,
       product:products(name_ar,name_en),
       batch:batches(batch_number),
       line:production_lines(name_ar,name_en),
       collector:profiles!samples_collector_id_fkey(full_name),
       inspector:profiles!samples_inspector_id_fkey(full_name)`
    )
    .order('sampled_at', { ascending: false })
    .limit(200);

  if (searchParams.status) query = query.eq('status', searchParams.status);
  if (searchParams.product) query = query.eq('product_id', searchParams.product);
  if (searchParams.line) query = query.eq('production_line_id', searchParams.line);
  if (searchParams.from) query = query.gte('sampled_at', `${searchParams.from}T00:00:00+03:00`);
  if (searchParams.to) query = query.lte('sampled_at', `${searchParams.to}T23:59:59+03:00`);

  if (searchParams.q?.trim()) {
    const q = searchParams.q.trim().replace(/[%,()*]/g, '');
    if (q) {
      const { data: bs } = await supabase.from('batches').select('id').ilike('batch_number', `%${q}%`).limit(50);
      const ids = (bs ?? []).map((b: any) => b.id);
      query = query.or(
        ids.length ? `sample_no.ilike.%${q}%,batch_id.in.(${ids.join(',')})` : `sample_no.ilike.%${q}%`
      );
    }
  }

  const { data, error } = await query;

  const exportQs = new URLSearchParams({ lang });
  (['q', 'status', 'product', 'line', 'from', 'to'] as const).forEach((k) => {
    const v = searchParams[k];
    if (v) exportQs.set(k, v);
  });

  const rows = (data ?? []).map((s: any) => ({
    id: s.id,
    sample_no: s.sample_no,
    sampled_at: s.sampled_at,
    status: s.status,
    product: pick(lang, s.product?.name_ar, s.product?.name_en),
    batch: s.batch?.batch_number ?? '—',
    line: pick(lang, s.line?.name_ar, s.line?.name_en),
    collector: s.collector?.full_name ?? '—',
    inspector: s.inspector?.full_name ?? '—',
  }));

  return (
    <div className="flex flex-col gap-4">
      <form method="get" className="card grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="col-span-2">
          <label className="label">{t('search')}</label>
          <input className="input" name="q" defaultValue={searchParams.q ?? ''} placeholder={t('search_ph')} />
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
          <label className="label">{t('product')}</label>
          <select className="input" name="product" defaultValue={searchParams.product ?? ''}>
            <option value="">{t('all')}</option>
            {(products ?? []).map((p: any) => (
              <option key={p.id} value={p.id}>{pick(lang, p.name_ar, p.name_en)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t('line')}</label>
          <select className="input" name="line" defaultValue={searchParams.line ?? ''}>
            <option value="">{t('all')}</option>
            {(lines ?? []).map((l: any) => (
              <option key={l.id} value={l.id}>{pick(lang, l.name_ar, l.name_en)}</option>
            ))}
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
        <div className="flex items-end">
          <button className="btn-primary w-full">{t('search')}</button>
        </div>
      </form>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <a className="btn-secondary" href={`/api/export/samples?${exportQs.toString()}`} download>
          ⬇ {t('export_excel')}
        </a>
        <span className="text-xs text-slate-500">{t('export_note')}</span>
      </div>
      <SamplesTable rows={rows} canPrint={profile.role !== 'viewer'} canDelete={profile.role === 'admin'} />
      <p className="text-xs text-slate-500">{t('limit_note')}</p>
    </div>
  );
}
