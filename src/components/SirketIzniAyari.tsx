import React from 'react';
import { Building2 } from 'lucide-react';
import { ODAK_HALKASI } from '../lib/renk-token';
import { sirketIzniniYaz, useSirketIzni } from '../lib/useSirketIzni';

/** Ayarlar'daki anahtar satırı. Yalnız ayarlar açıkken kuruluyor, ayar o zaman okunuyor. */
export const SirketIzniAyari: React.FC = () => {
  const izin = useSirketIzni();
  const [islemde, setIslemde] = React.useState(false);
  const [hata, setHata] = React.useState(false);
  const acik = izin === true;

  const degistir = async () => {
    setIslemde(true);
    setHata(false);
    try {
      await sirketIzniniYaz(!acik);
    } catch {
      setHata(true);
    } finally {
      setIslemde(false);
    }
  };

  return (
    <div className="px-4 py-3">
      <div className="flex items-start gap-3.5">
        <span aria-hidden className="mt-2.5 flex h-6 w-6 shrink-0 items-center justify-center text-gray-900">
          <Building2 className="h-6 w-6" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1 py-1.5">
          <p id="sirket-izni-adi" className="text-[16px] leading-snug text-gray-900">
            Başvurduğum ve kaydettiğim şirketler paylaşımlarımı görsün
          </p>
          <p id="sirket-izni-aciklama" className="mt-1 text-sm leading-relaxed text-gray-600">
            Kulüp paylaşımların görünmez. Şirkete kaydettiğin bildirilmez.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={acik}
          aria-labelledby="sirket-izni-adi"
          aria-describedby="sirket-izni-aciklama"
          aria-busy={islemde}
          /* Okunamayan ayar değiştirilmiyor: ekrandaki "kapalı" gerçek durum olmayabilir. */
          disabled={islemde || typeof izin !== 'boolean'}
          onClick={degistir}
          className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-50 ${ODAK_HALKASI}`}
        >
          <span aria-hidden className={`relative inline-block h-6 w-11 rounded-full transition-colors ${acik ? 'bg-blue-600' : 'bg-gray-300'}`}>
            <span
              className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                acik ? 'translate-x-[22px]' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      </div>
      {(hata || izin === null) && (
        <p role="alert" className="mt-1 pl-[38px] text-sm font-semibold text-red-700">
          {hata ? 'Ayar kaydedilemedi. Bağlantını kontrol edip tekrar dene.' : 'Bu ayar şu an alınamadı. Sayfayı yenileyip tekrar dene.'}
        </p>
      )}
    </div>
  );
};
