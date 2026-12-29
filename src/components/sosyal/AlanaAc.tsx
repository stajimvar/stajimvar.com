import React from 'react';
import { Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/**
 * "ALANINDAKİLERE DE AÇ" — yalnız sahibinde, yalnız eski "bağlantılarım"
 * paylaşımında (28 Aralık 2026, kullanıcı kararı). Eski paylaşımlar kendi
 * kendine açılmıyor; sahibi tek tek ve onaylayarak açıyor. Kitle seçimi
 * kalktığı için geri daraltma yok, onay cümlesi bunu söylüyor.
 */
const DUGME = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold disabled:cursor-default disabled:opacity-50 ${RENK_GECISI} ${ODAK_HALKASI}`;

export const AlanaAc: React.FC<{ onAc: () => Promise<void>; fotografli?: boolean }> = ({ onAc, fotografli = false }) => {
  const [asama, setAsama] = React.useState<'kapali' | 'soruluyor' | 'gonderiliyor'>('kapali');
  const [hata, setHata] = React.useState<string | null>(null);

  const ac = async () => {
    if (asama === 'gonderiliyor') return;
    setAsama('gonderiliyor');
    setHata(null);
    try {
      await onAc();
    } catch (sorun) {
      setHata(sorun instanceof Error ? sorun.message : 'Paylaşım açılamadı. Yeniden deneyebilirsin.');
      setAsama('soruluyor');
    }
  };

  if (asama === 'kapali') {
    return (
      <button type="button" onClick={() => setAsama('soruluyor')} className={`${DUGME} text-blue-700 hover:bg-blue-50`}>
        <Users aria-hidden className="h-4 w-4" /> Alanındakilere de aç
      </button>
    );
  }
  return (
    <div role="group" aria-label="Alanındakilere de aç" className="space-y-2 rounded-xl bg-blue-50 p-3">
      <p className="text-[13px] leading-relaxed text-gray-800">
        Bu paylaşımı şu an yalnız bağlantıların görüyor. Açarsan alanındaki öğrenciler de görür; sonra yeniden
        daraltamazsın.
        {/* Açınca kitle 'profil' oluyor; şirketlerin gördüğü de o kitle. */}
        {fotografli && ' Fotoğraflarını, başvurduğun ve kaydettiğin şirketler de görebilir.'}
      </p>
      {hata && <p role="alert" className="text-[13px] font-semibold text-rose-700">{hata}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" autoFocus onClick={() => void ac()} disabled={asama === 'gonderiliyor'} className={`${DUGME} bg-blue-600 text-white hover:bg-blue-700`}>
          {asama === 'gonderiliyor' ? 'Açılıyor…' : 'Evet, aç'}
        </button>
        <button
          type="button"
          onClick={() => {
            setAsama('kapali');
            setHata(null);
          }}
          disabled={asama === 'gonderiliyor'}
          className={`${DUGME} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`}
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
};
