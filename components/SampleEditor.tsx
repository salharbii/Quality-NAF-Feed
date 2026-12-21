'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { pick } from '@/lib/i18n';
import { fmtNum, parseNum, specText } from '@/lib/format';

export default function SampleEditor({ sample, testFields, results, inspectors, canEdit }: any) {
  const { lang, t } = useLang();
  const router = useRouter();

  const byField: Record<string, any> = {};
  results.forEach((r: any) => (byField[r.test_field_id] = r));

  const initial: Record<string, string> = {};
  testFields.forEach((f: any) => {
    const r = byField[f.id];
    initial[f.id] = r?.value != null ? String(r.value) : '';
  });

  const [values, setValues] = useState(initial);
  const [notes, setNotes] = useState(sample.notes ?? '');
  const [actions, setActions] = useState(sample.corrective_actions ?? '');
  const [inspectorId, setInspectorId] = useState(sample.inspector_id ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setMsg(null);
    const sampleChanges: Record<string, any> = {};
    if ((notes || '') !== (sample.notes ?? '')) sampleChanges.notes = notes.trim() || null;
    if ((actions || '') !== (sample.corrective_actions ?? '')) sampleChanges.corrective_actions = actions.trim() || null;
    if ((inspectorId || '') !== (sample.inspector_id ?? '')) sampleChanges.inspector_id = inspectorId || null;

    const updates: { id: string; value: number }[] = [];
    const inserts: { test_field_id: string; value: number }[] = [];
    for (const f of testFields) {
      const raw = values[f.id];
      if (!raw?.trim()) continue; // لا يمكن مسح قيمة محفوظة
      const v = parseNum(raw);
      if (v === null) return setMsg({ ok: false, text: `${t('invalid_number')}: ${pick(lang, f.name_ar, f.name_en)}` });
      const existing = byField[f.id];
      if (existing) {
        if (Number(existing.value) !== v) updates.push({ id: existing.id, value: v });
      } else inserts.push({ test_field_id: f.id, value: v });
    }

    const needsReason = updates.length > 0 || Object.keys(sampleChanges).length > 0;
    if (!needsReason && inserts.length === 0) return setMsg({ ok: false, text: t('nothing_changed') });
    if (needsReason && !reason.trim()) return setMsg({ ok: false, text: t('reason_required') });

    setBusy(true);
    const supabase = createClient();
    try {
      for (const u of updates) {
        const { error } = await supabase
          .from('sample_results')
          .update({ value: u.value, change_reason: reason.trim() })
          .eq('id', u.id);
        if (error) throw error;
      }
      if (inserts.length) {
        const { error } = await supabase
          .from('sample_results')
          .insert(inserts.map((i) => ({ ...i, sample_id: sample.id })));
        if (error) throw error;
      }
      if (Object.keys(sampleChanges).length) {
        const { error } = await supabase
          .from('samples')
          .update({ ...sampleChanges, change_reason: reason.trim() })
          .eq('id', sample.id);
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
            {testFields.map((f: any) => {
              const r = byField[f.id];
              const bad = r?.is_conforming === false;
              const good = r?.is_conforming === true;
              return (
                <tr key={f.id} className="border-b border-slate-100">
                  <td className="td">
                    {pick(lang, f.name_ar, f.name_en)} {f.unit && <span className="text-xs text-slate-500">({f.unit})</span>}
                  </td>
                  <td className="td text-slate-600" dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    {r?.spec_enabled ? specText(r.spec_min, r.spec_max, t('no_spec')) : t('no_spec')}
                  </td>
                  <td className="td">
                    {canEdit ? (
                      <input
                        className={`input ${bad ? '!border-red-400 !bg-red-50' : ''}`}
                        inputMode="decimal"
                        dir="ltr"
                        value={values[f.id]}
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

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t('inspector')}</label>
          <select className="input" disabled={!canEdit} value={inspectorId} onChange={(e) => setInspectorId(e.target.value)}>
            <option value="">{t('select')}</option>
            {inspectors.map((i: any) => (
              <option key={i.id} value={i.id}>{i.full_name}</option>
            ))}
          </select>
        </div>
        <div />
        <div>
          <label className="label">{t('notes')}</label>
          <textarea className="input" rows={2} disabled={!canEdit} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div>
          <label className="label">{t('corrective_actions')}</label>
          <textarea className="input" rows={2} disabled={!canEdit} value={actions} onChange={(e) => setActions(e.target.value)} />
        </div>
      </div>

      {canEdit && (
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
          <div>
            <label className="label">{t('reason')}</label>
            <input className="input" placeholder={t('reason_ph')} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {msg && (
            <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>
          )}
          <div>
            <button className="btn-primary" disabled={busy} onClick={save}>{busy ? t('saving') : t('save')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
