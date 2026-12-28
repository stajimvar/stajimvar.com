/**
 * KULÜPTEKİ YENİ HAREKET SAYILARI (28 Aralık 2026, kullanıcı isteği)
 *
 * Son bakıştan beri başkalarının yazdığı gönderi ve yorumlar; sunucu 10'dan
 * fazlasını saymıyor. Depo sayfadan bağımsız: Topluluk ile kulüp sayfası
 * arasında geçince sayı kaybolmuyor, en sık bir dakikada bir okunuyor.
 */
export const EN_SIK_MS = 60000;

/** Rozetin yazısı; 0 = rozet yok. */
export function rozetYazisi(adet) {
  return adet > 9 ? '9+' : adet > 0 ? String(adet) : '';
}

/** Ekran okuyucunun cümlesi; "9+" artı işaretiyle okunmasın. */
export function hareketCumlesi(adet) {
  return `${adet > 9 ? '9’dan fazla' : adet} yeni gönderi veya yorum`;
}

/** @param {{ sektorId: string }[]} kulupler @param {ReadonlyMap<string, number>} sayilar */
export function toplamHareket(kulupler, sayilar) {
  return kulupler.reduce((t, k) => t + (sayilar.get(k.sektorId) ?? 0), 0);
}

/**
 * @param {{
 *   getir: () => Promise<{ sektorId: string, adet: number }[]>,
 *   bildir: (sektorId: string) => Promise<void>,
 *   simdi?: () => number,
 * }} kaynak
 */
export function hareketDeposu({ getir, bildir, simdi = Date.now }) {
  /** @type {ReadonlyMap<string, number>} */
  let sayilar = new Map();
  /** @type {string | null} */
  let kisi = null;
  let sonIstek = -Infinity;
  /* İsteklerin ve bakışların sırası; saat değil, aynı milisaniyede ikisi olabiliyor. */
  let sira = 0;
  let uygulanan = 0;
  /** Kulüp → son bakışın sunucuya işlendiği sıra; işlenirken sonsuz. @type {Map<string, number>} */
  let bakislar = new Map();
  /** @type {Set<() => void>} */
  const dinleyenler = new Set();
  const yaz = (yeni) => {
    sayilar = yeni;
    dinleyenler.forEach((d) => d());
  };

  return {
    oku: () => sayilar,
    /** @param {() => void} d */
    abone: (d) => {
      dinleyenler.add(d);
      return () => void dinleyenler.delete(d);
    },
    /** Hesap değişince eski hesabın sayıları kalmıyor. @param {string} kisiId */
    async tazele(kisiId) {
      if (kisi !== kisiId) {
        kisi = kisiId;
        sonIstek = -Infinity;
        bakislar = new Map();
        if (sayilar.size) yaz(new Map());
      }
      if (simdi() - sonIstek < EN_SIK_MS) return;
      sonIstek = simdi();
      const no = ++sira;
      try {
        const satirlar = await getir();
        if (kisi !== kisiId || no < uygulanan) return;
        uygulanan = no;
        /* Kulübe bu istek yoldayken bakıldıysa gelen sayı eski: sıfır kalıyor. */
        yaz(new Map(satirlar.map((s) => [s.sektorId, (bakislar.get(s.sektorId) ?? 0) > no ? 0 : s.adet])));
      } catch {
        /* Rozet yan bilgi: okunamazsa eldeki sayı duruyor, hata yazılmıyor. */
      }
    },
    /** @param {string} sektorId */
    async bakildi(sektorId) {
      const buBakislar = bakislar;
      buBakislar.set(sektorId, Infinity);
      if (sayilar.get(sektorId)) yaz(new Map(sayilar).set(sektorId, 0));
      try {
        await bildir(sektorId);
      } catch {
        /* Sunucu görmediyse sayı bir sonraki okumada geri geliyor. */
      }
      buBakislar.set(sektorId, ++sira);
    },
  };
}
