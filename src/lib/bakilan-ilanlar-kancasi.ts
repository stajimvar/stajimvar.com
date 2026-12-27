import * as React from 'react';
import { BAKILAN_ANAHTARI, bakilanDeposuKur } from './bakilan-ilanlar.mjs';

/** Uygulamanın tek deposu; kurallar lib/bakilan-ilanlar. */
export const bakilanIlanlar = bakilanDeposuKur(() => (typeof window === 'undefined' ? null : window.localStorage));

/* İlan yeni sekmede açılınca bu sekmedeki liste de işaretlensin. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === BAKILAN_ANAHTARI) bakilanIlanlar.tazele();
  });
}

/** Kart kendisi abone: işaret değişince liste yeniden çizilmiyor. */
export function useBakildi(id: string): boolean {
  return React.useSyncExternalStore(
    bakilanIlanlar.abone,
    () => bakilanIlanlar.bakildiMi(id),
    () => false,
  );
}
