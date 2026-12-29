import React from 'react';

/* Mavi kutunun boyu ve satır başına en çok uzama (kullanıcı onaylı sınırlar). */
const KUTU_EN_AZ = 165;
const KUTU_OLAGAN = 200;
const KUTU_EN_COK = 300;
const KART_SATIRI_PAYI = 24;
const MENU_SATIRI_PAYI = 16;

/**
 * İKİ SÜTUN AYNI HİZADA BİTSİN (Rehber, bilgisayar, 29 Aralık 2026)
 *
 * Sağdaki listenin boyu konuya ve pencereye göre değişiyor, soldaki menünün
 * boyu sabit. Fark sırayla kapanıyor:
 *   sağ kısa  → listenin altına öneri rehberleri (ikişer), kalanı satırlar
 *               uzayarak (CSS; sütun zaten geriliyor) ve kutu biraz kısalarak
 *   sağ uzun  → önce mavi kutu, sonra menü satırları uzuyor
 * Daha da uzun listede (arama sonucu) sol sütun kaydırırken yanda kalıyor.
 *
 * Yalnız CSS ile olmuyor: önerinin kaç tane çizileceği boydan çıkıyor. Ölçüm
 * çizimden ÖNCE yapılıyor, kullanıcı ara hâli görmüyor.
 *
 * @param anahtar içerik değişince değişen dize; öneri sayısı baştan hesaplanıyor
 * @param kartSatiri listedeki kart satırı sayısı
 * @returns çizilecek öneri sayısı
 */
export function useSutunDengesi(
  etkin: boolean,
  solRef: React.RefObject<HTMLElement | null>,
  sagRef: React.RefObject<HTMLElement | null>,
  { anahtar, kartSatiri, oneriVar }: { anahtar: string; kartSatiri: number; oneriVar: number },
): number {
  const [durum, setDurum] = React.useState({ anahtar, adet: 0 });
  const adet = durum.anahtar === anahtar ? durum.adet : 0;

  React.useLayoutEffect(() => {
    const sol = solRef.current;
    const sag = sagRef.current;
    if (!etkin || !sol || !sag) return;
    const kutu = sol.querySelector<HTMLElement>('[data-ilan-kutusu]');

    const olc = () => {
      sag.style.alignSelf = 'start';
      sol.style.setProperty('--satir-payi', '0px');
      if (kutu) kutu.style.height = `${KUTU_OLAGAN}px`;
      const fark = sag.getBoundingClientRect().height - sol.getBoundingClientRect().height;
      sag.style.alignSelf = '';

      /* Satırlar payı kadar uzadıktan sonra sağın hâlâ eksiği (eksi) ya da fazlası (artı). */
      const kalan = fark < 0 ? Math.min(fark + KART_SATIRI_PAYI * (kartSatiri + adet / 2), 0) : fark;
      if (kalan < 0 && adet < oneriVar) {
        setDurum({ anahtar, adet: Math.min(adet + 2, oneriVar) });
        return;
      }
      const kutuPayi = kutu ? Math.min(Math.max(kalan, KUTU_EN_AZ - KUTU_OLAGAN), KUTU_EN_COK - KUTU_OLAGAN) : 0;
      if (kutu) kutu.style.height = `${KUTU_OLAGAN + kutuPayi}px`;
      const satirPayi = Math.min(Math.max(fark - kutuPayi, 0) / sol.querySelectorAll('li').length, MENU_SATIRI_PAYI);
      sol.style.setProperty('--satir-payi', `${satirPayi}px`);
      /* Pencereye sığmayan sütun üstten değil alttan yapışıyor; yoksa altı ulaşılamaz kalırdı. */
      sol.style.top = `min(85px, calc(100dvh - ${sol.getBoundingClientRect().height + 16}px))`;
    };
    olc();

    /* Yazı tipi, "Okudun" rozeti, kişi sonuçları: liste sonradan da uzayabiliyor. */
    const gozcu = new ResizeObserver(olc);
    gozcu.observe(sag);
    /* Pencere değişince önceki öneri sayısı fazla ya da eksik kalabilir; baştan. */
    let en = window.innerWidth;
    const boyut = () => {
      if (window.innerWidth !== en) {
        en = window.innerWidth;
        setDurum({ anahtar, adet: 0 });
      }
      olc();
    };
    window.addEventListener('resize', boyut);
    return () => {
      gozcu.disconnect();
      window.removeEventListener('resize', boyut);
    };
  }, [etkin, solRef, sagRef, anahtar, kartSatiri, oneriVar, adet]);

  return adet;
}
