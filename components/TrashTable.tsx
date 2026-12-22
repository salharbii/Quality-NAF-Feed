'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { fmtDate } from '@/lib/format';
import { pick } from '@/lib/i18n';
import StatusBadge from './StatusBadge';

type Row = {
  id: string; sample_no: string; sampled_at: string; status: string;
  product_ar: string; product_en: string | null; batch_number: string | null;
  deleted_at: string; deleted_by_name: string | null;
};

export default function TrashTable({ rows }: { rows: Row[] }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const [sel, setSel] = useState<string[]>([]);
  const [askPurge, setAskPurge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const all = rows.length > 0 && sel.length === rows.length;
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function run(fn: 'restore_samples' | 'purge_samples') {
    setBusy(true);
    setErr(null);
    const { error } = await createClient().rpc(fn, { p_ids: sel });
    setBusy(false);
    if (error) return setErr(error.message);
    setSel([]);
    setAskPurge(false);
    router.refresh();
  }

  return (
    <div className="card overflow-x-auto">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={() => setSel(all ? [] : rows.map((r) => r.id))} />
          {t('select_all')}
        </label>
        <span className="text-xs text-slate-500">{sel.length} {t('selected')}</span>
        <button className="btn-primary !py-1" disabled={!sel.length || busy} onClick={() => run('restore_samples')}>{t('restore')}</button>
        {!askPurge && (
          <button className="btn-secondary !py-1 !text-red-700" disabled={!sel.length || busy} onClick={() => setAskPurge(true)}>{t('purge')}</button>
        )}
      </div>

      {askPurge && sel.length > 0 && (
        <div className="mb-3 flex flex-col gap-2 rounded-lg border border-red-400 bg-red-50 p-3">
          <p className="text-sm text-red-700">{t('purge_confirm')}</p>
          <div className="flex gap-2">
            <button className="btn-danger !py-1" disabled={busy} onClick={() => run('purge_samples')}>{busy ? t('saving') : t('yes_delete')}</button>
            <button className="btn-secondary !py-1" disabled={busy} onClick={() => setAskPurge(false)}>{t('cancel')}</button>
          </div>
        </div>
      )}
      {err && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      <table className="w-full min-w-[720px]">
        <thead className="border-b border-slate-200">
          <tr>
            <th className="th w-8"></th>
            <th className="th">{t('sample_no')}</th>
            <th className="th">{t('product')}</th>
            <th className="th">{t('batch')}</th>
            <th className="th">{t('status')}</th>
            <th className="th">{t('deleted_on')}</th>
            <th className="th">{t('deleted_by_col')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="td"><input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} /></td>
              <td className="td font-medium" dir="ltr">{r.sample_no}</td>
              <td className="td">{pick(lang, r.product_ar, r.product_en)}</td>
              <td className="td" dir="ltr">{r.batch_number ?? '—'}</td>
              <td className="td"><StatusBadge status={r.status} lang={lang} /></td>
              <td className="td whitespace-nowrap">{fmtDate(r.deleted_at, lang)}</td>
              <td className="td">{r.deleted_by_name ?? '—'}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td className="td text-slate-500" colSpan={7}>{t('no_data')}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
