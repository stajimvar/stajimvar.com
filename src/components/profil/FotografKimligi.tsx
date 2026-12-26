import React from 'react';
import { Camera } from 'lucide-react';
import { ProfilFotografi } from '../sosyal/ProfilFotografi';
import { ODAK_HALKASI } from '../../lib/renk-token';

/*
  PROFİL DÜZENLEME — SOL KARTIN KİMLİK KISMI (22 Aralık 2026)

  Aynı görünüm üç yerden çiziliyor: fotoğrafı yönetebilen sosyal parça,
  sosyal satırı henüz olmayan hesap ve sosyal parçası verilmeyen ekran.
  Tek bileşen olmasının sebebi bu; yükleme ve kaldırma çağıranda kalıyor.
  `onDegistir` yoksa kamera düğmesi çizilmiyor: çalışmayan düğme yok.
*/
export const FotografKimligi: React.FC<{
  ad: string;
  yol: string | null;
  yedekAdres?: string | null;
  fotografYok?: boolean;
  onDegistir?: () => void;
  /** Hesap rozeti ve "Profilimi Görüntüle": düzenleme ekranından geliyor. */
  ek?: React.ReactNode;
  /** Kaldırma düğmesi, hata ve durum satırları. */
  children?: React.ReactNode;
}> = ({ ad, yol, yedekAdres = null, fotografYok = false, onDegistir, ek, children }) => {
  const foto = (
    <ProfilFotografi
      ad={ad || 'Profil'}
      yol={yol}
      yedekAdres={yedekAdres}
      className="h-18 w-18 rounded-full text-xl ring-2 ring-white lg:max-xl:h-14 lg:max-xl:w-14"
    />
  );
  return (
    <section aria-label="Profil fotoğrafın" className="flex items-center gap-3 lg:max-xl:gap-2.5">
      {onDegistir ? (
        <button
          type="button"
          onClick={onDegistir}
          aria-label={fotografYok ? 'Profil fotoğrafı ekle' : 'Profil fotoğrafını değiştir'}
          className={`relative shrink-0 cursor-pointer rounded-full shadow-sm ${ODAK_HALKASI}`}
        >
          {foto}
          <span
            aria-hidden
            className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white text-blue-700 shadow-sm"
          >
            <Camera className="h-3.5 w-3.5" />
          </span>
        </button>
      ) : (
        <div className="shrink-0 rounded-full shadow-sm">{foto}</div>
      )}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 lg:gap-0.5">
        <p className="max-w-full break-words text-base font-bold lg:text-[15px] leading-tight text-gray-900">{ad}</p>
        {ek}
        {children}
      </div>
    </section>
  );
};
