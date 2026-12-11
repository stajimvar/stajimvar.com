/*
  JEST — jest-expo + ORTAK .mjs KURALLARI (mobil B1)

  jest-expo yalnız .js/.jsx/.ts/.tsx dosyalarını dönüştürüyor; ../src/lib
  altındaki ortak kurallar .mjs. Aynı Babel dönüştürücüsü .mjs için de
  kullanılıyor, başka bir ayar ya da paket eklenmiyor.
*/
const preset = require('jest-expo/jest-preset');

const KOD = String.raw`\.[jt]sx?$`;
const kodDonusturucu = preset.transform[KOD];
if (!kodDonusturucu) throw new Error(`jest-expo dönüştürücüsü bulunamadı (${KOD})`);

module.exports = {
  preset: 'jest-expo',
  transform: { ...preset.transform, [String.raw`\.mjs$`]: kodDonusturucu },
  /* Babel'in eklediği yardımcılar (@babel/runtime) ../src/lib'den de mobilin paketlerinden çözülsün. */
  moduleDirectories: ['node_modules', '<rootDir>/node_modules'],
};
