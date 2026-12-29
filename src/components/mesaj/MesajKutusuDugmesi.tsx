import React from 'react';
import { MessageCircle } from 'lucide-react';
import { gecikmeli } from '../../lib/gecikmeli';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { BildirimRozeti, YAZILI_DUGME, YaziliDugmeIci } from '../BildirimMerkezi';
import { useMesajSayaclari } from './mesajDinleme';
import { pencereGizliMi } from '../../lib/mesaj-pencereleri.mjs';
import { useGenisEkran } from '../sosyal/useGenisEkran';

/* Panel ilk tıklamada iniyor (fare üstüne gelince önden); ilk yük büyümüyor. */
const paneliIndir = () => import('./MesajPaneli');
const MesajPaneli = gecikmeli(() => paneliIndir().then((m) => ({ default: m.MesajPaneli })));

/**
 * ÜST ÇUBUKTAKİ MESAJ İKONU — zilin yanında
 *
 * Gerçek `<a href="/mesajlar">`: orta tuş ve "yeni sekmede aç" çalışıyor,
 * sol tık uygulama içi gezinme. Kendi sayısını kendisi okuyor: aynı düğme
 * sitenin üst çubuğunda ve Ağım'ın telefondaki kompakt çubuğunda duruyor;
 * sayıyı çağıranlardan taşımak iki ayrı veri yolu demekti.
 *
 * GENİŞ EKRANDA PANEL (28 Aralık 2026, kullanıcı isteği): sol tık sayfa
 * değiştirmiyor, `MesajPaneli`ni açıyor. Dar ekranda ve zaten /mesajlar'dayken
 * bağlantı eskisi gibi sayfaya gidiyor.
 *
 * ROZET: `okunmamisSohbet + bekleyenIstek`. Sayılar alınamadıysa (`null`)
 * rozet ÇİZİLMİYOR — 0 uydurulmuyor; `BildirimRozeti` sıfırda da çizmiyor.
 * Rozet zilinkinin AYNISI (aynı bileşen, aynı renk): iki rozet yan yana iki
 * farklı biçimde durmasın.
 *
 * YALNIZ OTURUM AÇIK ÖĞRENCİDE: kararı çağıran veriyor (Header:
 * `isLoggedIn && userRole === 'student'`); bu bileşen çizildiyse sayıları
 * soruyor.
 */
export const MesajKutusuDugmesi: React.FC<{
  onNavigate: (yol: string) => void;
  /** Rozet rengi — zilin rozetiyle aynı değer çağırandan. */
  renk?: string;
  /** Köşe ve renk; ölçü (44×44) ve `relative` her zaman buradan. */
  className?: string;
  /** Masaüstü üst çubuğu: simgenin altında "Mesajlar" yazısı (BildirimMerkezi, YAZILI_DUGME). */
  yazili?: boolean;
}> = ({ onNavigate, renk = '#2563EB', className, yazili = false }) => {
  const sayac = useMesajSayaclari(true);
  const [acik, setAcik] = React.useState(false);
  const dugmeRef = React.useRef<HTMLAnchorElement>(null);
  const genis = useGenisEkran();
  const panelli = genis && !pencereGizliMi(window.location.pathname);
  const toplam = sayac ? sayac.okunmamisSohbet + sayac.bekleyenIstek : null;
  return (
    <>
    <a
      ref={dugmeRef}
      data-mesaj-dugmesi
      href="/mesajlar"
      onClick={(olay) => {
        if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
        olay.preventDefault();
        if (panelli) setAcik((a) => !a);
        else onNavigate('/mesajlar');
      }}
      onPointerEnter={panelli ? () => void paneliIndir().catch(() => {}) : undefined}
      aria-haspopup={panelli ? 'dialog' : undefined}
      aria-expanded={panelli ? acik : undefined}
      aria-label={toplam && toplam > 0 ? `Mesajlar, ${toplam} yeni` : 'Mesajlar'}
      /*
        Köşe taban dizede YOK, çağırandan: üst çubuk `rounded-xl` (zille
        aynı), Ağım çubuğu `rounded-full`. İkisi aynı dizede dursaydı
        hangisinin kazanacağı CSS sırasına kalırdı.
      */
      className={yazili ? `${YAZILI_DUGME} ${ODAK_HALKASI}` : `relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center ${RENK_GECISI} ${
        className ?? 'rounded-xl text-gray-700 hover:bg-gray-100'
      } ${ODAK_HALKASI}`}
    >
      {yazili ? (
        <YaziliDugmeIci ikon={MessageCircle} yazi="Mesajlar" sayi={toplam} />
      ) : (
        <>
          <MessageCircle aria-hidden className="h-6 w-6" />
          <BildirimRozeti sayi={toplam} renk={renk} />
        </>
      )}
    </a>
    {acik && panelli && (
      <React.Suspense fallback={null}>
        <MesajPaneli
          bekleyenIstek={sayac ? sayac.bekleyenIstek : null}
          onNavigate={onNavigate}
          onKapat={(odagiDondur) => {
            setAcik(false);
            if (odagiDondur) dugmeRef.current?.focus();
          }}
        />
      </React.Suspense>
    )}
    </>
  );
};
