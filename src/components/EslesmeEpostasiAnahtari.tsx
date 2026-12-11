import React from 'react';
import { supabase } from '../lib/supabase';

/**
 * BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI (20270305010000).
 *
 * Kayıttaki "Yeni staj ilanı ve burs duyurularını e-posta ile almak
 * istiyorum" kutusu (profiles.marketing_consent) bu e-postanın iznidir.
 * Buradan açılıp kapanıyor; her değişiklik metnin sürümüyle birlikte
 * eposta_riza_kayitlari'na yazılıyor (KVKK: rızanın ispatı).
 *
 * Varsayılan KAPALI: izin vermeyen öğrenciye hiç gitmiyor.
 */
export const ESLESME_RIZA_METNI_SURUMU = 1;

export const ESLESME_RIZA_METNI =
  'Bölümüme uygun yeni staj ve iş ilanlarını ve yeni burs duyurularını e-postayla almak istiyorum';

export const EslesmeEpostasiAnahtari: React.FC = () => {
  const [acik, setAcik] = React.useState<boolean | null>(null);
  const [durum, setDurum] = React.useState('');

  React.useEffect(() => {
    let iptal = false;
    void (supabase.rpc as any)('eslesme_epostasi_durumu').then(
      ({ data, error }: { data: boolean | null; error: unknown }) => {
        if (iptal) return;
        if (error) {
          setDurum('Tercih okunamadı. Sayfayı yenileyip yeniden dene.');
          return;
        }
        setAcik(Boolean(data));
      },
    );
    return () => {
      iptal = true;
    };
  }, []);

  const degistir = async (yeni: boolean) => {
    setAcik(yeni);
    setDurum('');
    const { error } = await (supabase.rpc as any)('eslesme_epostasi_ayarla', {
      p_acik: yeni,
      p_metin_surumu: ESLESME_RIZA_METNI_SURUMU,
    });
    if (error) {
      setAcik(!yeni);
      setDurum('Tercih kaydedilemedi. Yeniden dene.');
    } else {
      setDurum('Kaydedildi.');
    }
  };

  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={acik ?? false}
          disabled={acik === null}
          onChange={(e) => void degistir(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#2563EB]"
        />
        <span>
          <span className="block text-sm font-bold text-gray-900">{ESLESME_RIZA_METNI}</span>
          <span className="block text-xs text-gray-600">
            Profilindeki bölüme göre seçiyoruz. Günde en çok bir e-posta gelir; yeni bir şey
            yoksa hiç gelmez. Her e-postanın altındaki bağlantıyla da kapatabilirsin.
          </span>
        </span>
      </label>
      {durum && (
        <p role="status" className="mt-2 text-xs text-gray-600">
          {durum}
        </p>
      )}
    </div>
  );
};
