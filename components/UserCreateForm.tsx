'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from './LangProvider';
import { USERNAME_RE } from '@/lib/admin';

export function genPassword(len = 10) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => chars[n % chars.length]).join('');
}

export function apiError(t: (k: string) => string, j: any) {
  if (j?.code === 'no_service_key') return t('service_key_missing');
  if (j?.code === 'taken') return t('dup_code');
  if (j?.code === 'pw_min') return t('pw_min');
  if (j?.code === 'bad_username') return t('bad_username');
  if (j?.code === 'full_name') return t('required_fields');
  return j?.error || 'error';
}

export default function UserCreateForm() {
  const { t } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ full_name: '', username: '', password: '', role: 'inspector', employee_no: '', job_title: '' });
  const [showPw, setShowPw] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const u = f.username.trim().toLowerCase();
    if (!f.full_name.trim()) return setErr(t('required_fields'));
    if (!u.includes('@') && !USERNAME_RE.test(u)) return setErr(t('bad_username'));
    if (f.password.length < 8) return setErr(t('pw_min'));
    setBusy(true);
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...f, username: u }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(apiError(t, j));
    setDone({ username: j.username ?? u, password: f.password });
    setF({ full_name: '', username: '', password: '', role: 'inspector', employee_no: '', job_title: '' });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <button className="btn-primary" onClick={() => { setOpen((o) => !o); setDone(null); setErr(null); }}>
          + {t('add_user')}
        </button>
      </div>

      {done && (
        <div className="card flex flex-col gap-2 border-brand-500">
          <p className="text-sm font-semibold">{t('user_created')}</p>
          <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm" dir="ltr">
            <div>{t('username')}: <b>{done.username}</b></div>
            <div>{t('password')}: <b>{done.password}</b></div>
          </div>
          <div>
            <button
              className="btn-secondary !py-1"
              onClick={async () => {
                await navigator.clipboard.writeText(`${t('username')}: ${done.username}\n${t('password')}: ${done.password}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? t('copied') : t('copy_creds')}
            </button>
          </div>
        </div>
      )}

      {open && (
        <form onSubmit={submit} className="card grid gap-3 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('full_name')} *
            <input className="input" value={f.full_name} onChange={(e) => set('full_name', e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('username')} *
            <input className="input" dir="ltr" autoCapitalize="none" autoCorrect="off" value={f.username} onChange={(e) => set('username', e.target.value)} />
            <span className="text-[11px] text-slate-500">{t('username_hint')}</span>
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('password')} *
            <div className="flex gap-2">
              <input className="input" dir="ltr" type={showPw ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} />
              <button type="button" className="btn-secondary !px-3 !py-1" onClick={() => set('password', genPassword())}>{t('gen_password')}</button>
              <button type="button" className="btn-secondary !px-3 !py-1" onClick={() => setShowPw((s) => !s)}>{showPw ? t('hide_pw') : t('show_pw')}</button>
            </div>
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('role')}
            <select className="input" value={f.role} onChange={(e) => set('role', e.target.value)}>
              <option value="inspector">{t('role_inspector')}</option>
              <option value="viewer">{t('role_viewer')}</option>
              <option value="lab">{t('role_lab')}</option>
              <option value="admin">{t('role_admin')}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('employee_no')}
            <input className="input" dir="ltr" value={f.employee_no} onChange={(e) => set('employee_no', e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">{t('job_title')}
            <input className="input" value={f.job_title} onChange={(e) => set('job_title', e.target.value)} />
          </label>
          {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 md:col-span-3">{err}</p>}
          <div className="md:col-span-3">
            <button className="btn-primary" disabled={busy}>{busy ? t('saving') : t('create_user')}</button>
          </div>
        </form>
      )}
    </div>
  );
}
