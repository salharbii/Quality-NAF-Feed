'use client';

import { createContext, useContext } from 'react';
import { tr, type Lang } from '@/lib/i18n';

const Ctx = createContext<Lang>('ar');

export default function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useLang() {
  const lang = useContext(Ctx);
  return { lang, t: (k: string) => tr(lang, k) };
}
