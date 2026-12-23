'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';
import { usernameOf } from '@/lib/admin';
import { apiError, genPassword } from './UserCreateForm';

type Row = {
  id: string;
  full_name: string | null;
  email?: string | null;
  employee_no: string | null;
  job_title: string | null;
  role: 'admin' | 'inspector' | 'viewer' | 'lab';
  is_active: boolean;
};

export default function UsersTable({ rows, meId }: { rows: Row[]; meId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [items, setItems] = useState<Row[]>(rows);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [pwFor, setPwFor] = useState<string | null>(null);
  const [pw, setPw] = useState('');

  const edit = (id: string, patch: Partial<Row>) => {
    setItems((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty((d) => ({ ...d, [id]: true }));
    setMsg((m) => {
      const { [id]: _drop, ...rest } = m;
      return rest;
    });
  };

  async function save(r: Row) {
    setBusy(r.id);
    const { error } = await createClient()
      .from('profiles')
      .update({
        full_name: (r.full_name ?? '').trim(),
        employee_no: r.employee_no?.trim() || null,
        job_title: r.job_title?.trim() || null,
        role: r.role,
        is_active: r.is_active,
      })
      .eq('id', r.id);
    setBusy(null);
    if (error) {
      setMsg((m) => ({ ...m, [r.id]: { ok: false, text: error.message } }));
      return;
    }
    setDirty((d) => ({ ...d, [r.id]: false }));
    setMsg((m) => ({ ...m, [r.id]: { ok: true, text: t('saved') } }));
    router.refresh();
  }

  async function setPassword(id: string) {
    if (pw.length < 8) return setMsg((m) => ({ ...m, [id]: { ok: false, text: t('pw_min') } }));
    setBusy(id);
    const res = await fetch('/api/admin/users', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, password: pw }) });
    const j = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setMsg((m) => ({ ...m, [id]: { ok: false, text: apiError(t, j) } }));
    setMsg((m) => ({ ...m, [id]: { ok: true, text: `${t('password_set')}: ${pw}` } }));
    setPwFor(null);
    setPw('');
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[860px]">
        <thead className="border-b border-slate-200">
          <tr>
            <th className="th">{t('full_name')}</th>
            <th className="th">{t('username')}</th>
            <th className="th w-28">{t('employee_no')}</th>
            <th className="th">{t('job_title')}</th>
            <th className="th w-32">{t('role')}</th>
            <th className="th w-16">{t('active')}</th>
            <th className="th w-40"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => {
            const self = r.id === meId;
            return (
              <tr key={r.id} className="border-b border-slate-100 align-top">
                <td className="td">
                  <input className="input" value={r.full_name ?? ''} onChange={(e) => edit(r.id, { full_name: e.target.value })} />
                  {self && <span className="text-[11px] text-brand-700">{t('you')}</span>}
                </td>
                <td className="td text-xs text-slate-600" dir="ltr">{usernameOf(r.email)}</td>
                <td className="td">
                  <input className="input" dir="ltr" value={r.employee_no ?? ''} onChange={(e) => edit(r.id, { employee_no: e.target.value })} />
                </td>
                <td className="td">
                  <input className="input" value={r.job_title ?? ''} onChange={(e) => edit(r.id, { job_title: e.target.value })} />
                </td>
                <td className="td">
                  <select
                    className="input"
                    value={r.role}
                    disabled={self}
                    title={self ? t('self_locked') : ''}
                    onChange={(e) => edit(r.id, { role: e.target.value as Row['role'] })}
                  >
                    <option value="admin">{t('role_admin')}</option>
                    <option value="inspector">{t('role_inspector')}</option>
                    <option value="viewer">{t('role_viewer')}</option>
                    <option value="lab">{t('role_lab')}</option>
                  </select>
                </td>
                <td className="td">
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={r.is_active}
                    disabled={self}
                    title={self ? t('self_locked') : ''}
                    onChange={(e) => edit(r.id, { is_active: e.target.checked })}
                  />
                </td>
                <td className="td">
                  <button className="btn-primary !py-1" disabled={!dirty[r.id] || busy === r.id} onClick={() => save(r)}>
                    {busy === r.id ? t('saving') : t('save')}
                  </button>
                  <button className="mt-1 text-xs text-slate-600 underline" onClick={() => { setPwFor(pwFor === r.id ? null : r.id); setPw(''); }}>
                    {t('new_password')}
                  </button>
                  {pwFor === r.id && (
                    <div className="mt-1 flex gap-1">
                      <input className="input !py-1" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} />
                      <button className="btn-secondary !px-2 !py-1" onClick={() => setPw(genPassword())}>{t('gen_password')}</button>
                      <button className="btn-primary !px-2 !py-1" disabled={busy === r.id} onClick={() => setPassword(r.id)}>{t('set_password')}</button>
                    </div>
                  )}
                  {msg[r.id] && (
                    <p className={`mt-1 text-xs ${msg[r.id].ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg[r.id].text}</p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
