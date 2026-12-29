import * as React from 'react';
import { parcayiGetir } from './gecikmeli';
import { beklemeyeAl } from './parca-bekle.mjs';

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
    parca ? ({ then: (coz: (m: Parca) => void) => coz(parca!) } as unknown as Promise<Parca>) : parcayiGetir(yukle).then((b) => (parca ??= { default: b })),
  );
  /* Burada düşerse yenileme yok: ekran çizilince `lazy` bekleyerek yeniden istiyor. */
  const onden = (): Promise<void> =>
    getir().then(
      () => undefined,
      (hata) => {
        throw beklemeyeAl(hata);
      },
    );
  /*
    Henüz istenmeyen ekran için boşta indirme: düşerse sayfa yenilenmiyor
    (index.html işarete bakıyor). Olayı durdurmak yetmiyordu: index.html'in
    dinleyicisi yine çalışıp sayfayı yeniliyordu (ölçüldü, 29 Aralık 2026).
    Ekran açılınca `lazy` bekleyerek yeniden deniyor.
  */
  const sessizce = async (): Promise<void> => {
    if (parca) return;
    try {
      await getir();
    } catch (hata) {
      beklemeyeAl(hata);
    }
  };
  return { Bilesen, onden, sessizce };
}
