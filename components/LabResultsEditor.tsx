'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { pick } from '@/lib/i18n';
import { fmtNum, parseNum, specText } from '@/lib/format';

export default function LabResultsEditor({ sample, fields, results, canEdit }: any) {
  const { lang, t } = useLang();
  const router = useRouter();

  const byField: Record<string, any> = {};
  results.forEach((r: any) => (byField[r.field_id] = r));
  const initial: Record<string, string> = {};
  fields.forEach((f: any) => (initial[f.id] = byField[f.id]?.value != null ? String(byField[f.id].value) : ''));

  const [values, setValues] = useState(initial);
  const [notes, setNotes] = useState(sample.notes ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setMsg(null);
    const updates: { id: string; value: number }[] = [];
    const inserts: { field_id: string; value: number }[] = [];
    for (const f of fields) {
      const raw = values[f.id];
      if (!raw?.trim()) continue;
      const v = parseNum(raw);
      if (v === null) return setMsg({ ok: false, text: `${t('invalid_number')}: ${pick(lang, f.name_ar, f.name_en)}` });
      const ex = byField[f.id];
      if (ex) {
        if (Number(ex.value) !== v) updates.push({ id: ex.id, value: v });
      } else inserts.push({ field_id: f.id, value: v });
    }
    const notesChanged = (notes || '') !== (sample.notes ?? '');
    if (!updates.length && !inserts.length && !notesChanged) return setMsg({ ok: false, text: t('nothing_changed') });
    if (updates.length && !reason.trim()) return setMsg({ ok: false, text: t('reason_required') });

    setBusy(true);
    const supabase = createClient();
    try {
      for (const u of updates) {
        const { error } = await supabase.from('lab_results').update({ value: u.value, change_reason: reason.trim() }).eq('id', u.id);
        if (error) throw error;
      }
      if (inserts.length) {
        const { error } = await supabase.from('lab_results').insert(inserts.map((i) => ({ ...i, lab_sample_id: sample.id })));
        if (error) throw error;
      }
      if (notesChanged) {
        const { error } = await supabase.from('lab_samples').update({ notes: notes.trim() || null }).eq('id', sample.id);
        if (error) throw error;
      }
      setReason('');
      setMsg({ ok: true, text: t('saved') });
      router.refresh();
    } catch (e: any) {
      setMsg({ ok: false, text: e?.message ?? t('error') });
    }
    setBusy(false);
  }

  return (
    <div className="card flex flex-col gap-4">
      <div className="overflow-x-auto">
        <h2 className="mb-2 text-sm font-semibold">{t('results')}</h2>
        <table className="w-full min-w-[480px]">
          <thead className="border-b border-slate-200">
            <tr>
              <th className="th">{t('test')}</th>
              <th className="th">{t('spec')}</th>
              <th className="th w-36">{t('value')}</th>
              <th className="th w-28">{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f: any) => {
              const r = byField[f.id];
              const bad = r?.is_conforming === false;
              const good = r?.is_conforming === true;
              const mn = r ? r.spec_min : f.spec_min;
              const mx = r ? r.spec_max : f.spec_max;
              return (
                <tr key={f.id} className="border-b border-slate-100">
                  <td className="td">{pick(lang, f.name_ar, f.name_en)} {f.unit && <span className="text-xs text-slate-500">({f.unit})</span>}</td>
                  <td className="td text-slate-600" dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    {specText(mn, mx, t('no_spec'))}
                  </td>
                  <td className="td">
                    {canEdit ? (
                      <input
                        className={`input ${bad ? '!border-red-400 !bg-red-50' : ''}`}
                        inputMode="decimal"
                        dir="ltr"
                        value={values[f.id] ?? ''}
                        onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
                      />
                    ) : (
                      <span dir="ltr">{r ? fmtNum(r.value) : '—'}</span>
                    )}
                  </td>
                  <td className="td">
                    {good && <span className="text-emerald-700">✓ {t('conforming')}</span>}
                    {bad && <span className="font-semibold text-red-700">✗ {t('non_conforming')}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {canEdit && <p className="mt-1 text-[11px] text-slate-500">{t('clear_hint')}</p>}
      </div>

      <div>
        <label className="label">{t('notes')}</label>
        <textarea className="input" rows={2} disabled={!canEdit} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {canEdit && (
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
          <div>
            <label className="label">{t('reason')}</label>
            <input className="input" placeholder={t('reason_ph')} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
          <div>
            <button className="btn-primary" disabled={busy} onClick={save}>{busy ? t('saving') : t('save')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
