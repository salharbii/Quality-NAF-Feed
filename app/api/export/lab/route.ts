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
  const uid = userIdFromToken(session?.access_token);
  if (!uid) return new NextResponse('unauthorized', { status: 401 });

  const sp = new URL(req.url).searchParams;
  const en = sp.get('lang') === 'en';
  const nm = (o: any) => (en ? o?.name_en || o?.name_ar : o?.name_ar) ?? '';

  let query = supabase
    .from('lab_samples')
    .select(
      `id, lab_no, received_at, sample_name, source, notes, status, quality_sample_no,
       product:products(name_ar,name_en),
       analyst:profiles!lab_samples_analyst_id_fkey(full_name)`
    )
    .order('received_at', { ascending: false })
    .limit(5000);

  const status = sp.get('status'), from = sp.get('from'), to = sp.get('to');
  if (status) query = query.eq('status', status);
  if (sp.get('mine')) query = query.eq('analyst_id', uid);
  if (from) query = query.gte('received_at', `${from}T00:00:00+03:00`);
  if (to) query = query.lte('received_at', `${to}T23:59:59+03:00`);
  const q = (sp.get('q') ?? '').trim().replace(/[%,()*]/g, '');
  if (q) query = query.or(`lab_no.ilike.%${q}%,sample_name.ilike.%${q}%`);

  const [{ data: samples, error }, { data: fields }] = await Promise.all([
    query,
    supabase.from('lab_test_fields').select('id, name_ar, name_en, unit, sort_order').eq('is_active', true).order('sort_order'),
  ]);
  if (error) return new NextResponse(error.message, { status: 400 });

  const ids = (samples ?? []).map((s: any) => s.id);
  const results: any[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase
      .from('lab_results')
      .select('lab_sample_id, field_id, value, is_conforming')
      .in('lab_sample_id', ids.slice(i, i + 200));
    results.push(...(data ?? []));
  }
  const byKey = new Map<string, any>();
  for (const r of results) byKey.set(`${r.lab_sample_id}|${r.field_id}`, r);

  const L = en
    ? { sheet: 'Lab samples', sum: 'Summary', no: 'Sample No', date: 'Received', name: 'Sample', product: 'Product', source: 'Source', analyst: 'Analyst', linked: 'Quality sample', status: 'Status', notes: 'Notes', PASS: 'PASS', FAIL: 'FAIL', PENDING: 'PENDING', total: 'Total samples', rate: 'Pass rate (of decided)', title: 'Laboratory report' }
    : { sheet: 'عينات المختبر', sum: 'الملخص', no: 'رقم العينة', date: 'تاريخ الاستلام', name: 'العينة', product: 'الصنف', source: 'المصدر', analyst: 'المحلل', linked: 'عينة الجودة', status: 'الحالة', notes: 'ملاحظات', PASS: 'مطابقة', FAIL: 'غير مطابقة', PENDING: 'قيد الفحص', total: 'إجمالي العينات', rate: 'نسبة المطابقة (من المحسومة)', title: 'تقرير المختبر' };
  const st = (s: string) => ({ v: (L as any)[s] ?? s, s: s === 'PASS' ? S.pass : s === 'FAIL' ? S.fail : S.pending });

  const head: Cell[] = [L.no, L.date, L.name, L.product, L.source, L.analyst, L.linked, L.status,
    ...(fields ?? []).map((f: any) => `${nm(f)}${f.unit ? ` (${f.unit})` : ''}`), L.notes].map((v) => ({ v, s: S.head }));
  const rows: Cell[][] = [head];
  const cnt = { PASS: 0, FAIL: 0, PENDING: 0 } as Record<string, number>;
  for (const s of (samples ?? []) as any[]) {
    cnt[s.status] = (cnt[s.status] ?? 0) + 1;
    rows.push([
      { v: s.lab_no, s: S.center }, { v: fmt(s.received_at), s: S.center }, s.sample_name, nm(s.product), s.source ?? '',
      s.analyst?.full_name ?? '', { v: s.quality_sample_no ?? '', s: S.center }, st(s.status),
      ...(fields ?? []).map((f: any): Cell => {
        const r = byKey.get(`${s.id}|${f.id}`);
        if (!r || r.value === null) return { v: '', s: S.center };
        return { v: Number(r.value), s: r.is_conforming === false ? S.fail : S.center };
      }),
      s.notes ?? '',
    ]);
  }
  const decided = cnt.PASS + cnt.FAIL;
  const summary: Cell[][] = [
    [{ v: L.title, s: S.title }], [],
    [{ v: L.total, s: S.head }, { v: (samples ?? []).length, s: S.center }],
    [{ v: L.PASS, s: S.pass }, { v: cnt.PASS, s: S.center }],
    [{ v: L.FAIL, s: S.fail }, { v: cnt.FAIL, s: S.center }],
    [{ v: L.PENDING, s: S.pending }, { v: cnt.PENDING, s: S.center }],
    [{ v: L.rate, s: S.head }, { v: decided ? `${((cnt.PASS / decided) * 100).toFixed(1)}%` : '—', s: S.center }],
  ];

  const buf = buildXlsx([
    { name: L.sheet, rows, freezeHeader: true, rtl: !en, widths: [16, 17, 26, 20, 16, 18, 16, 14, ...(fields ?? []).map(() => 13), 30] },
    { name: L.sum, rows: summary, rtl: !en, widths: [30, 16] },
  ]);
  const stamp = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="lab-${stamp}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
