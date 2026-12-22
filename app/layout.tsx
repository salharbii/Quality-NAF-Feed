import './globals.css';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getLang } from '@/lib/lang';
import LangProvider from '@/components/LangProvider';

export const metadata: Metadata = {
  title: 'Quality Control System',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const dark = cookies().get('theme')?.value === 'dark';
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={dark ? 'dark' : ''} suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
