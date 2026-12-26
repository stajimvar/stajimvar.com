import * as React from 'react';

/**
 * ÖNDEN İNDİRİLEBİLEN GECİKMELİ BİLEŞEN (23 Aralık 2026)
 *
 * `React.lazy` parça elde olsa bile bir kez askıya alıyor ve yedeği
 * çiziyor. `onden()` tamamlandıysa burada SENKRON çözülen bir söz veriliyor:
 * bileşen ilk çizimde yerinde (ListingPage'deki yöntemle aynı).
 */
export function tembel<P>(yukle: () => Promise<React.ComponentType<P>>) {
  type Parca = { default: React.ComponentType<P> };
  let parca: Parca | null = null;
  const getir = async (): Promise<Parca> => (parca ??= { default: await yukle() });
  const Bilesen = React.lazy(() =>
    parca ? ({ then: (coz: (m: Parca) => void) => coz(parca!) } as unknown as Promise<Parca>) : getir(),
  );
  const onden = (): Promise<void> => getir().then(() => undefined);
  /*
    Henüz istenmeyen ekran için boşta indirme: düşerse index.html'in
    `vite:preloadError` kurtarması kullanıcının baktığı sayfayı yenilemesin.
    Ekran açılınca `lazy` yeniden deniyor, kurtarma o zaman çalışıyor.
  */
  const sessizce = async (ad: string): Promise<void> => {
    if (parca) return;
    const sustur = (e: Event) => {
      const yuk = (e as Event & { payload?: { message?: string } }).payload;
      if (!String(yuk?.message ?? '').includes(`${ad}-`)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('vite:preloadError', sustur, true);
    try {
      await getir();
    } catch {
      /* Ekran açılınca yeniden denenecek. */
    } finally {
      window.removeEventListener('vite:preloadError', sustur, true);
    }
  };
  return { Bilesen, onden, sessizce };
}
