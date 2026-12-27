import React from 'react';
import { baglantilarimiGetir } from '../../lib/queries/sosyal';
import { TaniyorOlabilecegin, useMeslekiAlan } from './MeslekiAlanParcalari';

/**
 * KENDİ PROFİLİNDE KİŞİ ÖNERİLERİ — sağ sütunun son kutusu.
 *
 * Kart, sorgu, sunucu kuralı ve bağlantı isteği Topluluk'takinin aynısı;
 * burada yalnız hariç tutulacaklar okunuyor. Bağlantı listesi okunamazsa
 * öneri hiç yapılmıyor: zaten bağlı olduğun kişi yeni diye gösterilmesin.
 *
 * GEÇ BAŞLIYOR: sorgu zinciri alandaki bütün üyeleri okuyup her aday için
 * sunucuya soruyor. Profilin kendi verisiyle yarışmasın diye tarayıcının
 * boş anını bekliyor. Sütunun sonunda olduğu için geç gelmesi hiçbir
 * kutuyu kaydırmıyor; bu yüzden yer tutucu da çizilmiyor.
 */
export const ProfilOnerileri: React.FC<{
  kullaniciId: string;
  bolumId: string | null;
  onNavigate: (yol: string) => void;
}> = ({ kullaniciId, bolumId, onNavigate }) => {
  const [haric, setHaric] = React.useState<Set<string> | null>(null);
  React.useEffect(() => {
    let iptal = false;
    const getir = () => {
      baglantilarimiGetir(kullaniciId)
        .then((b) => {
          if (!iptal) setHaric(new Set([kullaniciId, ...[...b.kabul, ...b.gelen, ...b.giden].map((k) => k.kisiId)]));
        })
        .catch(() => undefined);
    };
    /* Safari'de requestIdleCallback yok. */
    const bosta = typeof window.requestIdleCallback === 'function';
    const z = bosta ? window.requestIdleCallback(getir, { timeout: 3000 }) : window.setTimeout(getir, 1500);
    return () => {
      iptal = true;
      if (bosta) window.cancelIdleCallback(z as number);
      else window.clearTimeout(z as number);
    };
  }, [kullaniciId]);
  /* `undefined` bölüm: kanca hariç listesi gelene kadar istek atmıyor. */
  const veri = useMeslekiAlan(kullaniciId, haric ? bolumId : undefined, haric);
  return <TaniyorOlabilecegin profilde veri={veri} benId={kullaniciId} onNavigate={onNavigate} />;
};
