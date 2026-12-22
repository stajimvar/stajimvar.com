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
      className="h-24 w-24 rounded-full text-2xl ring-4 ring-white"
    />
  );
  return (
    <section aria-label="Profil fotoğrafın" className="flex flex-col items-center gap-2 text-center">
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
            className="absolute -bottom-0.5 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-blue-700 shadow-sm"
          >
            <Camera className="h-4 w-4" />
          </span>
        </button>
      ) : (
        <div className="shrink-0 rounded-full shadow-sm">{foto}</div>
      )}
      <p className="max-w-full break-words text-lg font-bold leading-tight text-gray-900">{ad}</p>
      {ek}
      {children}
    </section>
  );
};
