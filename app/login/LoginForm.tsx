'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/components/LangProvider';
import EnterScene from '@/components/EnterScene';
import { slogan } from '@/lib/brand';
import { toEmail } from '@/lib/admin';

export default function LoginForm({ inactive }: { inactive: boolean }) {
  const { t, lang } = useLang();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(inactive ? t('inactive') : null);
  const [loading, setLoading] = useState(false);
  const [entering, setEntering] = useState<string | null>(null);

  // حساب غير مفعّل: نُنهي الجلسة حتى لا تحدث حلقة إعادة توجيه
  useEffect(() => {
    if (inactive) createClient().auth.signOut();
  }, [inactive]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: toEmail(email), password });
    if (error) {
      setError(t('invalid_login'));
      setLoading(false);
      return;
    }
    // شاشة ترحيب متحركة قبل الانتقال للوحة
    const sb = createClient();
    let name = '';
    try {
      const { data: u } = await sb.auth.getUser();
      if (u.user) {
        const { data: prof } = await sb.from('profiles').select('full_name').eq('id', u.user.id).maybeSingle();
        name = prof?.full_name ?? '';
      }
    } catch {}
    const shown = name || email.split('@')[0];
    setEntering(shown);
    router.prefetch('/');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    await new Promise((r) => setTimeout(r, reduce ? 300 : 2400));
    document.cookie = `qc_enter=${encodeURIComponent(shown)}; path=/; max-age=30; samesite=lax`;
    router.push('/');
    router.refresh();
  }

  return (
    <>
    {entering !== null && <EnterScene mode="grow" welcome={t('welcome')} name={entering} hint={t('entering')} slogan={slogan(lang)} />}
    <form onSubmit={onSubmit} className="card flex flex-col gap-3">
      <div>
        <label className="label">{t('username_or_email')}</label>
        <input className="input" type="text" dir="ltr" autoComplete="username" autoCapitalize="none" autoCorrect="off" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label">{t('password')}</label>
        <input className="input" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary" disabled={loading}>{t('sign_in')}</button>
    </form>
    </>
  );
}
