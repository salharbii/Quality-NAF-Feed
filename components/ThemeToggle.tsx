'use client';

import { useEffect, useState } from 'react';

// تبديل الوضع الداكن/الفاتح — يُحفظ في كوكي ليقرأه الخادم فلا يحدث وميض
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  return (
    <button
      className="btn-secondary !px-3 !py-1"
      aria-label={dark ? 'Light mode' : 'Dark mode'}
      title={dark ? 'الوضع الفاتح · Light' : 'الوضع الداكن · Dark'}
      onClick={() => {
        const next = !dark;
        document.documentElement.classList.toggle('dark', next);
        document.cookie = `theme=${next ? 'dark' : 'light'};path=/;max-age=31536000;samesite=lax`;
        setDark(next);
      }}
    >
      {dark ? '☀' : '☾'}
    </button>
  );
}
