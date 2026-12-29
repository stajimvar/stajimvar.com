import * as React from 'react';
import { parcaYuklemeHatasiMi } from './parca-hatasi-tanima.mjs';
import { basariliYukleme, beklemeyeAl, parcaAdi, parcalariBekle } from './parca-bekle.mjs';

/** Yazılmış metin varken sayfa kendiliğinden yenilenmiyor; çubuk (parca-hatasi.tsx) bunu dinliyor. */
export const YENILEME_BEKLIYOR = 'sv-yenileme-bekliyor';

let sonYazilan: HTMLElement | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'input',
    (olay) => {
      if (olay.target instanceof HTMLElement) sonYazilan = olay.target;
    },
    { capture: true, passive: true },
  );
}
/** Kullanıcının yazdığı alan hâlâ ekranda ve dolu mu? Arama kutusu sayılmıyor. */
function yaziVar(): boolean {
  const a = sonYazilan;
  if (!a?.isConnected || !a.getClientRects().length) return false;
  if (a instanceof HTMLInputElement) return !['search', 'checkbox', 'radio'].includes(a.type) && a.value.trim() !== '';
  return a instanceof HTMLTextAreaElement ? a.value.trim() !== '' : Boolean(a.isContentEditable && a.textContent?.trim());
}

/** Taze belge: adres damgası bayat HTML'i aşıyor (index.html · kurtar ile aynı). */
export function tazeYenile(): void {
  const u = new URL(window.location.href);
  u.searchParams.set('sv', String(Date.now()));
  window.location.replace(u.pathname + u.search + u.hash);
}

/** Aynı anda düşen parçalar tek beklemeyi paylaşıyor. */
let bekleyen: ReturnType<typeof parcalariBekle> | null = null;
const HIC = new Promise<never>(() => {});

export async function parcayiGetir<T>(yukle: () => Promise<T>): Promise<T> {
  const ad = parcaAdi(yukle);
  try {
    const m = await yukle();
    basariliYukleme(ad);
    return m;
  } catch (hata) {
    if (!parcaYuklemeHatasiMi(hata)) throw hata;
    beklemeyeAl(hata);
    bekleyen ??= parcalariBekle(ad, hata, {
      belge: document,
      konum: window.location,
      depo: () => window.sessionStorage,
      getir: (a: string, s: RequestInit) => fetch(a, s),
      uyu: (ms: number) => new Promise<void>((c) => window.setTimeout(c, ms)),
      yaziVar,
      yenile: tazeYenile,
      kurtar: () => window.svVarlikKurtar?.() === true,
    }).finally(() => {
      bekleyen = null;
    });
    const sonuc = await bekleyen;
    if (sonuc === 'yenileniyor') return HIC;
    if (sonuc === 'form' || yaziVar()) {
      window.dispatchEvent(new Event(YENILEME_BEKLIYOR));
      return HIC;
    }
    /* Ön render metni olan adreste tek yenileme bugünkü gibi; ötekinde yenilemek bir şey kazandırmıyor. */
    (hata as { svYenileme?: boolean }).svYenileme = sonuc === 'yok-kopyali';
    throw hata;
  }
}

/** `React.lazy`, parça gelmezse önce bekleyerek (lib/parca-bekle). */
export function gecikmeli<T extends React.ComponentType<any>>(yukle: () => Promise<{ default: T }>): React.LazyExoticComponent<T> {
  return React.lazy(() => parcayiGetir(yukle));
}
