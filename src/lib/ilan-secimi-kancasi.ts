import * as React from 'react';
import { bakilanIlanlar } from './bakilan-ilanlar-kancasi';
import { ilanBellegi } from './ilan-ayrinti';
import { ilanOneki } from './ilan-bellek';
import { ilanSecimiKur, secimKaydiEkle, secimKaydiOku } from './ilan-secimi.mjs';

const kartinYeri = (id: string) => document.getElementById(`internship-card-${id}`)?.getBoundingClientRect().top ?? null;

/**
 * Seçim deposunun ekrana bağlanması; /staj-ilanlari, şehir, konu ve bölüm
 * sayfaları AYNI kuralı kullanıyor. `idler` ekrandaki sırayla ve `useMemo`lu
 * gelmeli; `acik` yan kutunun çizildiği durum.
 */
/* `bakilanaYaz`: Fırsatlar (29 Aralık 2026) aynı kancayı kullanıyor; "Baktın" yalnız ilanlarda. */
export function useIlanSecimi(idler: readonly string[], acik: boolean, bakilanaYaz = true) {
  const [donus] = React.useState(() => (typeof window === 'undefined' ? null : secimKaydiOku(window.history.state)));
  const [secim] = React.useState(() => {
    /* Liste dışı ilan ancak satırı eldeyse geri geliyor; yenilemede bellek boş, kutu da boş kalırdı. */
    const disarida = Boolean(donus?.disarida && ilanBellegi.oku(ilanOneki(donus.id)));
    const depo = ilanSecimiKur(donus?.id ?? null, disarida);
    depo.listeyiYaz(idler);
    return depo;
  });
  React.useLayoutEffect(() => {
    secim.listeyiYaz(idler);
  }, [secim, idler]);
  /*
    GERİ DÖNÜŞ: seçili kart, ilan sayfasına giderken ekranın neresindeyse
    yine orada. Kaydırma miktarı değil kartın yeri saklanıyor; geri dönüşte
    süzgeç sıfırlandığı için liste uzayabiliyor.
  */
  React.useLayoutEffect(() => {
    if (!acik || !donus || donus.ust === null) return;
    const yer = kartinYeri(donus.id);
    if (yer !== null) window.scrollBy(0, yer - donus.ust);
    /* Yer bir kez kullanılıyor: liste süzgeçle boşalıp yeniden çizilince sayfa kaymasın. */
    window.history.replaceState(secimKaydiEkle(window.history.state, donus.id), '');
    /* Yalnız açılışta: sonradan pencere genişlerse sayfa kendiliğinden kaymasın. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const sec = React.useCallback(
    (id: string) => {
      secim.sec(id);
      /* Yalnız kullanıcının bastığı: kendiliğinden seçilen ilk ilan buradan geçmiyor. */
      if (bakilanaYaz) bakilanIlanlar.ekle(id);
      window.history.replaceState(secimKaydiEkle(window.history.state, id, null, secim.disaridaMi()), '');
    },
    [secim, bakilanaYaz],
  );
  /** İlan sayfasına geçmeden hemen önce çağrılıyor. */
  const yeriniYaz = React.useCallback((id: string) => {
    window.history.replaceState(secimKaydiEkle(window.history.state, id, kartinYeri(id), secim.disaridaMi()), '');
  }, [secim]);
  return { secim, sec, yeriniYaz };
}
