import Link from 'next/link';
import { tr, type Lang } from '@/lib/i18n';
import type { Profile } from '@/lib/session';
import { BRAND } from '@/lib/brand';
import LangToggle from './LangToggle';
import SignOutButton from './SignOutButton';

export default function Nav({ lang, profile }: { lang: Lang; profile: Profile }) {
  const t = (k: string) => tr(lang, k);
  const canCreate = profile.role !== 'viewer';
  const link = 'rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100';
  return (
    <header className="border-b border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
        <Link href="/" className="me-3 flex items-center gap-2 text-base font-bold text-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.png" alt={BRAND.en} className="h-9 w-auto" />
          <span className="hidden border-s border-slate-300 ps-2 sm:inline">{t('app_name')}</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <Link href="/" className={link}>{t('dashboard')}</Link>
          <Link href="/samples" className={link}>{t('samples')}</Link>
          {canCreate && <Link href="/samples/new" className={link}>{t('new_sample')}</Link>}
          {profile.role === 'admin' && <Link href="/users" className={link}>{t('users')}</Link>}
          {profile.role === 'admin' && <Link href="/settings" className={link}>{t('settings')}</Link>}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <span className="hidden text-xs text-slate-500 sm:inline">
            {profile.full_name} · {t(`role_${profile.role}`)}
          </span>
          <LangToggle />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
