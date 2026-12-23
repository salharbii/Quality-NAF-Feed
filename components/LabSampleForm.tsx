'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { pick } from '@/lib/i18n';
import { parseNum, specText } from '@/lib/format';

export default function LabSampleForm({ products, fields, meId }: { products: any[]; fields: any[]; meId: string }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const [name, setName] = useState('');
  const [productId, setProductId] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [qNo, setQNo] = useState('');
  const [linked, setLinked] = useState<any | null>(null);
  const [linkMsg, setLinkMsg] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function findQ() {
    setLinkMsg(null);
    setLinked(null);
    if (!qNo.trim()) return;
    const { data, error } = await createClient().rpc('lab_find_quality_sample', { p_no: qNo });
    if (error) return setLinkMsg(error.message);
    if (!data) return setLinkMsg(t('lab_not_found'));
    setLinked(data);
    if (!name.trim()) setName(`${data.product_name ?? ''} — ${data.sample_no}`.trim());
    if (!productId && data.product_id) setProductId(data.product_id);
  }

  async function save() {
    setErr(null);
    if (!name.trim()) return setErr(t('required_fields'));
    const toInsert: { field_id: string; value: number }[] = [];
    for (const f of fields) {
      const raw = values[f.id];
      if (!raw?.trim()) continue;
      const v = parseNum(raw);
      if (v === null) return setErr(`${t('invalid_number')}: ${pick(lang, f.name_ar, f.name_en)}`);
      toInsert.push({ field_id: f.id, value: v });
    }
    setBusy(true);
    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from('lab_samples')
        .insert({
          analyst_id: meId,
          sample_name: name.trim(),
          product_id: productId || null,
          source: source.trim() || null,
          notes: notes.trim() || null,
          quality_sample_id: linked?.id ?? null,
          quality_sample_no: linked?.sample_no ?? null,
        })
        .select('id')
        .single();
      if (error || !data) throw error ?? new Error('insert failed');
      if (toInsert.length) {
        const { error: e2 } = await supabase.from('lab_results').insert(toInsert.map((r) => ({ ...r, lab_sample_id: data.id })));
        if (e2) throw e2;
      }
      router.push(`/lab/${data.id}`);
      router.refresh();
    } catch (e: any) {
      setErr(e?.message ?? t('error'));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-bold">{t('lab_new')}</h1>

      <div className="card grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">{t('lab_sample_name')} *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">{t('product')}</label>
          <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">{t('select')}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{pick(lang, p.name_ar, p.name_en)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t('lab_source')}</label>
          <input className="input" value={source} onChange={(e) => setSource(e.target.value)} />
        </div>

        <div className="sm:col-span-2">
          <label className="label">{t('lab_link_q')}</label>
          <div className="flex gap-2">
            <input className="input" dir="ltr" placeholder={t('lab_link_ph')} value={qNo} onChange={(e) => setQNo(e.target.value)} />
            <button type="button" className="btn-secondary shrink-0" onClick={findQ}>{t('search')}</button>
          </div>
          {linkMsg && <p className="mt-1 text-xs text-red-700">{linkMsg}</p>}
          {linked && (
            <p className="mt-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              ✓ {t('lab_linked')}: <b dir="ltr">{linked.sample_no}</b> — {linked.product_name ?? ''} {linked.batch ? `· ${linked.batch}` : ''}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="label">{t('notes')}</label>
          <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 text-sm font-semibold">{t('lab_results_now')}</h2>
        <table className="w-full min-w-[420px]">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('test')}</th>
              <th className="th">{t('spec')}</th>
              <th className="th w-40">{t('value')}</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.id} className="border-b border-slate-100">
                <td className="td">{pick(lang, f.name_ar, f.name_en)} {f.unit && <span className="text-xs text-slate-500">({f.unit})</span>}</td>
                <td className="td text-slate-600" dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                  {specText(f.spec_min, f.spec_max, t('no_spec'))}
                </td>
                <td className="td">
                  <input
                    className="input"
                    inputMode="decimal"
                    dir="ltr"
                    value={values[f.id] ?? ''}
                    onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
                  />
                </td>
              </tr>
            ))}
            {!fields.length && <tr><td className="td text-slate-500" colSpan={3}>{t('no_items')}</td></tr>}
          </tbody>
        </table>
      </div>

      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div>
        <button className="btn-primary" disabled={busy} onClick={save}>{busy ? t('saving') : t('save')}</button>
      </div>
    </div>
  );
}
