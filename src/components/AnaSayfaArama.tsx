import React from 'react';
import { sayaclariDuzenle, sayaclariGetir, sayacSatiri } from '../lib/site-sayaclari.mjs';
import { supabase } from '../lib/supabase';

/*
  ANA SAYFA SAYAÇ SATIRI (30 Kasım 2026)

  Açık Türkiye ilanı, kontrol edilen bağlantı, son kontrol: tek sayaçtan
  (lib/site-sayaclari). Ön render aynı satırı aynı yerde yazıyor. Bölüm,
  şehir, zorunlu/gönüllü ve dönem süzgeçleri sol üstteki süzgeç
  simgesinin açtığı panelde (MatchedInternshipsView).
*/

/**
 * Ana sayfadaki kutu: tek sayacı (`ilan_sayaclari`) kendisi çekiyor. Gelene
 * kadar katalogun AYNI tanımlı sayıları (Türkiye kataloğu: açık ilan,
 * kontrol edilen bağlantı, son kontrol) yedek olarak kullanılıyor; şehir
 * ve dönem seçenekleri yalnız tek sayaçtan.
 */
export const AnaSayfaAramaKutusu: React.FC<{
  yedek: { turkiye: number | null; kontrolEdilenTurkiye: number | null; sonKontrolTurkiye: string | null } | null;
}> = ({ yedek }) => {
  const [sayaclar, setSayaclar] = React.useState<ReturnType<typeof sayaclariDuzenle> | null>(null);
  React.useEffect(() => {
    let iptal = false;
    sayaclariGetir(supabase)
      .then((s) => !iptal && setSayaclar(s))
      .catch(() => {
        /* Sayaç yoksa yedek satır; şehir seçeneği yok — sayı uydurulmuyor. */
      });
    return () => {
      iptal = true;
    };
  }, []);
  const satirKaynagi = sayaclar ?? (yedek ? { ...sayaclariDuzenle(null), ...yedek } : null);
  /*
    FORM PANELE TAŞINDI (30 Kasım 2026, kullanıcı isteği): bölüm, şehir,
    zorunlu/gönüllü ve dönem sol üstteki süzgeç simgesinin açtığı panelde
    (MatchedInternshipsView). Aynı süzgeç ekranda iki kez durmuyor; ana
    sayfada yalnız tek sayaçtan gelen satır kalıyor.
  */
  const metin = satirKaynagi ? sayacSatiri(satirKaynagi) : null;
  if (!metin) return null;
  return (
    <p className="mb-3 text-[13px] font-semibold leading-snug text-gray-700" data-sayac>
      {metin}
    </p>
  );
};
