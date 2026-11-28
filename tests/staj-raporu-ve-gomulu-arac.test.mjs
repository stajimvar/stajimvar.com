import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { stajRaporu, raporOzeti, yuzde, oran } from '../src/lib/staj-raporu.mjs';

/* STAJ RAPORU VE GÖMÜLEBİLİR ARAÇ (28 Kasım 2026) */
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');

test('rapor: ülkesiz ilan oranlara karışmıyor; yerinde (varsayılan) sayılmıyor; ücretsiz iddiası yok', () => {
  const r = stajRaporu(
    [
      { country_code: 'TR', il: 'İstanbul', work_type: 'On-site', is_paid: null, companies: { name: 'A' } },
      { country_code: 'TR', il: 'İstanbul', work_type: 'Remote', is_paid: true, companies: { name: 'A' } },
      { country_code: 'DE', work_type: 'Hybrid', is_paid: false, companies: { name: 'B' } },
      { country_code: null, work_type: 'On-site', companies: { name: 'C' } },
    ],
    [],
  );
  assert.equal(r.toplam, 4);
  assert.equal(r.turkiye, 2);
  assert.equal(r.yurtdisi, 1);
  assert.equal(r.ulkesiz, 1);
  assert.equal(r.uzaktan, 1);
  assert.equal(r.hibrit, 1);
  assert.equal(r.ucretliBelirten, 1);
  assert.deepEqual(r.enCokIl, [{ ad: 'İstanbul', sayi: 2 }]);
  assert.equal(r.enCokUlke[0].ad, 'Almanya');
  assert.equal(r.sirketSayisi, 3);
  assert.ok(!('yerinde' in r));
  assert.doesNotMatch(raporOzeti(r), /ücretsiz/i);
});

test('yüzde Türkçe yazımla; payda 0 iken oran yok', () => {
  assert.equal(yuzde(33), '%33');
  assert.equal(yuzde(null), '—');
  assert.equal(oran(1, 0), null);
  assert.equal(raporOzeti(stajRaporu([])), 'Şu an yayında staj ilanı yok.');
});

test('ön render ve tarayıcı aynı işlevi kullanıyor; sayfa haritaya giriyor', () => {
  const on = oku('scripts/onrender.mjs');
  assert.match(on, /const r = stajRaporu\(ilanlar, sektorler\);/);
  assert.match(on, /sayfaYaz\('\/staj-raporu', \{/);
  assert.match(oku('src/components/StajRaporu.tsx'), /return stajRaporu\(ilanlar as never, \(alanlar \?\? \[\]\) as never\);/);
  assert.match(oku('src/App.tsx'), /if \(temizYol === '\/staj-raporu'\) \{/);
  assert.match(oku('src/components/Footer.tsx'), /\{ label: "Staj ilanları raporu", href: "\/staj-raporu" \}/);
});

test('gömülü araç: yalnız gömülü araç adresi çerçeveye açık, dizine kapalı, reklamsız, kabuksuz', () => {
  const h = oku('public/_headers');
  const blok = h.slice(h.indexOf('\n/gomulu/staj-gunu-hesaplama\n'));
  assert.match(blok, /\n  ! X-Frame-Options\n/);
  assert.match(blok, /frame-ancestors \*/);
  assert.match(blok, /\n  X-Robots-Tag: noindex/);
  /* Joker yok: çerçeve izni yalnız bilinen adreste. */
  assert.doesNotMatch(h, /\n\/gomulu\/\*\n/);
  /* Genel kural değişmedi. */
  assert.match(h, /\n  X-Frame-Options: SAMEORIGIN\n/);
  assert.match(oku('src/lib/reklam-kapisi.mjs'), /'\/gomulu\/',/);
  assert.match(oku('functions/_middleware.ts'), /'\/gomulu\/staj-gunu-hesaplama',/);
  const app = oku('src/App.tsx');
  const gomulu = app.slice(app.indexOf("if (temizYol === '/gomulu/staj-gunu-hesaplama')"));
  assert.doesNotMatch(gomulu.slice(0, 200), /icerikSayfasi/);
  /* Ekleme kodu: çerçeve + gömen sitenin kendi sayfasında bağlantı. */
  const arac = oku('src/components/Araclar.tsx');
  assert.match(arac, /<iframe src="https:\/\/stajimvar\.com\/gomulu\/staj-gunu-hesaplama"/);
  assert.match(arac, /<p><a href="https:\/\/stajimvar\.com\/araclar\/staj-gunu-hesaplama">Staj günü hesaplama<\/a>/);
});
