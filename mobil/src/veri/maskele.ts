/**
 * LOG / HATA METNİ MASKELEME (mobil B2b)
 *
 * Bir hata metni ekrana ya da geliştirme günlüğüne yazılmadan önce
 * içindeki token, anahtar ve kimlik başlıkları temizlenir. Oturum içeriği
 * hiçbir koşulda düz yazılmaz.
 */
const KURALLAR: [RegExp, string][] = [
  [/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, '[jwt]'],
  [/sb_(publishable|secret)_[A-Za-z0-9_-]+/g, '[anahtar]'],
  [/(bearer\s+)[^\s"',;]+/gi, '$1[gizli]'],
  [/((?:authorization|api[-_]?key|access[-_]token|refresh[-_]token|password|sifre)["']?\s*(?:[:=]|%3D)\s*["']?)[^\s"',;&}]+/gi, '$1[gizli]'],
];

export function maskele(girdi: unknown, enCok = 300): string {
  let metin = girdi instanceof Error ? girdi.message : typeof girdi === 'string' ? girdi : '';
  for (const [desen, yerine] of KURALLAR) metin = metin.replace(desen, yerine);
  return metin.length > enCok ? `${metin.slice(0, enCok)}…` : metin;
}
