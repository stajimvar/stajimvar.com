import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firsatAramaEslesiyor, firsatEslesmeleri, firsatKategoriEtiketi } from '../src/lib/firsat-aramasi.mjs';

/*
  ANA SAYFA ARAMASI BURSLARDA DA (21 Aralık 2026, kullanıcı kararı)

  /staj-ilanlari?q= sayfasındaki "Burslar ve fırsatlar" bloğu ile
  /firsatlar?q= listesi aynı fonksiyonla eşleşiyor; katlama ilan
  aramasının kendisi (lib/kayitli-arama · katla). Kayıtlar sınama için.
*/
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const FIRSATLAR = [
  { id: '1', slug: 'a', title: 'Lisans Bursu 2027', organizationName: 'Türk Eğitim Vakfı', shortDescription: 'Aylık karşılıksız burs.', opportunityType: 'scholarship' },
  { id: '2', slug: 'b', title: 'Girişimcilik Kampı', organizationName: 'İstanbul Ticaret Odası', shortDescription: 'Öğrencilere işletme eğitimi.', opportunityType: 'education' },
  { id: '3', slug: 'c', title: 'Yüksek Lisans Bursu', organizationName: 'Şişecam', shortDescription: '', opportunityType: 'scholarship' },
  { id: '4', slug: 'd', title: 'Robot Yarışması', organizationName: 'TÜBİTAK', shortDescription: 'Ağırlık sınıfı yok.', opportunityType: 'competition' },
];

test('burs başlıkta ve kurum adında eşleşiyor', () => {
  const burs = firsatEslesmeleri(FIRSATLAR, 'burs');
  assert.deepEqual(burs.ilkler.map((f) => f.id), ['1', '3']);
  assert.equal(burs.toplam, 2);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'Türk Eğitim Vakfı').ilkler.map((f) => f.id), ['1']);
});

test('Türkçe harf katlaması: ı/İ, ş, ğ, ü, ö farkı yok', () => {
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'istanbul').ilkler.map((f) => f.id), ['2']);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'İSTANBUL').ilkler.map((f) => f.id), ['2']);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'sisecam').ilkler.map((f) => f.id), ['3']);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'egitim vakfi').ilkler.map((f) => f.id), ['1']);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'agirlik').ilkler.map((f) => f.id), ['4']);
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'isletme').ilkler.map((f) => f.id), ['2']);
  assert.equal(firsatAramaEslesiyor(FIRSATLAR[3], 'TUBITAK'), true);
});

test('eşleşme yoksa ya da terim kısaysa toplam 0 — blok çizilmiyor', () => {
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'yazılım stajyeri'), { ilkler: [], toplam: 0 });
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, 'b'), { ilkler: [], toplam: 0 });
  assert.deepEqual(firsatEslesmeleri(FIRSATLAR, '   '), { ilkler: [], toplam: 0 });
  assert.deepEqual(firsatEslesmeleri(null, 'burs'), { ilkler: [], toplam: 0 });
  const blok = oku('src/components/FirsatSonuclari.tsx');
  assert.match(blok, /if \(!toplam\) return null;/);
});

test('ilk üç gösteriliyor, toplam gerçek; tür etiketi kategori adı', () => {
  const cok = Array.from({ length: 5 }, (_, i) => ({ ...FIRSATLAR[0], id: String(i) }));
  const r = firsatEslesmeleri(cok, 'burs');
  assert.equal(r.ilkler.length, 3);
  assert.equal(r.toplam, 5);
  assert.equal(firsatKategoriEtiketi(FIRSATLAR[0]), 'Burslar');
  assert.equal(firsatKategoriEtiketi(FIRSATLAR[3]), 'Yarışmalar');
});

test('iki yer aynı eşleşme: /firsatlar listesi ve ilan sonuçlarındaki blok', () => {
  assert.match(oku('src/components/OpportunitiesPage.tsx'), /if \(filters\.query && !firsatAramaEslesiyor\(item, filters\.query\)\) return false;/);
  const liste = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(liste, /<SirketSonuclari arama=\{searchQuery\} onNavigate=\{onNavigate\} \/>[\s\S]{0,400}<FirsatSonuclari arama=\{searchQuery\} onNavigate=\{onNavigate\} \/>/);
  assert.match(oku('src/lib/firsat-aramasi.mjs'), /import \{ katla \} from '\.\/kayitli-arama\.mjs';/);
  assert.match(oku('src/components/FirsatSonuclari.tsx'), /\/firsatlar\?q=\$\{encodeURIComponent\(arama\.trim\(\)\)\}/);
});
