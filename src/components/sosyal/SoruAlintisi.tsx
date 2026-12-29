import React from 'react';
import { X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { RESMI_HESAP_ADI } from '../../lib/gunun-sorusu.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { ResmiTik } from './ResmiTik';

/**
 * StajımVar'ın avatarı, adı, işareti ve alt satırı; günün sorusunda ve
 * alıntısında aynı. Avatar ile ad aynı yere gittiği için klavyede tek durak.
 */
export const StajimvarKimligi: React.FC<{
  altSatir: string;
  /** Verilmezse bağlantı sayfayı normal yoldan açıyor. */
  onProfilAc?: (kullaniciAdi: string) => void;
  /** Paylaşım kutusunda: yazılmakta olan cevap kaybolmasın. */
  yeniSekme?: boolean;
  buyuk?: boolean;
}> = ({ altSatir, onProfilAc, yeniSekme = false, buyuk = false }) => {
  const baglanti = {
    href: profilYolu(RESMI_HESAP_ADI),
    ...(yeniSekme ? { target: '_blank', rel: 'noopener' } : {}),
    onClick: (olay: React.MouseEvent) => {
      if (yeniSekme || !onProfilAc) return;
      if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
      olay.preventDefault();
      onProfilAc(RESMI_HESAP_ADI);
    },
  };
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <a {...baglanti} tabIndex={-1} aria-hidden className="shrink-0 rounded-full">
        <img
          src="/icon-yazi-192.png"
          alt=""
          width={44}
          height={44}
          className={`${buyuk ? 'h-11 w-11' : 'h-9 w-9'} rounded-full border border-gray-200 object-cover`}
        />
      </a>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-sm font-bold leading-tight text-gray-900">
          <a {...baglanti} className={`rounded hover:underline ${ODAK_HALKASI}`}>StajımVar</a>
          <ResmiTik resmiMi className="h-4 w-4" />
        </span>
        <span className="block text-[13px] leading-snug text-gray-600">{altSatir}</span>
      </span>
    </span>
  );
};

/**
 * GÜNÜN SORUSU ALINTISI (28 Aralık 2026, kullanıcı isteği: "tweet alıntılar gibi")
 *
 * Paylaşım kutusunda ve cevabın çizildiği her yerde aynı kart. Soru gerçek bir
 * paylaşım satırı değil, listedeki sabit bir metin; bu yüzden tarih, beğeni ya
 * da "paylaşımı aç" yok.
 *
 * Bütün düğümler `span`: profil ızgarasında kart bir düğmenin içinde.
 */
export const SoruAlintisi: React.FC<{
  soru: string;
  /** Yalnız paylaşım kutusunda; verilmezse düğme çizilmiyor. */
  onKaldir?: () => void;
  onProfilAc?: (kullaniciAdi: string) => void;
  /** Yazılırken: StajımVar bağlantısı yeni sekmede, yarım cevap kaybolmasın. */
  yeniSekme?: boolean;
  /** Izgara hücresi: yer dar ve hücre bir düğme; bağlantı ve tik oraya girmiyor. */
  dar?: boolean;
  className?: string;
}> = ({ soru, onKaldir, onProfilAc, yeniSekme = Boolean(onKaldir), dar = false, className = '' }) => {
  if (dar) {
    return (
      <span className={`block w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1 text-left text-[13px] leading-snug ${className}`}>
        <span className="block truncate font-bold text-gray-900">StajımVar</span>
        <span className="line-clamp-2 break-words font-normal text-gray-700">{soru}</span>
      </span>
    );
  }
  return (
    <span className={`relative block min-w-0 rounded-2xl border border-gray-200 bg-white p-3 text-left ${className}`}>
      <span className={`block ${onKaldir ? 'pr-10' : ''}`}>
        <StajimvarKimligi altSatir="Günün sorusu" onProfilAc={onProfilAc} yeniSekme={yeniSekme} />
      </span>
      <span className="mt-2 block break-words text-[15px] font-semibold leading-snug text-gray-900">{soru}</span>
      {onKaldir && (
        <button
          type="button"
          onClick={onKaldir}
          aria-label="Soruyu kaldır"
          className={`absolute right-1 top-1 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      )}
    </span>
  );
};
