'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tr, type Lang } from '@/lib/i18n';
import { BRAND } from '@/lib/brand';
import type { Profile } from '@/lib/session';
import LangToggle from './LangToggle';
import SignOutButton from './SignOutButton';
import ThemeToggle from './ThemeToggle';

// شريط جانبي ثابت على اليمين (قائمة منسدلة على الشاشات الصغيرة)
export default function Nav({ lang, profile }: { lang: Lang; profile: Profile }) {
  const t = (k: string) => tr(lang, k);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isLab = profile.role === 'lab';
  const canCreate = profile.role === 'admin' || profile.role === 'inspector';
  const labItems = [
    { href: '/lab', label: t('lab') },
    { href: '/lab/new', label: t('lab_new') },
  ];
  const items: { href: string; label: string }[] = isLab
    ? labItems
    : [
    { href: '/', label: t('dashboard') },
    { href: '/samples', label: t('samples') },
    ...(canCreate ? [{ href: '/samples/new', label: t('new_sample') }] : []),
    ...(profile.role === 'admin' ? labItems : []),
    ...(profile.role === 'admin'
      ? [
          { href: '/trash', label: t('trash') },
          { href: '/users', label: t('users') },
          { href: '/settings', label: t('settings') },
        ]
      : []),
  ];
  const active = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/samples') return pathname === '/samples' || (pathname.startsWith('/samples/') && pathname !== '/samples/new');
    if (href === '/lab') return pathname === '/lab' || (pathname.startsWith('/lab/') && pathname !== '/lab/new');
    return pathname === href || pathname.startsWith(href + '/');
  };

  const logo = (
    <Link href="/" className="flex flex-col items-center gap-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.png" alt={BRAND.en} className="logo-lt h-16 w-auto" />
      <img src="/brand/logo-dark.png" alt={BRAND.en} className="logo-dk h-16 w-auto" />
    </Link>
  );

  return (
    <>
      {/* شريط علوي صغير للجوال */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 md:hidden print:hidden">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.png" alt={BRAND.en} className="logo-lt h-8 w-auto" />
          <img src="/brand/logo-dark.png" alt={BRAND.en} className="logo-dk h-8 w-auto" />
        </Link>
        <button aria-label="menu" onClick={() => setOpen(true)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-lg leading-none">☰</button>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden print:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-64 flex-col border-l border-slate-200 bg-white transition-transform duration-200 print:hidden md:translate-x-0 ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
          <div className="mx-auto">{logo}</div>
          <button aria-label="close" onClick={() => setOpen(false)} className="absolute top-3 start-3 rounded-lg px-2 py-1 text-slate-500 md:hidden">✕</button>
        </div>
        <p className="px-4 pt-3 text-center text-xs font-semibold text-slate-500">{t('app_name')}</p>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active(it.href) ? 'bg-brand-500 font-semibold text-slate-900 shadow-sm' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {it.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-2 border-t border-slate-100 p-3">
          <div className="px-1 text-sm">
            <p className="truncate font-semibold text-slate-900">{profile.full_name}</p>
            <p className="text-xs text-slate-500">{t(`role_${profile.role}`)}</p>
          </div>
          <div className="flex gap-2">
            <LangToggle />
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </aside>
    </>
  );
}
