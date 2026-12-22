import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import UsersTable from '@/components/UsersTable';
import UserCreateForm from '@/components/UserCreateForm';

export default async function UsersPage() {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin') redirect('/');

  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-bold">{t('users')}</h1>
        <p className="text-sm text-slate-600">{t('users_hint')}</p>
        <p className="text-xs text-slate-500">{t('role_desc')}</p>
      </div>
      <UserCreateForm />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>}
      <UsersTable rows={data ?? []} meId={profile.id} />
    </div>
  );
}
