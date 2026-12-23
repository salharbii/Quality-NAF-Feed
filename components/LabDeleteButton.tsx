'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';

export default function LabDeleteButton({ id }: { id: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function del() {
    setBusy(true);
    const { error } = await createClient().from('lab_samples').delete().eq('id', id);
    if (error) { setErr(error.message); setBusy(false); return; }
    router.push('/lab');
    router.refresh();
  }

  return (
    <div className="card">
      {!ask ? (
        <button className="btn-secondary !text-red-700" onClick={() => setAsk(true)}>{t('delete_item')}</button>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-red-700">{t('lab_delete_sure')}</p>
          <div className="flex gap-2">
            <button className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white" disabled={busy} onClick={del}>{t('confirm_delete')}</button>
            <button className="btn-secondary" onClick={() => setAsk(false)}>{t('cancel')}</button>
          </div>
          {err && <p className="text-xs text-red-700">{err}</p>}
        </div>
      )}
    </div>
  );
}
