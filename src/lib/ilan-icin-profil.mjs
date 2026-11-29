/*
  İLAN AÇMADAN ÖNCE ŞİRKET PROFİLİ (30 Kasım 2026)

  Öğrenci ilana bakmadan önce şirket sayfasını görüyor; logosu ya da
  tanıtımı olmayan şirket "bu gerçek mi" sorusunu doğuruyor. Bu yüzden
  yeni ilan, aşağıdaki dört alan dolmadan açılamıyor.

  Kural iki yerde, aynı liste:
  - Arayüz (SirketPaneli): /sirket/ilan/yeni formu yerine eksikleri
    gösteren ekran çiziliyor.
  - Sunucu (20270129010000_ilan_icin_sirket_profili_zorunlu.sql): yayın
    kontrolü aynı alanlar boşsa "düzeltme gerekiyor" döndürüyor; arayüzü
    atlayan istek de yayına çıkamıyor.

  Web sitesi, çalışan sayısı ve İK e-postası zorunlu DEĞİL: sitesi
  olmayan küçük işletme de staj verebilir.
*/

/** Sıra, ekranda gösterilen sıra. `alan` SirketProfilDegeri anahtarı. */
export const ILAN_ICIN_ZORUNLU_PROFIL = [
  { alan: 'logoUrl', ad: 'Logo' },
  { alan: 'industry', ad: 'Sektör' },
  { alan: 'location', ad: 'Konum' },
  { alan: 'description', ad: 'Şirket hakkında' },
];

/**
 * Yeni ilan için eksik profil alanları.
 *
 * Profil okunamadıysa (`null`) boş dizi: bilmediğimiz bir eksik iddia
 * edilmez, şirket kilitlenmez. Sunucudaki kontrol yine de geçerli.
 *
 * @param {object | null | undefined} profil
 * @returns {{ alan: string, ad: string }[]}
 */
export function ilanIcinProfilEksikleri(profil) {
  if (!profil) return [];
  const p = /** @type {Record<string, unknown>} */ (profil);
  return ILAN_ICIN_ZORUNLU_PROFIL.filter(({ alan }) => !String(p[alan] ?? '').trim());
}
