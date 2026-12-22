'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useLang } from './LangProvider';

type Label = { id: string; sample_no: string; date: string; product: string; batch: string; token: string };

// أبعاد بالملّيمتر: الملصق، مربع الـ QR، أحجام الخط بالنقطة
const SIZES: Record<string, { w: number; h: number; qr: number; f1: number; f2: number; logo: number }> = {
  '50x30': { w: 50, h: 30, qr: 22, f1: 7.5, f2: 6, logo: 4.5 },
  '60x40': { w: 60, h: 40, qr: 31, f1: 9, f2: 7, logo: 6 },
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
              className="keep-light flex items-center gap-[1.5mm] overflow-hidden border border-slate-300 bg-white p-[1.5mm] print:break-after-page print:border-0"
              style={{ width: `${d.w}mm`, height: `${d.h}mm`, boxSizing: 'border-box' }}
            >
              <QRCodeSVG value={`${origin}/q/${l.token}`} size={d.qr * 3.78} level="M" style={{ width: `${d.qr}mm`, height: `${d.qr}mm`, flexShrink: 0 }} />
              <div className="min-w-0 leading-tight" style={{ fontSize: `${d.f2}pt` }} dir="auto">
                <div className="mb-[0.6mm] flex items-center gap-[1mm]" dir="ltr">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/logo.png" alt="" style={{ height: `${d.logo}mm`, width: 'auto' }} />
                  <span className="font-bold tracking-wide" style={{ fontSize: `${d.f2 - 2}pt` }}>QUALITY CONTROL</span>
                </div>
                <div className="font-bold" style={{ fontSize: `${d.f1}pt` }} dir="ltr">{l.sample_no}</div>
                <div className="truncate">{l.product}</div>
                {l.batch && <div className="truncate" dir="ltr">{l.batch}</div>}
                <div>{l.date}</div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
