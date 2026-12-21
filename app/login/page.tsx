import LoginForm from './LoginForm';
import { getLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';

export default function LoginPage({ searchParams }: { searchParams: { e?: string } }) {
  const lang = getLang();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-700">{tr(lang, 'app_name')}</h1>
        <LangToggle />
      </div>
      <LoginForm inactive={searchParams.e === 'inactive'} />
    </main>
  );
}
