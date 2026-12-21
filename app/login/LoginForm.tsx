'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/components/LangProvider';

export default function LoginForm({ inactive }: { inactive: boolean }) {
  const { t } = useLang();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(inactive ? t('inactive') : null);
  const [loading, setLoading] = useState(false);

  // حساب غير مفعّل: نُنهي الجلسة حتى لا تحدث حلقة إعادة توجيه
  useEffect(() => {
    if (inactive) createClient().auth.signOut();
  }, [inactive]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(t('invalid_login'));
      setLoading(false);
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card flex flex-col gap-3">
      <div>
        <label className="label">{t('email')}</label>
        <input className="input" type="email" dir="ltr" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label">{t('password')}</label>
        <input className="input" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary" disabled={loading}>{t('sign_in')}</button>
    </form>
  );
}
