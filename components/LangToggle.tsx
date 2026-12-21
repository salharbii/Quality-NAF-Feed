'use client';

import { useRouter } from 'next/navigation';
import { useLang } from './LangProvider';

export default function LangToggle() {
  const { lang } = useLang();
  const router = useRouter();
  return (
    <button
      className="btn-secondary !px-3 !py-1"
      onClick={() => {
        document.cookie = `lang=${lang === 'ar' ? 'en' : 'ar'};path=/;max-age=31536000`;
        router.refresh();
      }}
    >
      {lang === 'ar' ? 'EN' : 'عربي'}
    </button>
  );
}
