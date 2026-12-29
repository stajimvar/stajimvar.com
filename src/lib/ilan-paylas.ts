/**
 * İlan paylaşımı (ilan sayfası ve İlanlar'daki yan kutu). İşletim sisteminin
 * paylaşım menüsü varsa o açılıyor; yoksa ya da vazgeçilirse adres panoya
 * kopyalanıyor. Kopyalandıysa `true` dönüyor: düğme yalnız o zaman
 * "Kopyalandı" diyor.
 */
export async function ilaniPaylas(
  ilan: { title: string; companyName: string },
  adres: string,
  /* Fırsatlar'ın yan kutusu "fırsatına" diyor (29 Aralık 2026). */
  ne = 'ilanına',
): Promise<boolean> {
  const metin = `${ilan.title} — ${ilan.companyName}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: metin, text: `${metin} ${ne} bak:`, url: adres });
      return false;
    } catch {
      // Kullanıcı vazgeçti veya paylaşım reddedildi; kopyalamaya düş.
    }
  }
  try {
    await navigator.clipboard.writeText(adres);
    return true;
  } catch {
    // Pano izni yoksa yapacak bir şey yok; sessiz kal.
    return false;
  }
}
