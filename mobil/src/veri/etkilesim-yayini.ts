/**
 * EKRANLAR ARASI ETKİLEŞİM HABERİ (25 Aralık 2026). Akış, profil ve
 * ayrıntı aynı paylaşımı ayrı durumlarda tutuyor; ayrıntıda atılan beğeni
 * geri dönünce altta duran ekranda görünmüyordu. Dönüşte yeniden okumak
 * her geri gelişte istek ve kaydırma sıçraması demekti; burada yalnız
 * SUNUCUNUN KABUL ETTİĞİ değişiklik duyuruluyor, ek istek yok.
 */
export interface EtkilesimHaberi {
  postId: string;
  /** Duyuran kanca kendi haberini ikinci kez işlemesin. */
  kaynak?: object;
  begendimMi?: boolean;
  kayitli?: boolean;
  yorumAdedi?: number;
}

const dinleyiciler = new Set<(h: EtkilesimHaberi) => void>();

export function etkilesimDinle(f: (h: EtkilesimHaberi) => void): () => void {
  dinleyiciler.add(f);
  return () => {
    dinleyiciler.delete(f);
  };
}

export const etkilesimDuyur = (h: EtkilesimHaberi): void => dinleyiciler.forEach((f) => f(h));

/**
 * Haberin beğeni haritasına etkisi. Durumu okunmamış kartta değişiklik
 * yok (uydurulmaz); zaten aynıysa harita AYNI nesne: kart yeniden çizilmez.
 */
export function begeniHaberiniIsle<T extends { begendimMi: boolean; adet: number }>(m: Map<string, T>, postId: string, begendimMi: boolean): Map<string, T> {
  const d = m.get(postId);
  if (!d || d.begendimMi === begendimMi) return m;
  return new Map(m).set(postId, { ...d, begendimMi, adet: Math.max(d.adet + (begendimMi ? 1 : -1), 0) });
}
