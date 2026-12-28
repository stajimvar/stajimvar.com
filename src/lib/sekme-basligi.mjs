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
  if (sade === '/cv') return 'Profilim | StajımVar';
  return null;
}
