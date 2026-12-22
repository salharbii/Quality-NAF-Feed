import { BRAND } from '@/lib/brand';

// شاشة انتقال بعد الدخول: السنبلة تنبض، ترحيب باسم المستخدم، وشريط تقدم
export default function EnterOverlay({ welcome, name, hint }: { welcome: string; name: string; hint: string }) {
  return (
    <div className="enter-overlay fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-white via-brand-50 to-slate-100 px-6 text-center" role="status" aria-live="polite">
      <div className="enter-ring" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wheat.png" alt={BRAND.en} className="enter-wheat relative h-28 w-auto" />
      <div className="enter-text">
        <p className="text-sm text-slate-500">{welcome}</p>
        <p className="text-2xl font-bold text-slate-900">{name}</p>
      </div>
      <div className="enter-track" aria-hidden><div className="enter-fill" /></div>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}
