import { BRAND } from '@/lib/brand';

// مشهد الدخول: غصن القمح ينمو من الأسفل (mode=grow)، ثم يتفتح المشهد كبابين ويظهر الموقع (mode=open)
export default function EnterScene({ mode, name, welcome, hint, slogan }: { mode: 'grow' | 'open'; name: string; welcome: string; hint?: string; slogan: string }) {
  return (
    <div className={`enter-scene fixed inset-0 z-50 ${mode === 'open' ? 'enter-open' : ''}`} role="status" aria-live="polite">
      <div className="enter-half enter-half-l" />
      <div className="enter-half enter-half-r" />
      <div className="enter-content absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="relative">
          {/* eslint-disable @next/next/no-img-element */}
          <img src="/brand/wheat.png" alt="" className="enter-ghost block h-40 w-auto" />
          <img src="/brand/wheat.png" alt={BRAND.en} className={`absolute inset-0 h-40 w-auto ${mode === 'grow' ? 'enter-grow' : ''}`} />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
        <div>
          <p className="text-sm text-slate-500">{welcome}</p>
          <p className="text-2xl font-bold text-slate-900">{name}</p>
        </div>
        <p className={`enter-slogan text-lg font-bold text-brand-700 ${mode === 'grow' ? 'enter-slogan-in' : ''}`}>{slogan}</p>
        <p className="text-xs text-slate-500" style={{ visibility: mode === 'grow' ? 'visible' : 'hidden' }}>{hint ?? '\u00A0'}</p>
      </div>
    </div>
  );
}
