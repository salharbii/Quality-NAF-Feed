import './globals.css';
import type { Metadata } from 'next';
import { getLang } from '@/lib/lang';
import LangProvider from '@/components/LangProvider';

export const metadata: Metadata = {
  title: 'Quality Control System',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
