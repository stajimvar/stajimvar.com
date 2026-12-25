/*
  METRO — ORTAK KURALLAR WEB'DEN, KOPYASIZ (mobil B1)

  Mobil, arama/başvuru/fırsat kurallarını kopyalamıyor; depodaki
  ../src/lib dosyalarını doğrudan içe aktarıyor. Metro yalnız o klasörü
  (ve src/utils'i) ek olarak izliyor: kökteki büyük public/ ve web'in node_modules'u
  taranmıyor. Kök node_modules ayrıca engelli: ortak dosyalar paket içe
  aktarmıyor (tests/mobil-ortak-moduller.test.mjs), yanlışlıkla web'in
  React kopyasının pakete girmesi de böylece imkânsız.
*/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const ortakKlasor = path.resolve(__dirname, '../src/lib');
const kokPaketleri = path.resolve(__dirname, '../node_modules');
const kacir = (s) => s.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');

/* "Sana Uygunluk" yüzdesinin web hesabı (src/utils/matchingEngine.ts); klasörde tek dosya, yalnız tür içe aktarıyor. */
const eslesmeKlasoru = path.resolve(__dirname, '../src/utils');

/* Bölüm adları (src/data/bolum-adlari.mjs): ilan özeti ve süzgeç panelinin seçenekleri. */
const veriKlasoru = path.resolve(__dirname, '../src/data');

config.watchFolders = [ortakKlasor, eslesmeKlasoru, veriKlasoru];
/* Ortak dosyalara Babel'in eklediği yardımcılar (@babel/runtime) mobilin paketlerinden çözülsün. */
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  new RegExp(`^${kacir(kokPaketleri)}[\\\\/].*`),
];

module.exports = config;
