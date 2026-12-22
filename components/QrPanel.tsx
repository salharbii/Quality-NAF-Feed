'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';

export default function QrPanel({ sampleId, token, isAdmin }: { sampleId: string; token: string; isAdmin: boolean }) {
  const { t } = useLang();
  const router = useRouter();
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || '');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SITE_URL) setOrigin(window.location.origin);
  }, []);

  const url = `${origin}/q/${token}`;

  async function revoke() {
    if (!window.confirm(t('revoke_confirm'))) return;
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc('revoke_and_reissue_qr', { p_sample_id: sampleId });
    if (error) setError(error.message);
    else router.refresh();
    setBusy(false);
  }

  return (
    <div className="card flex flex-col items-center gap-3 text-center">
      <h2 className="text-sm font-semibold">{t('qr')}</h2>
      {origin ? <QRCodeSVG value={url} size={200} level="Q" includeMargin imageSettings={{ src: '/brand/qr-logo.png', width: 44, height: 44, excavate: true }} /> : <div className="h-52 w-52" />}
      <p className="text-[11px] text-slate-500">{t('qr_hint')}</p>
      <div className="flex w-full flex-col gap-2">
        <Link className="btn-primary" href={`/labels?ids=${sampleId}`}>{t('print_labels')}</Link>
        <button
          className="btn-secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? t('copied') : t('copy_link')}
        </button>
        {isAdmin && (
          <button className="btn-secondary !text-red-700" disabled={busy} onClick={revoke}>{t('revoke_qr')}</button>
        )}
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
