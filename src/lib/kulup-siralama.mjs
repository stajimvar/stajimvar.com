/**
 * Sektör kulübü sırası (Topluluk sol sütunu, 19 Aralık 2026): üye olunan
 * kulüpler, sonra bölüme açık kulüp, sonra sunucunun katalog sırası.
 */
export function kulupSirala(liste) {
  const puan = (k) => (k.uyeMiyim ? 0 : k.uygunMu ? 1 : 2);
  return liste
    .map((k, i) => ({ k, i }))
    .sort((a, b) => puan(a.k) - puan(b.k) || a.i - b.i)
    .map((x) => x.k);
}
