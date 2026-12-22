import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import TrashTable from '@/components/TrashTable';

export default async function TrashPage() {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin') redirect('/');

  const { data, error } = await supabase.rpc('list_deleted_samples');

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-bold">{t('trash')}</h1>
        <p className="text-sm text-slate-600">{t('trash_hint')}</p>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>}
      <TrashTable rows={(data as any[]) ?? []} />
    </div>
  );
}
