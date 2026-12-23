import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { pick } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import { fmtLabelDate } from '@/lib/format';
import LabelSheet from '@/components/LabelSheet';

export default async function LabelsPage({ searchParams }: { searchParams: { ids?: string } }) {
  const lang = getLang();
  const { supabase, profile } = await requireProfile();
  if (profile.role === 'lab') redirect('/lab');
  if (profile.role === 'viewer') redirect('/samples');

  const ids = (searchParams.ids ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => /^[0-9a-f-]{36}$/i.test(x))
    .slice(0, 200);

  const [{ data: samples }, { data: qrs }, { data: setting }] = await Promise.all([
    ids.length
      ? supabase
          .from('samples')
          .select('id, sample_no, sampled_at, product:products(name_ar,name_en), batch:batches(batch_number), inspector:profiles!samples_inspector_id_fkey(full_name)')
          .in('id', ids)
      : Promise.resolve({ data: [] as any[] }),
    ids.length
      ? supabase.from('qr_codes').select('sample_id, token').in('sample_id', ids).eq('is_active', true)
      : Promise.resolve({ data: [] as any[] }),
    supabase.from('app_settings').select('value').eq('key', 'label_default_size').maybeSingle(),
  ]);

  const tokenOf = new Map((qrs ?? []).map((q: any) => [q.sample_id, q.token]));
  const labels = ids
    .map((id) => (samples ?? []).find((s: any) => s.id === id))
    .filter(Boolean)
    .map((s: any) => ({
      id: s.id,
      sample_no: s.sample_no,
      date: fmtLabelDate(s.sampled_at),
      inspector: s.inspector?.full_name ?? '',
      product: pick(lang, s.product?.name_ar, s.product?.name_en),
      batch: s.batch?.batch_number ?? '',
      token: tokenOf.get(s.id) ?? '',
    }))
    .filter((l) => l.token);

  const defaultSize = setting?.value === '60x40' ? '60x40' : '50x30';
  return <LabelSheet labels={labels} defaultSize={defaultSize} />;
}
