'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { pick } from '@/lib/i18n';
import { parseNum, specText } from '@/lib/format';
import StatusBadge from './StatusBadge';

function nowLocalInput() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function SampleForm({ me, products, lines, stages, types, inspectors, testFields, specs }: any) {
  const { lang, t } = useLang();
  const router = useRouter();

  const [productId, setProductId] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [lineId, setLineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [typeId, setTypeId] = useState('');
  const [inspectorId, setInspectorId] = useState(me.id);
  const [sampledAt, setSampledAt] = useState(nowLocalInput());
  const [notes, setNotes] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const specFor = (fid: string) =>
    specs.find((s: any) => s.product_id === productId && s.test_field_id === fid);

  // 'ok' | 'bad' | 'invalid' | null
  const check = (fid: string) => {
    const raw = values[fid];
    if (!raw?.trim()) return null;
    const v = parseNum(raw);
    if (v === null) return 'invalid';
    const sp = specFor(fid);
    if (!sp) return null;
    const ok = (sp.min_value == null || v >= sp.min_value) && (sp.max_value == null || v <= sp.max_value);
    return ok ? 'ok' : 'bad';
  };

  const expected = useMemo(() => {
    const checks = testFields.map((f: any) => check(f.id));
    if (checks.includes('bad')) return 'FAIL';
    const any = testFields.some((f: any) => values[f.id]?.trim());
    return inspectorId && any ? 'PASS' : 'PENDING';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, productId, inspectorId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!productId) return setError(t('product_required'));
    for (const f of testFields) {
      if (check(f.id) === 'invalid') return setError(`${t('invalid_number')}: ${pick(lang, f.name_ar, f.name_en)}`);
    }

    setBusy(true);
    const supabase = createClient();
    try {
      // التشغيلة: نستخدم الموجودة أو ننشئ جديدة
      let batchId: string | null = null;
      const bn = batchNumber.trim();
      if (bn) {
        const { data: existing } = await supabase.from('batches').select('id').eq('batch_number', bn).maybeSingle();
        if (existing) batchId = existing.id;
        else {
          const { data: nb, error: be } = await supabase
            .from('batches')
            .insert({ batch_number: bn, product_id: productId, production_line_id: lineId || null })
            .select('id')
            .single();
          if (be) throw be;
          batchId = nb.id;
        }
      }

      const { data: sample, error: se } = await supabase
        .from('samples')
        .insert({
          sampled_at: new Date(sampledAt).toISOString(),
          collector_id: me.id,
          inspector_id: inspectorId || null,
          sample_type_id: typeId || null,
          product_id: productId,
          batch_id: batchId,
          production_line_id: lineId || null,
          stage_id: stageId || null,
          notes: notes.trim() || null,
        })
        .select('id')
        .single();
      if (se) throw se;

      const rows = testFields
        .filter((f: any) => values[f.id]?.trim())
        .map((f: any) => ({ sample_id: sample.id, test_field_id: f.id, value: parseNum(values[f.id]) }));
      if (rows.length) {
        const { error: re } = await supabase.from('sample_results').insert(rows);
        if (re) throw new Error(`${re.message} (sample created: ${sample.id})`);
      }

      router.push(`/samples/${sample.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? t('error'));
      setBusy(false);
    }
  }

  const sel = (items: any[]) =>
    items.map((i) => (
      <option key={i.id} value={i.id}>
        {i.full_name ?? pick(lang, i.name_ar, i.name_en)}
      </option>
    ));

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="card grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">{t('product')} *</label>
          <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)} required>
            <option value="">{t('select')}</option>
            {sel(products)}
          </select>
        </div>
        <div>
          <label className="label">{t('batch')}</label>
          <input className="input" dir="ltr" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} />
          <p className="mt-1 text-[11px] text-slate-500">{t('new_batch_hint')}</p>
        </div>
        <div>
          <label className="label">{t('sampled_at')}</label>
          <input className="input" type="datetime-local" value={sampledAt} onChange={(e) => setSampledAt(e.target.value)} required />
        </div>
        <div>
          <label className="label">{t('line')}</label>
          <select className="input" value={lineId} onChange={(e) => setLineId(e.target.value)}>
            <option value="">{t('select')}</option>
            {sel(lines)}
          </select>
        </div>
        <div>
          <label className="label">{t('stage')}</label>
          <select className="input" value={stageId} onChange={(e) => setStageId(e.target.value)}>
            <option value="">{t('select')}</option>
            {sel(stages)}
          </select>
        </div>
        <div>
          <label className="label">{t('sample_type')}</label>
          <select className="input" value={typeId} onChange={(e) => setTypeId(e.target.value)}>
            <option value="">{t('select')}</option>
            {sel(types)}
          </select>
        </div>
        <div>
          <label className="label">{t('inspector')}</label>
          <select className="input" value={inspectorId} onChange={(e) => setInspectorId(e.target.value)}>
            <option value="">{t('select')}</option>
            {sel(inspectors)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">{t('notes')} ({t('optional')})</label>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t('results')}</h2>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            {t('auto_status')}: <StatusBadge status={expected} lang={lang} />
          </div>
        </div>
        <table className="w-full min-w-[480px]">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('test')}</th>
              <th className="th">{t('spec')}</th>
              <th className="th w-40">{t('value')}</th>
              <th className="th w-8"></th>
            </tr>
          </thead>
          <tbody>
            {testFields.map((f: any) => {
              const sp = productId ? specFor(f.id) : null;
              const c = check(f.id);
              return (
                <tr key={f.id} className="border-b border-slate-100">
                  <td className="td">
                    {pick(lang, f.name_ar, f.name_en)} {f.unit && <span className="text-xs text-slate-500">({f.unit})</span>}
                  </td>
                  <td className="td text-slate-600" dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    {productId ? specText(sp?.min_value ?? null, sp?.max_value ?? null, t('no_spec')) : '—'}
                  </td>
                  <td className="td">
                    <input
                      className={`input ${c === 'bad' || c === 'invalid' ? '!border-red-500 !bg-red-50' : c === 'ok' ? '!border-emerald-500 !bg-emerald-50' : ''}`}
                      inputMode="decimal"
                      dir="ltr"
                      value={values[f.id] ?? ''}
                      onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
                    />
                  </td>
                  <td className="td text-lg">{c === 'ok' ? '✓' : c === 'bad' || c === 'invalid' ? '✗' : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>{t('cancel')}</button>
      </div>
    </form>
  );
}
