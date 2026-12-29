import React from 'react';
import { baglantilarimiGetir } from '../../lib/queries/sosyal';
import { bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { TaniyorOlabilecegin, useMeslekiAlan, type AlanBellegi } from './MeslekiAlanParcalari';

/**
 * PROFİLDE KİŞİ ÖNERİLERİ — yan sütunun son kutusu (kendi profilinde solda,
 * başkasınınkinde sağda).
 *
 * Kart, sorgu, sunucu kuralı ve bağlantı isteği Topluluk'takinin aynısı;
 * burada yalnız hariç tutulacaklar okunuyor. Bağlantı listesi okunamazsa
 * öneri hiç yapılmıyor: zaten bağlı olduğun kişi yeni diye gösterilmesin.
 *
 * GEÇ BAŞLIYOR: sorgu zinciri alandaki bütün üyeleri okuyup her aday için
 * sunucuya soruyor. Profilin kendi verisiyle yarışmasın diye tarayıcının
 * boş anını bekliyor. Sütunun sonunda olduğu için geç gelmesi hiçbir
 * kutuyu kaydırmıyor; bu yüzden yer tutucu da çizilmiyor.
 *
 * BAŞKASININ PROFİLİNDE (`bakilanId`, 29 Aralık 2026) aynı kutu, bakanın
 * önerileri; bakılan kişi listeden çıkıyor. Orada oturum belleğindeki hazır
 * liste yeterli: profilden profile gezerken aynı zincir her seferinde
 * baştan sorulmasın. Bağlantı işlemleri o kaydı zaten düşürüyor.
 */
export const ProfilOnerileri: React.FC<{
  kullaniciId: string;
  bolumId: string | null;
  onNavigate: (yol: string) => void;
  bakilanId?: string;
  adet?: number;
  /** Öneriler geldi ya da gelmeyeceği belli oldu; boyamadan önce haber veriliyor. */
  onBitti?: (kisiVar: boolean) => void;
}> = ({ kullaniciId, bolumId, onNavigate, bakilanId, adet, onBitti }) => {
  const [bellekYeter] = React.useState(
    () => Boolean(bakilanId) && Boolean((bellektenOku(kullaniciId, 'alan') as AlanBellegi | undefined)?.veri.oneriHazir),
  );
  const [okunamadi, setOkunamadi] = React.useState(false);
  const [haric, setHaric] = React.useState<Set<string> | null>(null);
  React.useEffect(() => {
    if (bellekYeter) return;
    let iptal = false;
    const getir = () => {
      baglantilarimiGetir(kullaniciId)
        .then((b) => {
          if (!iptal) setHaric(new Set([kullaniciId, ...[...b.kabul, ...b.gelen, ...b.giden].map((k) => k.kisiId)]));
        })
        .catch(() => !iptal && setOkunamadi(true));
    };
    /* Safari'de requestIdleCallback yok. */
    const bosta = typeof window.requestIdleCallback === 'function';
    const z = bosta ? window.requestIdleCallback(getir, { timeout: 3000 }) : window.setTimeout(getir, 1500);
    return () => {
      iptal = true;
      if (bosta) window.cancelIdleCallback(z as number);
      else window.clearTimeout(z as number);
    };
  }, [kullaniciId, bellekYeter]);
  /* `undefined` bölüm: kanca hariç listesi gelene kadar istek atmıyor. */
  const veri = useMeslekiAlan(kullaniciId, haric ? bolumId : undefined, haric);
  const bitti = okunamadi || veri.durum === 'hata' || (veri.durum === 'hazir' && (!veri.alan || veri.oneriHazir));
  const kisiVar = veri.oneriAyni.length + veri.oneriIliskili.length > 0;
  React.useLayoutEffect(() => {
    if (bitti) onBitti?.(kisiVar);
  }, [bitti, kisiVar, onBitti]);
  return <TaniyorOlabilecegin profilde adet={adet} gizliId={bakilanId} veri={veri} benId={kullaniciId} onNavigate={onNavigate} />;
};
