'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useLang } from './LangProvider';

type Label = { id: string; sample_no: string; date: string; product: string; batch: string; inspector: string; token: string };

// أبعاد بالملّيمتر: الملصق، مربع الـ QR، أحجام الخط بالنقطة
const SIZES: Record<string, { w: number; h: number; qr: number; f1: number; f2: number; fq: number }> = {
  '50x30': { w: 50, h: 30, qr: 15, f1: 6.5, f2: 5, fq: 3.5 },
  '60x40': { w: 60, h: 40, qr: 21, f1: 9, f2: 6.5, fq: 5 },
};

export default function LabelSheet({ labels, defaultSize }: { labels: Label[]; defaultSize: string }) {
  const { t } = useLang();
  const [size, setSize] = useState(SIZES[defaultSize] ? defaultSize : '50x30');
  const [mode, setMode] = useState<'sheet' | 'single'>('sheet');
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || '');
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SITE_URL) setOrigin(window.location.origin);
  }, []);
  const d = SIZES[size];

  // ورقة A4: ملصقات متجاورة تبدأ من أعلى اليسار؛ ملصق منفصل: صفحة بمقاس الملصق
  const pageCss =
    mode === 'sheet'
      ? '@page { size: A4 portrait; margin: 8mm; }'
      : `@page { size: ${d.w}mm ${d.h}mm; margin: 0; }`;

  const labelBox = (l: Label) => (
    <div
      className="keep-light flex flex-col items-center justify-center gap-[0.3mm] overflow-hidden border border-slate-300 bg-white p-[1mm] text-center leading-none"
      style={{ width: `${d.w}mm`, height: `${d.h}mm`, boxSizing: 'border-box', breakInside: 'avoid' }}
    >
      <div className="font-bold tracking-wide" style={{ fontSize: `${d.fq}pt` }} dir="ltr">QUALITY CONTROL</div>
      <QRCodeSVG
        value={`${origin}/q/${l.token}`}
        size={d.qr * 3.78}
        level="Q"
        imageSettings={{ src: '/brand/qr-logo.png', width: Math.round(d.qr * 3.78 * 0.22), height: Math.round(d.qr * 3.78 * 0.22), excavate: true }}
        style={{ width: `${d.qr}mm`, height: `${d.qr}mm`, flexShrink: 0 }}
      />
      <div className="w-full min-w-0" style={{ fontSize: `${d.f2}pt` }}>
        <div className="font-bold leading-tight" style={{ fontSize: `${d.f1}pt` }} dir="ltr">{l.sample_no}</div>
        <div className="truncate leading-tight" dir="auto">{l.product}</div>
        <div className="truncate leading-tight" dir="ltr">{[l.batch, l.date].filter(Boolean).join('  ·  ')}</div>
        {l.inspector && <div className="truncate leading-tight" dir="auto">{t('inspector')}: {l.inspector}</div>}
      </div>
    </div>
  );

  return (
    <div>
      <style>{`@media print { ${pageCss} }`}</style>

      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <label className="text-sm">{t('label_size')}:</label>
        <select className="input !w-auto" value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="50x30">50 × 30 mm</option>
          <option value="60x40">60 × 40 mm</option>
        </select>
        <label className="text-sm">{t('print_mode')}:</label>
        <select className="input !w-auto" value={mode} onChange={(e) => setMode(e.target.value as 'sheet' | 'single')}>
          <option value="sheet">{t('mode_sheet')}</option>
          <option value="single">{t('mode_single')}</option>
        </select>
        <button className="btn-primary" onClick={() => window.print()} disabled={!labels.length}>{t('print')} ({labels.length})</button>
        {!labels.length && <span className="text-sm text-slate-500">{t('no_data')}</span>}
        <p className="w-full text-xs text-slate-500">{t('print_tip')}</p>
      </div>

      {origin && mode === 'sheet' && (
        <div dir="ltr" className="flex flex-wrap content-start gap-[2mm]">
          {labels.map((l) => <div key={l.id}>{labelBox(l)}</div>)}
        </div>
      )}
      {origin && mode === 'single' && (
        <div dir="ltr" className="flex flex-wrap gap-3 print:block print:gap-0">
          {labels.map((l) => (
            <div key={l.id} className="print:flex print:justify-center" style={{ breakAfter: 'page' }}>{labelBox(l)}</div>
          ))}
        </div>
      )}
    </div>
  );
}
