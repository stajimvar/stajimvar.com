/**
 * Hata sınırı (mobil Y6). Test ortamında react-native render kütüphanesi
 * yok (yeni paket eklenmiyor); bu yüzden ayrıntı kararı saf fonksiyonla,
 * bağlantılar kaynak denetimiyle sınanıyor.
 */
import { gelistirmeAyrintisi } from '../src/bilesenler/HataEkrani';

/* Node tipleri tsconfig'e eklenmeden (profil.test.ts ile aynı kalıp). */
declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };

const oku = (yol: string) => readFileSync(join(__dirname, yol), 'utf8');
const yorumsuz = (k: string) => k.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

test('üretimde hata ayrıntısı gösterilmez, geliştirmede gösterilir', () => {
  const hata = new TypeError("Cannot read property 'ad' of null");
  expect(gelistirmeAyrintisi(hata, false)).toBeNull();
  expect(gelistirmeAyrintisi(hata, true)).toBe("TypeError: Cannot read property 'ad' of null");
});

test('kök düzen expo-router ErrorBoundary olarak HataEkrani export ediyor', () => {
  const kok = yorumsuz(oku('../app/_layout.tsx'));
  expect(kok).toMatch(/export const ErrorBoundary = HataEkrani;/);
  expect(kok).toMatch(/import \{ HataEkrani \} from '\.\.\/src\/bilesenler\/HataEkrani';/);
});

test('HataEkrani: ayrıntı yalnız __DEV__ dalında, retry ve ana sayfa bağlı', () => {
  const k = yorumsuz(oku('../src/bilesenler/HataEkrani.tsx'));
  expect(k).toMatch(/gelistirmeAyrintisi\(error, __DEV__\)/);
  // Ham hata ve yığın izi yalnız gelistirmeAyrintisi üzerinden çiziliyor.
  expect(k).not.toMatch(/error\.(message|stack)/);
  expect(k).not.toMatch(/\{error\}|String\(error\)/);
  expect(k).toMatch(/onPress=\{\(\) => void retry\(\)\}/);
  expect(k).toMatch(/router\.replace\('\/'\);\s*void retry\(\);/);
  expect(k).toContain('Bir şeyler ters gitti.');
  expect(k).toContain('Bu ekranı yeniden yüklemeyi dene.');
  // Günlük yalnız console.error; başka console çağrısı yok.
  expect(k.match(/console\.\w+/g)).toEqual(['console.error']);
});
