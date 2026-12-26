import { useEffect, useSyncExternalStore } from 'react';

/*
  DÜNYA ÜNİVERSİTELERİ LİSTESİ (26 Aralık 2026)

  ~345 KB; ilk açılış paketine girmesin diye yalnız okul alanı çizilince
  yükleniyor (useOkulBolumleri.ts ile aynı desen).

  Fark: başarısız yükleme saklanmıyor. Liste olmadan yurt dışı okulu önerilemez;
  kaydetme anında bir daha deneniyor. Yine olmazsa null dönüyor ve istemci
  kontrolü geçiliyor (gercek-okul.mjs), son söz sunucuda.
*/
let liste: string[] | null = null;
let yukleme: Promise<string[] | null> | null = null;
const dinleyenler = new Set<() => void>();

export function dunyaOkullariniYukle(): Promise<string[] | null> {
  if (liste) return Promise.resolve(liste);
  return (yukleme ??= import('../data/dunya-universiteleri.json')
    .then((m) => {
      liste = m.default as string[];
      dinleyenler.forEach((f) => f());
      return liste;
    })
    .catch(() => {
      yukleme = null;
      return null;
    }));
}

const abone = (f: () => void) => {
  dinleyenler.add(f);
  return () => {
    dinleyenler.delete(f);
  };
};

/** Yüklenen liste, henüz yoksa null. `baslat` false ise yalnız izler, indirmez. */
export function useDunyaOkullari(baslat = true): string[] | null {
  const deger = useSyncExternalStore(abone, () => liste, () => null);
  useEffect(() => {
    if (baslat) void dunyaOkullariniYukle();
  }, [baslat]);
  return deger;
}
