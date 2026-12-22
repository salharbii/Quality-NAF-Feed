'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLang } from './LangProvider';
import { fmtDate } from '@/lib/format';
import StatusBadge from './StatusBadge';

type Row = {
  id: string;
  sample_no: string;
  sampled_at: string;
  status: string;
  product: string;
  batch: string;
  line: string;
  collector: string;
  inspector: string;
};

export default function SamplesTable({ rows, canPrint }: { rows: Row[]; canPrint: boolean }) {
  const { lang, t } = useLang();
  const [sel, setSel] = useState<string[]>([]);
  const allSelected = rows.length > 0 && sel.length === rows.length;
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="card overflow-x-auto">
      {canPrint && (
        <div className="mb-2 flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allSelected} onChange={() => setSel(allSelected ? [] : rows.map((r) => r.id))} />
            {t('select_all')}
          </label>
          <span className="text-xs text-slate-500">{sel.length} {t('selected')}</span>
          {sel.length > 0 ? (
            <Link className="btn-primary !py-1" href={`/labels?ids=${sel.join(',')}`}>{t('print_labels')}</Link>
          ) : (
            <span className="btn-secondary !py-1 opacity-50">{t('print_labels')}</span>
          )}
        </div>
      )}
      <table className="w-full min-w-[720px]">
        <thead className="border-b border-slate-200">
          <tr>
            {canPrint && <th className="th w-8"></th>}
            <th className="th">{t('sample_no')}</th>
            <th className="th">{t('product')}</th>
            <th className="th">{t('batch')}</th>
            <th className="th">{t('line')}</th>
            <th className="th">{t('sampled_at')}</th>
            <th className="th">{t('inspector')}</th>
            <th className="th">{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
              {canPrint && (
                <td className="td">
                  <input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} />
                </td>
              )}
              <td className="td font-medium">
                <Link className="text-brand-700 underline-offset-2 hover:underline" href={`/samples/${r.id}`}>{r.sample_no}</Link>
              </td>
              <td className="td">{r.product}</td>
              <td className="td">{r.batch}</td>
              <td className="td">{r.line}</td>
              <td className="td">{fmtDate(r.sampled_at, lang)}</td>
              <td className="td">{r.inspector}</td>
              <td className="td"><StatusBadge status={r.status} lang={lang} /></td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td className="td text-slate-500" colSpan={8}>{t('no_data')}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
