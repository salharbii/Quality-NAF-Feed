import LoginForm from './LoginForm';
import { getLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';
import LoginHero from '@/components/LoginHero';
import { slogan } from '@/lib/brand';

export default function LoginPage({ searchParams }: { searchParams: { e?: string } }) {
  const lang = getLang();
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-brand-50 to-slate-100">
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-6">
        <div className="flex justify-end">
          <LangToggle />
        </div>
        <LoginHero subtitle={tr(lang, 'app_name')} slogan={slogan(lang)} />
        <LoginForm inactive={searchParams.e === 'inactive'} />
      </main>
    </div>
  );
}
