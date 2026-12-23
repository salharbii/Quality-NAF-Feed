import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { userIdFromToken } from '@/lib/session';
import { buildXlsx, S, type Cell } from '@/lib/xlsx';
import { TZ } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const fmt = (d: string | null) =>
  d
    ? new Date(d).toLocaleString('en-CA', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')
    : '';

export async function GET(req: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!userIdFromToken(session?.access_token)) return new NextResponse('unauthorized', { status: 401 });

  const sp = new URL(req.url).searchParams;
  const en = sp.get('lang') === 'en';
  const nm = (o: any) => (en ? o?.name_en || o?.name_ar : o?.name_ar) ?? '';

  let query = supabase
    .from('samples')
    .select(
      `id, sample_no, sampled_at, status, notes, corrective_actions,
       product:products(name_ar,name_en),
       batch:batches(batch_number),
       line:production_lines(name_ar,name_en),
       stage:production_stages(name_ar,name_en),
       stype:sample_types(name_ar,name_en),
       collector:profiles!samples_collector_id_fkey(full_name),
       inspector:profiles!samples_inspector_id_fkey(full_name)`
    )
    .order('sampled_at', { ascending: false })
    .limit(5000);

  const status = sp.get('status'), product = sp.get('product'), line = sp.get('line'), from = sp.get('from'), to = sp.get('to');
  if (status) query = query.eq('status', status);
  if (product) query = query.eq('product_id', product);
  if (line) query = query.eq('production_line_id', line);
  if (from) query = query.gte('sampled_at', `${from}T00:00:00+03:00`);
  if (to) query = query.lte('sampled_at', `${to}T23:59:59+03:00`);
  const q = (sp.get('q') ?? '').trim().replace(/[%,()*]/g, '');
  if (q) {
    const { data: bs } = await supabase.from('batches').select('id').ilike('batch_number', `%${q}%`).limit(50);
    const ids = (bs ?? []).map((b: any) => b.id);
    query = query.or(ids.length ? `sample_no.ilike.%${q}%,batch_id.in.(${ids.join(',')})` : `sample_no.ilike.%${q}%`);
  }

  const [{ data: samples, error }, { data: fields }] = await Promise.all([
    query,
    supabase.from('test_fields').select('id, name_ar, name_en, unit, sort_order').eq('is_active', true).order('sort_order'),
  ]);
  if (error) return new NextResponse(error.message, { status: 400 });

  const ids = (samples ?? []).map((s: any) => s.id);
  const results: any[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase
      .from('sample_results')
      .select('sample_id, test_field_id, value, is_conforming')
      .in('sample_id', ids.slice(i, i + 200));
    results.push(...(data ?? []));
  }
  const byKey = new Map<string, any>();
  for (const r of results) byKey.set(`${r.sample_id}|${r.test_field_id}`, r);

  const L = en
    ? { sheet: 'Samples', sum: 'Summary', no: 'Sample No', date: 'Date & time', product: 'Product', batch: 'Batch', line: 'Line', stage: 'Stage', type: 'Sample type', col: 'Collector', insp: 'Inspector', status: 'Status', notes: 'Notes', actions: 'Corrective actions', PASS: 'PASS', FAIL: 'FAIL', PENDING: 'PENDING', total: 'Total samples', rate: 'Pass rate (of decided)', title: 'Samples report' }
    : { sheet: 'العينات', sum: 'الملخص', no: 'رقم العينة', date: 'التاريخ والوقت', product: 'الصنف', batch: 'الباتش', line: 'خط الإنتاج', stage: 'المرحلة', type: 'نوع العينة', col: 'جامع العينة', insp: 'الفاحص', status: 'الحالة', notes: 'ملاحظات', actions: 'الإجراءات التصحيحية', PASS: 'مطابقة', FAIL: 'غير مطابقة', PENDING: 'قيد الفحص', total: 'إجمالي العينات', rate: 'نسبة المطابقة (من المحسومة)', title: 'تقرير العينات' };
  const st = (s: string) => ({ v: (L as any)[s] ?? s, s: s === 'PASS' ? S.pass : s === 'FAIL' ? S.fail : S.pending });

  const head: Cell[] = [L.no, L.date, L.product, L.batch, L.line, L.stage, L.type, L.col, L.insp, L.status,
    ...(fields ?? []).map((f: any) => `${nm(f)}${f.unit ? ` (${f.unit})` : ''}`), L.notes, L.actions].map((v) => ({ v, s: S.head }));
  const rows: Cell[][] = [head];
  const cnt = { PASS: 0, FAIL: 0, PENDING: 0 } as Record<string, number>;
  for (const s of (samples ?? []) as any[]) {
    cnt[s.status] = (cnt[s.status] ?? 0) + 1;
    rows.push([
      { v: s.sample_no, s: S.center }, { v: fmt(s.sampled_at), s: S.center }, nm(s.product), { v: s.batch?.batch_number ?? '', s: S.center },
      nm(s.line), nm(s.stage), nm(s.stype), s.collector?.full_name ?? '', s.inspector?.full_name ?? '', st(s.status),
      ...(fields ?? []).map((f: any): Cell => {
        const r = byKey.get(`${s.id}|${f.id}`);
        if (!r || r.value === null) return { v: '', s: S.center };
        return { v: Number(r.value), s: r.is_conforming === false ? S.fail : S.center };
      }),
      s.notes ?? '', s.corrective_actions ?? '',
    ]);
  }
  const decided = cnt.PASS + cnt.FAIL;
  const total = (samples ?? []).length;
  const summary: Cell[][] = [
    [{ v: L.title, s: S.title }],
    [],
    [{ v: L.total, s: S.head }, { v: total, s: S.center }],
    [{ v: L.PASS, s: S.pass }, { v: cnt.PASS, s: S.center }],
    [{ v: L.FAIL, s: S.fail }, { v: cnt.FAIL, s: S.center }],
    [{ v: L.PENDING, s: S.pending }, { v: cnt.PENDING, s: S.center }],
    [{ v: L.rate, s: S.head }, { v: decided ? `${((cnt.PASS / decided) * 100).toFixed(1)}%` : '—', s: S.center }],
  ];

  const buf = buildXlsx([
    { name: L.sheet, rows, freezeHeader: true, rtl: !en, widths: [16, 17, 22, 14, 18, 16, 14, 18, 18, 14, ...(fields ?? []).map(() => 13), 30, 30] },
    { name: L.sum, rows: summary, rtl: !en, widths: [30, 16] },
  ]);
  const stamp = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="samples-${stamp}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
