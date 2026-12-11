/**
 * MOBİL FIRSAT KATEGORİLERİ (11 Aralık 2026, kullanıcı kararı)
 *
 * Mobil dört kategori gösteriyor; web sınıflandırması (FIRSAT_KATEGORILERI)
 * DEĞİŞMİYOR. student_support web'de Burslar altında, mobilde de Burslar ve
 * KYK altında kalıyor. Yurt dışı yalnız `international`: programlar içerik
 * incelenmeden yurt dışı sayılmıyor. Kariyer etkinlikleri sonraki aşamada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOBIL_FIRSAT_KATEGORILERI, MOBIL_KATEGORI_ETIKETLERI, firsatKategorisi,
  mobilFirsatKategorisi, mobilKategoriTurleri,
} from '../src/lib/firsat-kategori.mjs';

test('mobil eşleme kullanıcı kararıyla aynı', () => {
  assert.deepEqual([...MOBIL_FIRSAT_KATEGORILERI], ['burslar-kyk', 'yurt-disi', 'destek-genclik', 'yarismalar']);
  assert.deepEqual(mobilKategoriTurleri('burslar-kyk'), ['scholarship', 'kyk', 'student_support']);
  assert.deepEqual(mobilKategoriTurleri('yurt-disi'), ['international']);
  assert.deepEqual(mobilKategoriTurleri('destek-genclik'), ['youth_program', 'education']);
  assert.deepEqual(mobilKategoriTurleri('yarismalar'), ['competition', 'hackathon', 'teknofest']);
  assert.equal(MOBIL_KATEGORI_ETIKETLERI['destek-genclik'], 'Destekler ve Gençlik Programları');
});

test('kariyer etkinlikleri ve bilinmeyen tür mobil kategoriye girmiyor', () => {
  assert.equal(mobilFirsatKategorisi('career_day'), null);
  assert.equal(mobilFirsatKategorisi('career_fair'), null);
  assert.equal(mobilFirsatKategorisi('yok'), null);
});

test('web sınıflandırması değişmedi', () => {
  assert.equal(firsatKategorisi('student_support'), 'burslar');
  assert.equal(firsatKategorisi('international'), 'programlar');
  assert.equal(firsatKategorisi('education'), 'programlar');
});
