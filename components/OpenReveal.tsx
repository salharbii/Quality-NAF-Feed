'use client';

import { useEffect, useState } from 'react';
import EnterScene from './EnterScene';
import { useLang } from './LangProvider';
import { slogan } from '@/lib/brand';

// يظهر مرة واحدة بعد الدخول: يكمل مشهد القمح ثم يفتح الأبواب عن لوحة التحكم
export default function OpenReveal({ name }: { name: string }) {
  const { t, lang } = useLang();
  const [done, setDone] = useState(false);
  useEffect(() => {
    document.cookie = 'qc_enter=; path=/; max-age=0';
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => setDone(true), reduce ? 0 : 1700);
    return () => clearTimeout(id);
  }, []);
  if (done) return null;
  return <EnterScene mode="open" name={name} welcome={t('welcome')} slogan={slogan(lang)} />;
}
