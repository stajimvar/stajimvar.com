import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ODAK_HALKASI } from '../lib/renk-token';
import { icTiklama } from './RehberYolculugu';
import { HESAPLAMA_ARACLARI } from './YolHaritasi';

/*
  REHBERİN BİLGİSAYAR DÜZENİ (≥1024, kullanıcı onaylı görsel)

  Konular ve staj aşamaları üst üste iki düğme sırasıydı ve kullanıcıya
  garip geldi. Artık benzemiyorlar: konular solda menü, aşamalar sağdaki
  mavi alanda numaralı adım. Telefon ve tablet eski düzende.
*/

export const YanAraclar: React.FC<{ onNavigate: (yol: string) => void }> = ({ onNavigate }) => (
  <section aria-labelledby="rehber-araclar" className="rounded-2xl border border-gray-200 bg-white p-2.5">
    <h2 id="rehber-araclar" className="px-2 pb-1.5 pt-1.5 text-base font-extrabold text-gray-900">
      Hesaplama araçları
    </h2>
    <ul>
      {HESAPLAMA_ARACLARI.map(({ yol, ad, ikon: Ikon }) => (
        <li key={yol}>
          <a
            href={yol}
            onClick={icTiklama(onNavigate, yol)}
            className={`flex min-h-[calc(44px+var(--satir-payi,0px))] items-center gap-2 rounded-xl px-2 text-sm font-bold leading-[18px] text-gray-900 hover:bg-gray-50 ${ODAK_HALKASI}`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Ikon aria-hidden className="h-4 w-4" />
            </span>
            {ad}
          </a>
        </li>
      ))}
    </ul>
  </section>
);

/** Sağ sütunun açık mavi üst alanı: başlık, tek satır bilgi, varsa kısayol. */
export const MaviAlan: React.FC<{
  baslikId: string;
  baslik: string;
  alt: React.ReactNode;
  kisayol?: { yol: string; baslik: string } | null;
  onNavigate: (yol: string) => void;
  children?: React.ReactNode;
}> = ({ baslikId, baslik, alt, kisayol, onNavigate, children }) => (
  <div className="rounded-2xl bg-gradient-to-b from-blue-100 to-blue-50 px-5 py-4">
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 id={baslikId} className="text-2xl font-extrabold leading-8 tracking-tight text-gray-950">
          {baslik}
        </h2>
        <p className="text-sm leading-5 text-gray-700">{alt}</p>
      </div>
      {kisayol && (
        <a
          href={kisayol.yol}
          onClick={icTiklama(onNavigate, kisayol.yol)}
          data-testid="rehber-ust-kisayol"
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-1 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          {kisayol.baslik}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </a>
      )}
    </div>
    {children}
  </div>
);
