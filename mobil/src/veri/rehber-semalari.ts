/**
 * REHBER ŞEMALARI — SVG'NİN YEREL PNG KOPYASI (mobil B6-3)
 *
 * RN Image SVG çizemiyor, svg paketi yasak. PNG'ler depodaki
 * public/rehber-gorseller/<ad>.svg dosyalarından üretildi (Chrome
 * headless, 2x). svgSha256 kaynağın özeti: SVG değişirse
 * rehber-semalari testi kırılır, PNG yeniden üretilmeli.
 * Metro yalnız statik require'ı paketliyor; bu yüzden her satır elle.
 * Haritada olmayan (sonradan eklenen) şema için ekran web bağlantısına düşer.
 */
export const REHBER_SEMALARI: Record<string, { gorsel: number; svgSha256: string }> = {
  '/rehber-gorseller/cv-ogrenci-ornegi.svg': { gorsel: require('../../assets/rehber-semalari/cv-ogrenci-ornegi.png'), svgSha256: 'cb9b41cc9fc420f468a2c843c83ff7ab60d9c26d7510732c538eacdc03761810' },
  '/rehber-gorseller/kyk-burs-kredi-farki.svg': { gorsel: require('../../assets/rehber-semalari/kyk-burs-kredi-farki.png'), svgSha256: '1875bdbae4da6e0b9e8e4710aa0f64b8739da57d07b267e27116460bb19944d4' },
  '/rehber-gorseller/staj-basvuru-epostasi-anatomisi.svg': { gorsel: require('../../assets/rehber-semalari/staj-basvuru-epostasi-anatomisi.png'), svgSha256: '0c76395cc17e3a5c593fc0f8190a9c71d6a5d8fbd9965eb84859ef1d920022f7' },
  '/rehber-gorseller/staj-belge-dosyasi.svg': { gorsel: require('../../assets/rehber-semalari/staj-belge-dosyasi.png'), svgSha256: 'db7b40b08e4c333e9c3ba06219e08a8191bcf53a1477b34f0128e576a8199665' },
  '/rehber-gorseller/staj-bulma-kanallari.svg': { gorsel: require('../../assets/rehber-semalari/staj-bulma-kanallari.png'), svgSha256: '4270222fb175239f28c69283351fe3085ee09aeb0d7c3932b2acff9bb13488b7' },
  '/rehber-gorseller/staj-mulakati-sureci.svg': { gorsel: require('../../assets/rehber-semalari/staj-mulakati-sureci.png'), svgSha256: 'ac273445e3ab8c14eacd401a14954e1c172e692816970f8a779776646fe7b0d2' },
  '/rehber-gorseller/staj-sigortasi-karar-agaci.svg': { gorsel: require('../../assets/rehber-semalari/staj-sigortasi-karar-agaci.png'), svgSha256: '3d42a4e1cfa17ccaeb861c6ca34ab7c44579222e299c05f60daf3ab6a7b884aa' },
  '/rehber-gorseller/stajda-sorun-karar-agaci.svg': { gorsel: require('../../assets/rehber-semalari/stajda-sorun-karar-agaci.png'), svgSha256: 'a5b614c80f32034130c42cb4b5bda7214999a833b00fa908dc3fb28d70362167' },
  '/rehber-gorseller/yurtdisi-staj-kanallari.svg': { gorsel: require('../../assets/rehber-semalari/yurtdisi-staj-kanallari.png'), svgSha256: '8d45fb09575e56ce6c854ffc93c64c42c45f5261b14cd1ec12cff3ab0d61bb70' },
  '/rehber-gorseller/yurtdisi-staj-yol-haritasi.svg': { gorsel: require('../../assets/rehber-semalari/yurtdisi-staj-yol-haritasi.png'), svgSha256: 'a4edea39451a2dbb01d5764588514b3dcc6e4e078e31e3753b018b7933047949' },
  '/rehber-gorseller/zorunlu-staj-sureci.svg': { gorsel: require('../../assets/rehber-semalari/zorunlu-staj-sureci.png'), svgSha256: 'f528cfd23a2c543ce21021b62089a1c7b92e00d1f8b54599e8cafd80a52179ee' },
};

/** Şema yolu ('/rehber-gorseller/<ad>.svg') → paketlenmiş PNG; yoksa null. */
export function semaGorseli(yol: string): number | null {
  return REHBER_SEMALARI[yol]?.gorsel ?? null;
}
