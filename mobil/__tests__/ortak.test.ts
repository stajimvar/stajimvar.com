/**
 * Ortak kuralların mobilde (Jest + babel-preset-expo) çalıştığının kanıtı.
 * Kurallar web'deki ../src/lib dosyalarından geliyor, kopya yok.
 */
import { MOBIL_KATEGORI_ETIKETLERI, basvuruYolu, mobilFirsatKategorisi } from '../src/ortak/ortak';

test('basvuruYolu: başvuru yöntemini ilan belirliyor', () => {
  expect(basvuruYolu({ applicationMethod: 'internal' }).anaEylem).toBe('platform-ici');
  expect(basvuruYolu({ applicationMethod: 'external', applyUrl: 'https://ornek.com/kariyer' }).anaEylem).toBe('resmi-site');
  expect(basvuruYolu({ applicationMethod: 'external' }).anaEylem).toBe('kayit');
});

test('mobilFirsatKategorisi: kullanıcının dört kategorisi', () => {
  expect(mobilFirsatKategorisi('student_support')).toBe('burslar-kyk');
  expect(mobilFirsatKategorisi('international')).toBe('yurt-disi');
  expect(mobilFirsatKategorisi('career_day')).toBeNull();
  expect(MOBIL_KATEGORI_ETIKETLERI['destek-genclik']).toBe('Destekler ve Gençlik Programları');
});
