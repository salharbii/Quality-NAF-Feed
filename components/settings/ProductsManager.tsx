'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { parseNum } from '@/lib/format';
import { pick } from '@/lib/i18n';
import { useLang } from '../LangProvider';

type Product = { id: string; code: string | null; name_ar: string; name_en: string | null; is_active: boolean; is_demo?: boolean };
type Field = { id: string; name_ar: string; name_en: string | null; unit: string | null };
type Spec = { product_id: string; test_field_id: string; min_value: number | null; max_value: number | null; is_active: boolean };
type SpecRow = { on: boolean; min: string; max: string };

export default function ProductsManager({ products, fields, specs, meId }: { products: Product[]; fields: Field[]; specs: Spec[]; meId: string }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const [list, setList] = useState<Product[]>(products);
  const [sel, setSel] = useState<string | null>(products[0]?.id ?? null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ code: '', name_ar: '', name_en: '' });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);

  const initial = (pid: string | null): Record<string, SpecRow> => {
    const m: Record<string, SpecRow> = {};
    for (const f of fields) {
      const s = specs.find((x) => x.product_id === pid && x.test_field_id === f.id);
      m[f.id] = { on: !!s?.is_active, min: s?.min_value != null ? String(s.min_value) : '', max: s?.max_value != null ? String(s.max_value) : '' };
    }
    return m;
  };
  const [rows, setRows] = useState<Record<string, SpecRow>>(initial(products[0]?.id ?? null));
  const product = useMemo(() => list.find((p) => p.id === sel) ?? null, [list, sel]);

  function choose(id: string) {
    setSel(id);
    setRows(initial(id));
    setErr(null);
    setOk(null);
  }

  async function addProduct() {
    setErr(null);
    if (!form.name_ar.trim()) return setErr(t('required_fields'));
    setBusy(true);
    const { data, error } = await createClient()
      .from('products')
      .insert({ code: form.code.trim() || null, name_ar: form.name_ar.trim(), name_en: form.name_en.trim() || null, is_active: true })
      .select('*')
      .single();
    setBusy(false);
    if (error) return setErr(error.code === '23505' ? t('dup_code') : error.message);
    setList((l) => [...l, data]);
    setForm({ code: '', name_ar: '', name_en: '' });
    setAdding(false);
    setSel(data.id);
    setRows(initial(data.id));
    router.refresh();
  }

  async function saveProduct(patch: Partial<Product>) {
    if (!product) return;
    const next = { ...product, ...patch };
    if (!next.name_ar.trim()) return setErr(t('required_fields'));
    setBusy(true);
    const { error } = await createClient()
      .from('products')
      .update({ code: next.code?.trim() || null, name_ar: next.name_ar.trim(), name_en: next.name_en?.trim() || null, is_active: next.is_active })
      .eq('id', product.id);
    setBusy(false);
    if (error) return setErr(error.code === '23505' ? t('dup_code') : error.message);
    setList((l) => l.map((p) => (p.id === product.id ? next : p)));
    setErr(null);
    setOk(t('saved'));
    router.refresh();
  }

  async function saveSpecs() {
    if (!product) return;
    setErr(null);
    setOk(null);
    const payload: any[] = [];
    for (const f of fields) {
      const r = rows[f.id];
      const min = r.min.trim() === '' ? null : parseNum(r.min);
      const max = r.max.trim() === '' ? null : parseNum(r.max);
      if ((r.min.trim() !== '' && min === null) || (r.max.trim() !== '' && max === null)) return setErr(`${pick(lang, f.name_ar, f.name_en)}: ${t('invalid_number')}`);
      if (min !== null && max !== null && min > max) return setErr(`${pick(lang, f.name_ar, f.name_en)}: ${t('min_gt_max')}`);
      // نحفظ الحقل إن كان مفعّلًا أو له سجل سابق (لإيقافه)
      const existed = specs.some((s) => s.product_id === product.id && s.test_field_id === f.id);
      if (r.on || existed) {
        payload.push({ product_id: product.id, test_field_id: f.id, min_value: min, max_value: max, is_active: r.on, updated_by: meId, updated_at: new Date().toISOString() });
      }
    }
    if (payload.length === 0) return setOk(t('specs_saved'));
    setBusy(true);
    const { error } = await createClient().from('quality_specifications').upsert(payload, { onConflict: 'product_id,test_field_id' });
    setBusy(false);
    if (error) return setErr(error.message);
    setOk(t('specs_saved'));
    router.refresh();
  }

  const setRow = (id: string, patch: Partial<SpecRow>) => {
    setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));
    setOk(null);
  };

  return (
    <div className="grid gap-3 md:grid-cols-[260px_1fr]">
      <div className="card flex flex-col gap-2">
        <button className="btn-primary" onClick={() => { setAdding((a) => !a); setErr(null); }}>
          + {t('new_product')}
        </button>
        {adding && (
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200 p-2">
            <input className="input" placeholder={`${t('name_ar')} *`} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
            <input className="input" dir="ltr" placeholder={t('name_en')} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            <input className="input" dir="ltr" placeholder={t('code_col')} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <button className="btn-primary" disabled={busy} onClick={addProduct}>{t('add')}</button>
          </div>
        )}
        <ul className="flex flex-col gap-1">
          {list.length === 0 && <li className="text-sm text-slate-500">{t('no_items')}</li>}
          {list.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => choose(p.id)}
                className={`w-full rounded-lg px-3 py-2 text-start text-sm ${sel === p.id ? 'bg-emerald-50 font-semibold text-emerald-800' : 'hover:bg-slate-100'} ${p.is_active ? '' : 'opacity-50'}`}
              >
                {pick(lang, p.name_ar, p.name_en)}
                {p.code && <span className="ms-2 text-xs text-slate-500" dir="ltr">{p.code}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card flex flex-col gap-3">
        {!product && <p className="text-sm text-slate-500">{t('select_product')}</p>}
        {product && (
          <>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <label className="flex flex-col gap-1 text-xs text-slate-600">{t('name_ar')} *
                <input className="input" value={product.name_ar} onChange={(e) => setList((l) => l.map((p) => (p.id === product.id ? { ...p, name_ar: e.target.value } : p)))} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-600">{t('name_en')}
                <input className="input" dir="ltr" value={product.name_en ?? ''} onChange={(e) => setList((l) => l.map((p) => (p.id === product.id ? { ...p, name_en: e.target.value } : p)))} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-600">{t('code_col')}
                <input className="input" dir="ltr" value={product.code ?? ''} onChange={(e) => setList((l) => l.map((p) => (p.id === product.id ? { ...p, code: e.target.value } : p)))} />
              </label>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" className="h-5 w-5" checked={product.is_active} onChange={(e) => saveProduct({ is_active: e.target.checked })} />
                {t('active')}
              </label>
            </div>
            <div>
              <button className="btn-primary !py-1" disabled={busy} onClick={() => saveProduct({})}>{t('save')}</button>
            </div>

            <hr className="border-slate-200" />
            <p className="text-xs text-slate-500">{t('specs_hint')}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className="th w-16">{t('spec_on')}</th>
                    <th className="th">{t('test_field')}</th>
                    <th className="th w-32">{t('min_value')}</th>
                    <th className="th w-32">{t('max_value')}</th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map((f) => {
                    const r = rows[f.id] ?? { on: false, min: '', max: '' };
                    return (
                      <tr key={f.id} className="border-b border-slate-100">
                        <td className="td"><input type="checkbox" className="h-5 w-5" checked={r.on} onChange={(e) => setRow(f.id, { on: e.target.checked })} /></td>
                        <td className="td">{pick(lang, f.name_ar, f.name_en)} {f.unit && <span className="text-xs text-slate-500">({f.unit})</span>}</td>
                        <td className="td"><input className="input" dir="ltr" inputMode="decimal" disabled={!r.on} value={r.min} onChange={(e) => setRow(f.id, { min: e.target.value })} /></td>
                        <td className="td"><input className="input" dir="ltr" inputMode="decimal" disabled={!r.on} value={r.max} onChange={(e) => setRow(f.id, { max: e.target.value })} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div>
              <button className="btn-primary" disabled={busy} onClick={saveSpecs}>{busy ? t('saving') : t('save_specs')}</button>
            </div>
          </>
        )}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        {ok && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{ok}</p>}
      </div>
    </div>
  );
}
