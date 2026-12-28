import * as React from 'react';
import { bakilanDeposuKur } from './bakilan-ilanlar.mjs';

/*
  "OKUDUN" (29 Aralık 2026) — yalnız bu cihazda, sunucuya yazılmıyor.

  `rehber-gecmis.mjs` bunun yerine geçmiyor: orası yazı AÇILINCA yazıyor,
  12 kayıt ve 30 gün tutuyor. İlerleme çizgisi için yazının sonuna
  gelinmiş olması ve kaydın silinmemesi gerekiyor. Depo kuralları
  "Baktın" ile aynı (lib/bakilan-ilanlar), anahtar ayrı.
*/
export const OKUNAN_ANAHTARI = 'stajimvar:okunan-rehberler';

export const okunanRehberler = bakilanDeposuKur(
  () => (typeof window === 'undefined' ? null : window.localStorage),
  OKUNAN_ANAHTARI,
);

/* Rehber yeni sekmede okununca açık duran listede de görünsün. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === OKUNAN_ANAHTARI) okunanRehberler.tazele();
  });
}

export function useOkundu(slug: string): boolean {
  return React.useSyncExternalStore(
    okunanRehberler.abone,
    () => okunanRehberler.bakildiMi(slug),
    () => false,
  );
}

export function useOkunanSayisi(sluglar: string[]): number {
  return React.useSyncExternalStore(
    okunanRehberler.abone,
    () => sluglar.filter((s) => okunanRehberler.bakildiMi(s)).length,
    () => 0,
  );
}

/** Yazının sonu ekrana bu kadar yaklaşınca "sona geldi" sayılıyor. */
const SONA_PAY = 160;
/** Kaydırmadan sonu görünen kısa yazıda beklenen süre: açıp hemen çıkan okumuş sayılmasın. */
const KISA_YAZI_BEKLEME = 8000;

/** Yazının sonuna yaklaşılınca rehberi bu cihazda okundu işaretler. */
export function useSonunaGelinceOkundu(govde: React.RefObject<HTMLElement | null>, slug: string | undefined) {
  React.useEffect(() => {
    if (!slug || okunanRehberler.bakildiMi(slug)) return;
    const sondaMi = () => {
      const kutu = govde.current?.getBoundingClientRect();
      return Boolean(kutu && kutu.height > 0 && kutu.bottom <= window.innerHeight + SONA_PAY);
    };
    const bitir = () => {
      window.removeEventListener('scroll', kaydir);
      window.clearInterval(sayac);
    };
    const isaretle = () => {
      okunanRehberler.ekle(slug);
      bitir();
    };
    const kaydir = () => {
      /* Sayfa geçişindeki "başa dön" de kaydırma olayı üretiyor; en üstteyken sayılmıyor. */
      if (window.scrollY > 0 && sondaMi()) isaretle();
    };
    let gorunenSure = 0;
    const sayac = window.setInterval(() => {
      gorunenSure = !document.hidden && sondaMi() ? gorunenSure + 1000 : 0;
      if (gorunenSure >= KISA_YAZI_BEKLEME) isaretle();
    }, 1000);
    window.addEventListener('scroll', kaydir, { passive: true });
    return bitir;
  }, [govde, slug]);
}
