import React from 'react';

/** Üst çubuk 72 + 16 aralık. */
const UST = 88;
const ALT_BOSLUK = 16;

/**
 * Yapışkan sütunun `top` değeri; sütunun içinde kaydırma çubuğu olmasın diye
 * (28 Aralık 2026, kullanıcı isteği).
 *
 * Ekrana sığan sütun üst çubuğun altında duruyor. Sığmayan sütun sayfayla
 * birlikte yukarı akıyor ve ALT kenarı ekranın altına gelince duruyor: sabit
 * `top` verilseydi alttaki satırlara sayfanın sonuna kadar ulaşılamazdı.
 */
export function useYapiskanUst(oge: HTMLElement | null): string {
  const [boy, setBoy] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!oge) return;
    const olc = () => setBoy(oge.offsetHeight);
    olc();
    const gozlemci = new ResizeObserver(olc);
    gozlemci.observe(oge);
    return () => gozlemci.disconnect();
  }, [oge]);
  return `min(${UST}px, calc(100dvh - ${boy + ALT_BOSLUK}px))`;
}
