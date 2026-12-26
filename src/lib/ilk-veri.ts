import * as React from 'react';
import { onRenderKopyasiKullanilabilir } from './onrender-yedek.tsx';

/**
 * İLK VERİYİ ÖN RENDER EKRANDAYKEN BEKLE (20 Aralık 2026, PageSpeed mobil)
 *
 * SORUN
 * -----
 * Şehir sayfası (/staj-ilanlari/<şehir>) ve ilan sayfası (/ilan/…) verisini
 * React açıldıktan SONRA istiyor. İstek sürerken ekranda "Yükleniyor…"
 * ve kısa bir iskelet vardı; sayfa kısa kaldığı için koyu alt bilgi ekranın
 * ortasına çıkıyor, veri gelince aşağı itiliyordu. Ölçüldü (Lighthouse,
 * telefon): bu tek kayma şehir sayfasında CLS 0,55, ilan sayfasında 0,19.
 * Google'ın sınırı 0,1. Üstelik ön render edilmiş tam sayfa zaten
 * ekrandaydı; React onu silip yerine boş bir ekran koyuyordu.
 *
 * ÇÖZÜM
 * -----
 * Sayfa ilk kez bu adresle açıldıysa (ön render kopyası bu adres için
 * varsa) bileşen veriyi beklerken ASKIYA ALINIYOR (`React.use`). En dıştaki
 * Suspense sınırı (main.tsx) o sırada ön render edilen sayfanın kendisini
 * çiziyor; kullanıcı veri gelene kadar tam sayfayı görmeye devam ediyor ve
 * React sayfayı veriyle birlikte tek seferde çiziyor.
 *
 * Uygulama içi gezinmede (kopya başka adresin) hiçbir şey değişmiyor:
 * `undefined` dönüyor ve bileşen eskisi gibi kendi yüklemesini yapıyor.
 *
 * Hata askıya almayı bozmasın diye söz asla reddedilmiyor; sonuç
 * `{ hata: true }` olarak dönüyor ve bileşen kendi hata ekranını çiziyor.
 */
/** `hata` true ise `deger` yok. */
export type IlkVeri<T> = { hata: boolean; deger?: T };

const sozler = new Map<string, Promise<IlkVeri<unknown>>>();
let bitti = false;

export function ilkVeriyiBekle<T>(anahtar: string, getir: () => Promise<T>): IlkVeri<T> | undefined {
  if (bitti || !onRenderKopyasiKullanilabilir()) return undefined;
  let soz = sozler.get(anahtar) as Promise<IlkVeri<T>> | undefined;
  if (!soz) {
    soz = getir().then(
      (deger): IlkVeri<T> => ({ hata: false, deger }),
      (): IlkVeri<T> => ({ hata: true }),
    );
    sozler.set(anahtar, soz as Promise<IlkVeri<unknown>>);
  }
  return React.use(soz);
}

/**
 * İlk açılış bitti: bileşen veriyi ilk çiziminde kullandı. Bundan sonra
 * (aynı adrese geri dönülse bile) bekleme yok, eski veri de tutulmuyor;
 * bileşen her açılışta kendi isteğini yapıyor.
 */
export function ilkVeriKullanildi(): void {
  bitti = true;
  sozler.clear();
}
