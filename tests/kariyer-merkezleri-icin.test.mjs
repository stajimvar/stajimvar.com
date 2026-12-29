import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/*
  KARİYER MERKEZLERİ İÇİN SAYFASI (29 Kasım 2026)

  Kariyer merkezleriyle çevrim içi görüşmelerde paylaşılan sayfa. Korunan
  şeyler: adres her yerde bağlı, kaldırma yolu açıkça yazıyor, iş birliği
  iddiası yok, veri yeri Güven Merkezi ile aynı.
*/

const oku = (p) => fs.readFileSync(p, 'utf8');
const kurumsal = oku('src/components/CorporatePages.tsx');
const blok = kurumsal.slice(
  kurumsal.indexOf("if (slug === 'kariyer-merkezleri-icin')"),
  kurumsal.indexOf("if (slug === 'iletisim')"),
);

test('adres rota haritasında, kurumsal menüde, altbilgide ve ön renderda', () => {
  assert.match(oku('src/lib/yasal-rotalar.ts'), /'\/kariyer-merkezleri-icin': 'kariyer-merkezleri-icin'/);
  assert.match(oku('src/components/kurumsal/KurumsalKabuk.tsx'), /yol: '\/kariyer-merkezleri-icin'/);
  assert.match(oku('src/lib/alt-bilgi-baglantilari.mjs'), /href: "\/kariyer-merkezleri-icin"/);
  assert.match(oku('scripts/onrender.mjs'), /'\/kariyer-merkezleri-icin': \[\s*'Kariyer Merkezleri İçin \| StajımVar'/);
  assert.match(oku('src/lib/reklam-kapisi.mjs'), /'\/kariyer-merkezleri-icin',/);
  assert.match(oku('src/components/KariyerMerkezleri.tsx'), /href="\/kariyer-merkezleri-icin"/);
});

test('kaldırma yolu ve bağımsızlık açıkça yazıyor; iş birliği iddiası yok', () => {
  assert.ok(blok.length > 1000, 'sayfa bloğu bulunamadı');
  assert.match(blok, /kaldırılmasını isteyebilirsiniz/);
  assert.match(blok, /iş birliğimiz ya da ortaklığımız yok/);
  assert.match(blok, /öğrenci listesi ya da öğrenci verisi istemiyoruz ve almıyoruz/);
  assert.doesNotMatch(blok, /iş ortağımız|resmî ortağı|anlaşmalı olduğumuz üniversite/i);
});

test('veri yeri ve sertifika ifadesi Güven Merkezi ile tutarlı', () => {
  const guven = oku('src/components/LegalPage.tsx');
  assert.match(guven, /Frankfurt, AB/);
  assert.match(blok, /Frankfurt, Avrupa Birliği/);
  assert.match(blok, /kendi adına aldığı bir sertifika henüz yok/);
});

test('sayfanın kendi güncelleme tarihi var (temel tarih 16 Ağustos değil)', () => {
  assert.match(oku('src/components/LegalPage.tsx'), /'kariyer-merkezleri-icin': '27 Aralık 2026'/);
});
