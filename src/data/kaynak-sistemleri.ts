/*
 * TAKİP EDİLEN KAYNAK ÖZETİ — ÜRETİLMİŞ DOSYA
 *
 * `node scripts/kaynak-ozeti.mjs --yaz` üretiyor; elle düzenlenmiyor.
 * Tek kaynak: automation/sources.json.
 *
 * Hakkımızda sayfasındaki liste bu diziden çiziliyor. Sayı elle
 * yazılsaydı yeni kaynak eklendiği gün eskir ve güven sayfası
 * sessizce yanlış konuşmaya başlardı.
 */
export interface KaynakSistemi {
  /** Sistemin kendi yazdığı ad. */
  ad: string;
  /** O sistemden okunan şirket kaynağı sayısı. */
  adet: number;
}

/** Takip edilen toplam şirket kaynağı. */
export const KAYNAK_TOPLAM = 172;

export const KAYNAK_SISTEMLERI: readonly KaynakSistemi[] = [
  { ad: 'Şirketin kendi kariyer sayfası', adet: 78 },
  { ad: 'Greenhouse', adet: 22 },
  { ad: 'Ashby', adet: 16 },
  { ad: 'Workday', adet: 16 },
  { ad: 'Lever', adet: 13 },
  { ad: 'Workable', adet: 13 },
  { ad: 'SmartRecruiters', adet: 9 },
  { ad: 'Personio', adet: 5 },
];
