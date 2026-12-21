'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { parseNum } from '@/lib/format';
import { useLang } from '../LangProvider';

export type Col = {
  key: string;
  label: string; // مفتاح ترجمة
  type: 'text' | 'number';
  required?: boolean;
  ltr?: boolean;
  width?: string;
};

type Row = Record<string, any>;

// مدير عام لجداول الإعدادات البسيطة: إضافة / تعديل / تفعيل / حذف
export default function LookupManager({
  table,
  cols,
  rows,
  defaults,
}: {
  table: string;
  cols: Col[];
  rows: Row[];
  defaults?: Row;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [items, setItems] = useState<Row[]>(rows);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Row>({ ...(defaults ?? {}) });
  const [addErr, setAddErr] = useState<string | null>(null);

  const toDb = (r: Row) => {
    const out: Row = {};
    for (const c of cols) {
      const v = r[c.key];
      if (c.type === 'number') out[c.key] = v === '' || v == null ? null : typeof v === 'number' ? v : parseNum(String(v));
      else out[c.key] = typeof v === 'string' ? v.trim() || null : v ?? null;
    }
    return out;
  };

  const missing = (r: Row) => cols.some((c) => c.required && (r[c.key] === '' || r[c.key] == null || String(r[c.key]).trim() === ''));

  const errText = (e: any) => (e?.code === '23505' ? t('dup_code') : e?.message || 'error');

  const edit = (id: string, patch: Row) => {
    setItems((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty((d) => ({ ...d, [id]: true }));
    setMsg((m) => ({ ...m, [id]: '' }));
  };

  async function save(r: Row) {
    if (missing(r)) return setMsg((m) => ({ ...m, [r.id]: t('required_fields') }));
    setBusy(r.id);
    const { error } = await createClient()
      .from(table)
      .update({ ...toDb(r), is_active: !!r.is_active })
      .eq('id', r.id);
    setBusy(null);
    if (error) return setMsg((m) => ({ ...m, [r.id]: errText(error) }));
    setDirty((d) => ({ ...d, [r.id]: false }));
    setMsg((m) => ({ ...m, [r.id]: t('saved') }));
    router.refresh();
  }

  async function add() {
    setAddErr(null);
    if (missing(draft)) return setAddErr(t('required_fields'));
    setBusy('new');
    const { data, error } = await createClient()
      .from(table)
      .insert({ ...toDb(draft), is_active: true })
      .select('*')
      .single();
    setBusy(null);
    if (error) return setAddErr(errText(error));
    setItems((l) => [...l, data]);
    setDraft({ ...(defaults ?? {}) });
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(id);
    const { error } = await createClient().from(table).delete().eq('id', id);
    setBusy(null);
    setConfirmId(null);
    if (error) return setMsg((m) => ({ ...m, [id]: t('delete_failed') }));
    setItems((l) => l.filter((r) => r.id !== id));
    router.refresh();
  }

  const input = (c: Col, value: any, onChange: (v: string) => void) => (
    <input
      className="input"
      dir={c.ltr || c.type === 'number' ? 'ltr' : undefined}
      inputMode={c.type === 'number' ? 'decimal' : undefined}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-slate-200">
            <tr>
              {cols.map((c) => (
                <th key={c.key} className="th">
                  {t(c.label)}
                  {c.required && ' *'}
                </th>
              ))}
              <th className="th w-16">{t('active')}</th>
              <th className="th w-44"></th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td className="td text-slate-500" colSpan={cols.length + 2}>{t('no_items')}</td>
              </tr>
            )}
            {items.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 align-top">
                {cols.map((c) => (
                  <td key={c.key} className="td">{input(c, r[c.key], (v) => edit(r.id, { [c.key]: v }))}</td>
                ))}
                <td className="td">
                  <input type="checkbox" className="h-5 w-5" checked={!!r.is_active} onChange={(e) => edit(r.id, { is_active: e.target.checked })} />
                </td>
                <td className="td">
                  <div className="flex gap-2">
                    <button className="btn-primary !py-1" disabled={!dirty[r.id] || busy === r.id} onClick={() => save(r)}>
                      {busy === r.id ? t('saving') : t('save')}
                    </button>
                    {confirmId === r.id ? (
                      <button className="rounded-lg bg-red-600 px-2 py-1 text-xs text-white" onClick={() => remove(r.id)}>
                        {t('confirm_delete')}
                      </button>
                    ) : (
                      <button className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-red-700" onClick={() => setConfirmId(r.id)}>
                        {t('delete_item')}
                      </button>
                    )}
                  </div>
                  {msg[r.id] && <p className="mt-1 text-xs text-slate-600">{msg[r.id]}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 className="mb-2 text-sm font-semibold">{t('new_item')}</h3>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {cols.map((c) => (
            <label key={c.key} className="flex flex-col gap-1 text-xs text-slate-600">
              {t(c.label)}
              {c.required && ' *'}
              {input(c, draft[c.key], (v) => setDraft((d) => ({ ...d, [c.key]: v })))}
            </label>
          ))}
        </div>
        {addErr && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{addErr}</p>}
        <button className="btn-primary mt-3" disabled={busy === 'new'} onClick={add}>
          {t('add')}
        </button>
      </div>
    </div>
  );
}
