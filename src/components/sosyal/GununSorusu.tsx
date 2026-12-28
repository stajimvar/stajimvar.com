import React from 'react';
import { YUZEY } from '../../ui/tokens';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { StajimvarKimligi } from './SoruAlintisi';

/**
 * GÜNÜN SORUSU (28 Aralık 2026, kullanıcı isteği: "her gün bir tweeti belirsin,
 * cevaplamak isteyen cevaplar")
 *
 * Akışın başında StajımVar'ın paylaşımı gibi duruyor ama `posts` satırı değil:
 * beğeni, yorum ve gönder yok, çünkü bağlanacakları bir kayıt yok. "Cevapla"
 * paylaşım kutusunu bu soruyu alıntılamış hâlde açıyor (SoruAlintisi).
 */
export const GununSorusu: React.FC<{
  soru: string;
  onCevapla: () => void;
  onProfilAc: (kullaniciAdi: string) => void;
  /** Sağ altta cevaplayanlar (SoruCevaplari); sonradan gelince satırın boyu değişmiyor. */
  cevaplar?: React.ReactNode;
}> = ({ soru, onCevapla, onProfilAc, cevaplar }) => (
  <article
    aria-label="Günün sorusu"
    className={`bg-white ${YUZEY.kabuk} px-4 py-3 max-lg:mx-2.5 max-lg:rounded-2xl max-lg:border max-lg:px-3.5`}
  >
    <StajimvarKimligi altSatir="Günün sorusu · Bugün" onProfilAc={onProfilAc} buyuk />
    <p className="mt-2.5 break-words text-[19px] font-bold leading-snug text-gray-900">{soru}</p>
    <div className="mt-3 flex min-h-11 items-center justify-between gap-2">
      <button
        type="button"
        onClick={onCevapla}
        className={`inline-flex min-h-11 cursor-pointer items-center rounded-full bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        Cevapla
      </button>
      {cevaplar}
    </div>
  </article>
);
