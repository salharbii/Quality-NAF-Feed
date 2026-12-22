'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useLang } from './LangProvider';

type Label = { id: string; sample_no: string; date: string; product: string; batch: string; token: string };

// أبعاد بالملّيمتر: الملصق، مربع الـ QR، أحجام الخط بالنقطة
const SIZES: Record<string, { w: number; h: number; qr: number; f1: number; f2: number; fq: number }> = {
  '50x30': { w: 50, h: 30, qr: 16.5, f1: 7, f2: 5.5, fq: 4 },
  '60x40': { w: 60, h: 40, qr: 23, f1: 9, f2: 7, fq: 5 },
};

export default function LabelSheet({ labels, defaultSize }: { labels: Label[]; defaultSize: string }) {
  const { t } = useLang();
  const [size, setSize] = useState(SIZES[defaultSize] ? defaultSize : '50x30');
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || '');
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SITE_URL) setOrigin(window.location.origin);
  }, []);
  const d = SIZES[size];

  return (
    <div>
      {/* حجم الصفحة يطابق حجم الملصق عند الطباعة */}
      <style>{`@media print { @page { size: ${d.w}mm ${d.h}mm; margin: 0; } }`}</style>

      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <label className="text-sm">{t('label_size')}:</label>
        <select className="input !w-auto" value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="50x30">50 × 30 mm</option>
          <option value="60x40">60 × 40 mm</option>
        </select>
        <button className="btn-primary" onClick={() => window.print()} disabled={!labels.length}>{t('print')} ({labels.length})</button>
        {!labels.length && <span className="text-sm text-slate-500">{t('no_data')}</span>}
      </div>

      <div className="flex flex-wrap gap-3 print:block print:gap-0">
        {origin &&
          labels.map((l) => (
            <div
              key={l.id}
              className="keep-light flex flex-col items-center justify-center gap-[0.4mm] overflow-hidden border border-slate-300 bg-white p-[1mm] text-center leading-none print:break-after-page print:border-0"
              style={{ width: `${d.w}mm`, height: `${d.h}mm`, boxSizing: 'border-box' }}
            >
              <div className="font-bold tracking-wide" style={{ fontSize: `${d.fq}pt` }} dir="ltr">QUALITY CONTROL</div>
              <QRCodeSVG
                value={`${origin}/q/${l.token}`}
                size={d.qr * 3.78}
                level="Q"
                imageSettings={{ src: '/brand/qr-logo.png', width: Math.round(d.qr * 3.78 * 0.22), height: Math.round(d.qr * 3.78 * 0.22), excavate: true }}
                style={{ width: `${d.qr}mm`, height: `${d.qr}mm`, flexShrink: 0 }}
              />
              <div className="w-full min-w-0" dir="auto" style={{ fontSize: `${d.f2}pt` }}>
                <div className="font-bold leading-tight" style={{ fontSize: `${d.f1}pt` }} dir="ltr">{l.sample_no}</div>
                <div className="truncate leading-tight">{l.product}</div>
                <div className="truncate leading-tight" dir="ltr">{[l.batch, l.date].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
