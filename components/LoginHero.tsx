import { BRAND } from '@/lib/brand';

// شعار شركة ناف متحرك: السنبلة تنمو من الأسفل، ثم يدخل "ناف NAF"، ثم اسم الشركة.
// الأبعاد بالنسبة المئوية من الشعار الأصلي (336 × 250) حتى يبقى التركيب دقيقًا.
const W = 336;
const H = 250;
const pos = (x: number, y: number, w: number, h: number) => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
});

const dots = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 41 + 6) % 94}%`,
  size: 4 + (i % 4) * 2,
  delay: `${(i % 6) * 1.1}s`,
  dur: `${8 + (i % 5) * 2}s`,
}));

export default function LoginHero({ subtitle, slogan }: { subtitle: string; slogan: string }) {
  return (
    <div className="relative flex flex-col items-center gap-4 text-center">
      <div className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 overflow-hidden" aria-hidden>
        {dots.map((d, i) => (
          <span key={i} className="login-dot" style={{ left: d.left, width: d.size, height: d.size, animationDelay: d.delay, animationDuration: d.dur }} />
        ))}
      </div>

      <div className="login-glow absolute left-1/2 top-4 h-40 w-40 -translate-x-1/2 rounded-full" aria-hidden />

      <div className="relative w-72 sm:w-80" style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label={`${BRAND.ar} — ${BRAND.en}`}>
        {/* eslint-disable @next/next/no-img-element */}
        <img src="/brand/wheat.png" alt="" className="login-wheat absolute" style={pos(32, 0, 68, 182)} />
        <img src="/brand/mark.png" alt="" className="login-mark logo-lt absolute" style={pos(100, 20, 202, 163)} />
        <img src="/brand/mark-dark.png" alt="" className="login-mark logo-dk absolute" style={pos(100, 20, 202, 163)} />
        <img src="/brand/names.png" alt="" className="login-names logo-lt absolute" style={pos(0, 197, 336, 53)} />
        <img src="/brand/names-dark.png" alt="" className="login-names logo-dk absolute" style={pos(0, 197, 336, 53)} />
        {/* eslint-enable @next/next/no-img-element */}
      </div>

      <div className="login-bar" />
      <p className="login-rise text-xl font-bold text-brand-700" style={{ animationDelay: '2.2s' }}>{slogan}</p>
      <p className="login-rise text-sm font-medium text-slate-600" style={{ animationDelay: '2.3s' }}>{subtitle}</p>
    </div>
  );
}
