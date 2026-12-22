'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';

// حذف عينة واحدة (للمدير فقط) بتأكيد مزدوج
export default function DeleteSampleButton({ sampleId, sampleNo }: { sampleId: string; sampleNo: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setErr(null);
    const { error } = await createClient().rpc('archive_samples', { p_ids: [sampleId] });
    if (error) {
      setErr(error.message);
      setBusy(false);
      return;
    }
    router.push('/samples');
    router.refresh();
  }

  if (!ask) {
    return (
      <button className="btn-secondary !text-red-700" onClick={() => setAsk(true)}>
        {t('delete_sample')}
      </button>
    );
  }
  return (
    <div className="card flex flex-col gap-2 border-red-400">
      <p className="text-sm text-red-700"><b dir="ltr">{sampleNo}</b> — {t('confirm_delete_samples')}</p>
      <div className="flex gap-2">
        <button className="btn-danger" disabled={busy} onClick={run}>{busy ? t('saving') : t('delete_sample')}</button>
        <button className="btn-secondary" disabled={busy} onClick={() => setAsk(false)}>{t('cancel')}</button>
      </div>
      {err && <p className="text-xs text-red-700">{err}</p>}
    </div>
  );
}
