import React from 'react';

/**
 * "ÖNE ÇIKAR" EYLEMİ — kartta ve ayrıntı katmanında aynı davranış.
 *
 * Yazma sayfada (iyimser; hata olursa sayfa geri alıp fırlatıyor). Burada
 * yalnız düğmenin kilidi, hata cümlesi ve odağı var.
 *
 * ODAK: kartta öne çıkarınca kart listenin başına gidiyor ve düğme kartın
 * başka bir yerinde yeniden çiziliyor; odak verilmeseydi `body`ye düşer,
 * klavye kullanıcısı sayfanın başına savrulurdu. Odak kartı da görünür alana
 * getiriyor. Yalnız işlemi başlatan kart odak alıyor: yeni seçim eski kartı
 * da değiştiriyor ama o kart odağı çalmıyor.
 */
export function useOneCikar(secili: boolean, onCevir?: () => Promise<void>) {
  const dugmeRef = React.useRef<HTMLButtonElement>(null);
  const kilit = React.useRef(false);
  const odakBende = React.useRef(false);
  const [hata, setHata] = React.useState<string | null>(null);

  React.useLayoutEffect(() => {
    if (odakBende.current) dugmeRef.current?.focus();
  }, [secili]);

  const cevir = async () => {
    if (!onCevir || kilit.current) return;
    kilit.current = true;
    odakBende.current = true;
    setHata(null);
    try {
      await onCevir();
    } catch (sorun) {
      setHata(sorun instanceof Error ? sorun.message : 'Değişiklik kaydedilemedi.');
    } finally {
      kilit.current = false;
      /* Geri alma çizildikten sonra bırakılıyor: düğme o çizimde de yer değiştiriyor. */
      window.setTimeout(() => {
        odakBende.current = false;
      }, 0);
    }
  };

  return { dugmeRef, hata, cevir, etiket: secili ? 'Öne çıkarmayı kaldır' : 'Öne çıkar' };
}
