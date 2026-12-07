import React from 'react';
import { Ban } from 'lucide-react';
import { SosyalHata } from '../../lib/queries/sosyal';
import { kullaniciyiEngelle } from '../../lib/queries/engel';
import { NOKTALAR_TETIGI, OnayliEylemMenusu } from './BaglantiKaldirMenusu';

/**
 * ENGELLE — "⋯" → "Engelle" → onay (8 Aralık 2026, kullanıcı kararı)
 *
 * Profilin ziyaretçi satırında ve sohbet başlığında. Bağlantı kaldırmanın
 * onaylı menüsü (`OnayliEylemMenusu`) aynen: yanlışlıkla dokunuşla kimse
 * engellenmiyor.
 *
 * ONAY CÜMLESİ ÖLÇÜLENİ SÖYLÜYOR (20261107010000, 20270225010000):
 *   - profil ve mesajlaşma iki yönde kapanıyor (`engelli_mi` iki yönlü),
 *   - bağlantı ve bekleyen istek siliniyor (`blocks_baglantiyi_kaldir`)
 *     ve engeli kaldırmak onu geri getirmiyor,
 *   - karşı tarafa bildirim gitmiyor (hiçbir tetikleyici bildirim yazmıyor).
 * Ada ek eklenmiyor ("Mehmet'i" gibi ekler ada göre değişiyor); cümle
 * "… engellensin mi?" kalıbında.
 *
 * Hata menünün dışında, satırın altında `role="alert"` ile yazılıyor:
 * menü onaydan sonra kapanıyor, hata onunla birlikte kaybolmasın.
 */
export const EngelMenusu: React.FC<{
  benId: string;
  hedefId: string;
  /** Onay cümlesindeki ad. */
  ad: string;
  /** Engel yazıldıktan sonra: sayfa artık o kişiyi gösteremez, çağıran yönlendiriyor. */
  onEngellendi: () => void;
}> = ({ benId, hedefId, ad, onEngellendi }) => {
  const [islemde, setIslemde] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);

  const engelle = async () => {
    if (islemde) return;
    setIslemde(true);
    setHata(null);
    try {
      await kullaniciyiEngelle(benId, hedefId);
      onEngellendi();
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'Engellenemedi. Yeniden deneyebilirsin.');
    } finally {
      setIslemde(false);
    }
  };

  return (
    <div className="relative shrink-0">
      <OnayliEylemMenusu
        tetik={NOKTALAR_TETIGI}
        eylem={{ etiket: 'Engelle', ikon: <Ban aria-hidden className="h-4 w-4 text-gray-600" /> }}
        onay={{
          soru: `${ad} engellensin mi?`,
          aciklama:
            'Birbirinizin profilini göremez ve mesajlaşamazsınız. Bağlantınız varsa kalkar; engeli kaldırsan da geri gelmez. Karşı tarafa bildirim gitmez. Engelini Ayarlar › Engellediklerim’den kaldırabilirsin.',
          dugme: 'Engelle',
          islemdeDugme: 'Engelleniyor…',
        }}
        islemde={islemde}
        onOnayla={() => void engelle()}
      />
      {hata && (
        <p role="alert" className="absolute right-0 top-12 z-20 w-64 rounded-xl border border-rose-200 bg-white p-3 text-xs font-semibold text-rose-700 shadow">
          {hata}
        </p>
      )}
    </div>
  );
};
