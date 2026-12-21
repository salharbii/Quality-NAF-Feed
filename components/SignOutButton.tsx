'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLang } from './LangProvider';

export default function SignOutButton() {
  const { t } = useLang();
  const router = useRouter();
  return (
    <button
      className="btn-secondary !px-3 !py-1"
      onClick={async () => {
        await createClient().auth.signOut();
        router.push('/login');
        router.refresh();
      }}
    >
      {t('sign_out')}
    </button>
  );
}
