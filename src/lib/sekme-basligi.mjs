/**
 * Kendi başlığını yazmayan ekranların sekme başlığı (28 Aralık 2026).
 *
 * Bu adresler ön render edilmiyor; ana sayfanın HTML'iyle açılıyorlar ve
 * sekmede "Staj İlanları — Güncel…" kalıyordu. `/cv/yazdir` burada YOK:
 * CvPage kendi başlığını yazıyor (PDF dosya adı da ondan geliyor).
 *
 * @param {string} yol
 * @returns {string | null}
 */
export function sekmeBasligi(yol) {
  const sade = String(yol ?? '').replace(/\/+$/, '');
  if (/^\/agim(\/|$)/.test(sade)) return 'Topluluk | StajımVar';
  if (/^\/mesajlar(\/|$)/.test(sade)) return 'Mesajlar | StajımVar';
  if (/^\/topluluklar(\/|$)/.test(sade)) return 'Kulüpler | StajımVar';
  if (sade === '/cv') return 'Profilim | StajımVar';
  return null;
}

/**
 * Kulüp sayfasının başlığı. Adresteki slug'dan ad türetilmiyor: ad yalnız
 * kulüp listesi okununca biliniyor, o ana kadar genel başlık kalıyor.
 *
 * @param {string | null | undefined} ad
 * @returns {string}
 */
export function kulupSekmeBasligi(ad) {
  return ad ? `${ad} kulübü | StajımVar` : 'Kulüpler | StajımVar';
}
