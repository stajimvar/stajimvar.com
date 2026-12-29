import React from 'react';
import {
  EN_COK_PENCERE,
  pencereAc,
  pencereGizliMi,
  pencereGuncelle,
  pencereKapat,
  sohbetAdi,
  type Pencere,
} from './mesaj-pencereleri.mjs';
import { LG_SORGUSU, XL_SORGUSU } from '../components/sosyal/useGenisEkran';

/*
  AÇIK SOHBET PENCERELERİ — UYGULAMANIN DIŞINDA DURAN DURUM

  Pencere gezinirken açık kalıyor. App'in her adresi ayrı bir ağaç
  döndürüyor; durum sayfada tutulsaydı her geçişte pencere sökülür,
  sohbet yeniden okunur, yazılmakta olan metin kaybolurdu. Bu yüzden
  katman App kabuğunun kardeşi (`MesajPenceresiKatmani`), durum burada.

  Bu dosya ana pakette: yalnız kurallar ve küçük bir depo. Ekran kodu
  (`MesajPencereleri`) ilk pencerede iniyor.
*/

interface Durum {
  benId: string | null;
  yol: string;
  pencereler: Pencere[];
}

let durum: Durum = { benId: null, yol: '/', pencereler: [] };
let gezinme: (yol: string) => void = () => {};
/* Pencereyi açan öğe: kapanınca odak oraya dönüyor. */
const acanlar = new Map<string, HTMLElement>();
const taslaklar = new Map<string, string>();
const dinleyiciler = new Set<() => void>();

function yaz(yama: Partial<Durum>) {
  durum = { ...durum, ...yama };
  for (const d of [...dinleyiciler]) d();
}

const oku = () => durum;
const abone = (d: () => void) => {
  dinleyiciler.add(d);
  return () => {
    dinleyiciler.delete(d);
  };
};

export const usePencereDurumu = (): Durum => React.useSyncExternalStore(abone, oku);

const uyuyor = (sorgu: string) => typeof window !== 'undefined' && window.matchMedia?.(sorgu).matches === true;

/**
 * Sohbet pencerede açılabiliyorsa aç ve `true` dön; çağıran sayfa
 * değiştirmiyor. `false`: adres sohbet değil, oturum yok, ekran dar ya da
 * zaten /mesajlar'dayız — bugünkü tam sayfa akışı.
 */
export function mesajPenceresiAc(yol: string): boolean {
  const ad = sohbetAdi(yol);
  if (!ad || !durum.benId || !uyuyor(LG_SORGUSU) || pencereGizliMi(window.location.pathname)) return false;
  const odakta = document.activeElement;
  if (odakta instanceof HTMLElement && odakta !== document.body) acanlar.set(ad, odakta);
  yaz({ pencereler: pencereAc(durum.pencereler, ad, uyuyor(XL_SORGUSU) ? EN_COK_PENCERE : 1) });
  return true;
}

export function mesajPenceresiniKapat(ad: string): void {
  yaz({ pencereler: pencereKapat(durum.pencereler, ad) });
  taslaklar.delete(ad);
  const acan = acanlar.get(ad);
  acanlar.delete(ad);
  /*
    Açan öğe artık yoksa (sayfa değişti, panel kapandı) üst çubuktaki
    Mesajlar. Ağım'ın telefon çubuğundaki eşi geniş ekranda gizli ama
    DOM'da; görünen seçiliyor.
  */
  const hedef = acan?.isConnected
    ? acan
    : [...document.querySelectorAll<HTMLElement>('[data-mesaj-dugmesi]')].find((o) => o.offsetParent !== null);
  requestAnimationFrame(() => hedef?.focus());
}

export function mesajPenceresiniGuncelle(ad: string, yama: Partial<Pencere>): void {
  yaz({ pencereler: pencereGuncelle(durum.pencereler, ad, yama) });
}

export const pencereGezinmesi = (yol: string): void => gezinme(yol);

export const taslakOku = (ad: string): string => taslaklar.get(ad) ?? '';
export function taslakYaz(ad: string, metin: string): void {
  if (metin) taslaklar.set(ad, metin);
  else taslaklar.delete(ad);
}

/**
 * App'in oturum, adres ve gezinme bilgisi. Oturum sahibi değişince ya da
 * çıkınca pencereler ve yazılmış metinler siliniyor: sonraki kişi bir
 * öncekinin sohbetini görmesin.
 */
export function useMesajPenceresiBaglami(benId: string | null, yol: string, onNavigate: (yol: string) => void): void {
  React.useEffect(() => {
    gezinme = onNavigate;
  });
  React.useEffect(() => {
    if (benId !== durum.benId) {
      acanlar.clear();
      taslaklar.clear();
      yaz({ benId, yol, pencereler: [] });
    } else yaz({ yol });
  }, [benId, yol]);
}
