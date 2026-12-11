/**
 * ORTAK KURALLARIN TEK KAPISI (mobil B1)
 *
 * Mobil, web'in iş kurallarını kopyalamadan buradan alıyor. Kaynak
 * dosyalar depodaki ../src/lib altında; tarayıcıya bağlı olmadıkları web
 * CI'ında sınanıyor (tests/mobil-ortak-moduller.test.mjs). Yeni bir ortak
 * kural gerektiğinde yalnız bu dosyaya bir satır eklenir.
 */
export { basvuruYolu } from '../../../src/lib/basvuru-yolu.mjs';
export {
  MOBIL_FIRSAT_KATEGORILERI,
  MOBIL_KATEGORI_ETIKETLERI,
  mobilFirsatKategorisi,
} from '../../../src/lib/firsat-kategori.mjs';
