import React from 'react';
import { ODAK_HALKASI } from '../../lib/renk-token';
import type { PaylasimGorseli } from '../../lib/queries/sosyal';

/**
 * TOPLULUK AKIŞINDA FOTOĞRAF (28 Aralık 2026, kullanıcı tasarımı)
 *
 * Dik fotoğraf 4:5 çerçevede ekranın tamamını kaplıyor, sıradaki gönderi
 * görünmüyordu. 4:3'ten dik olan fotoğraf kısaltılıyor; basınca tamamı,
 * yeniden basınca kısası. Yatay fotoğraf hiç kesilmiyor.
 *
 * Kesildiği YAZIYOR ("Tamamını gör"): portfolyo ve atölye fotoğrafında
 * kesilen kenarı kullanıcı eksik yükleme sanmamalı. Ölçüsü bilinmeyen eski
 * görsel dik sayılıyor: basınca zaten tamamı açılıyor.
 */
const KISALTMA_ORANI = 4 / 3;

export const gorselKisaltilirMi = (g: PaylasimGorseli) =>
  !g.genislik || !g.yukseklik || g.genislik / g.yukseklik < KISALTMA_ORANI;

export const KisalanGorsel: React.FC<{
  adres: string | null;
  gorsel: PaylasimGorseli;
  /** Serideki fotoğraflardan biri bile dikse hepsi aynı çerçevede: kaydırınca yükseklik zıplamıyor. */
  kisalir: boolean;
  acik: boolean;
  onCevir: () => void;
}> = ({ adres, gorsel, kisalir, acik, onCevir }) => {
  const oran = gorsel.genislik && gorsel.yukseklik ? `${gorsel.genislik} / ${gorsel.yukseklik}` : undefined;
  if (!kisalir) {
    return (
      <div className="w-full bg-gray-50" style={{ aspectRatio: oran }}>
        {adres ? (
          <img src={adres} alt={gorsel.alt ?? ''} loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <span className="block h-full w-full animate-pulse bg-gray-100" />
        )}
      </div>
    );
  }
  const cerceve = acik ? '' : 'aspect-[4/3] lg:aspect-[16/9]';
  if (!adres) return <span className={`block w-full animate-pulse bg-gray-100 ${cerceve}`} style={acik ? { aspectRatio: oran } : undefined} />;
  return (
    <button
      type="button"
      onClick={onCevir}
      aria-expanded={acik}
      aria-label={`${acik ? 'Fotoğrafı kısalt' : 'Fotoğrafın tamamını gör'}${gorsel.alt ? `: ${gorsel.alt}` : ''}`}
      className={`relative block w-full cursor-pointer overflow-hidden bg-gray-50 focus-visible:-outline-offset-2 ${cerceve} ${ODAK_HALKASI}`}
    >
      <img
        src={adres}
        alt=""
        loading="lazy"
        className={`w-full ${acik ? 'h-auto' : `h-full ${gorselKisaltilirMi(gorsel) ? 'object-cover object-[center_40%]' : 'object-contain'}`}`}
      />
      {!acik && (
        <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/70 px-3 py-1 text-[13px] font-semibold text-white">
          Tamamını gör
        </span>
      )}
    </button>
  );
};
