import './globals.css';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getLang } from '@/lib/lang';
import LangProvider from '@/components/LangProvider';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';

// خط عربي حديث ورسمي (يشمل الحروف اللاتينية والأرقام)
const plex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
});

export const metadata: Metadata = {
  title: 'Quality Control System',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const dark = cookies().get('theme')?.value === 'dark';
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`${plex.variable} ${dark ? 'dark' : ''}`} suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
