import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/* JSX satır kırması cümleyi böler; karşılaştırma boşluk sıkıştırılmış metinde. */
const duz = (s) => s.replace(/\s+/g, ' ');

/*
  GİZLİLİK METNİ MOBİL UYGULAMANIN GERÇEK DAVRANIŞIYLA (13 Aralık 2026)

  Android uygulaması aynı hesap ve veritabanını kullanıyor; metin onun
  yaptığını anlatmıyordu. Her iddianın karşılığı kodda; bu test hem
  metni hem karşılığını birlikte okuyor ki biri değişince öteki kırılsın.
*/
const yasal = duz(oku('src/components/LegalPage.tsx'));
const gizlilik = yasal.slice(yasal.indexOf("slug === 'gizlilik'"), yasal.indexOf("slug === 'cerez-politikasi'"));
const kvkk = yasal.slice(yasal.indexOf("slug === 'kvkk-aydinlatma-metni' &&"));

test('gizlilik: mobil uygulama, izinler, bildirim, şikâyet bölümleri var', () => {
  for (const baslik of ['Mobil uygulama ve izinler', 'Telefon bildirimleri', 'Şikâyet ve engelleme']) {
    assert.ok(gizlilik.includes(`<Section title="${baslik}">`), `${baslik} bölümü yok`);
  }
  assert.match(gizlilik, /com\.stajimvar\.app/);
  assert.match(gizlilik, /aynı hesabı ve aynı veritabanını/);
});

test('fotoğraf sınırları kodla aynı ve konum silme iki istemcide de var', () => {
  assert.match(gizlilik, /en az 1, en çok 10 fotoğraf/);
  assert.match(gizlilik, /her biri en çok 5 MB/);
  const mobil = oku('mobil/src/veri/topluluk.ts');
  assert.match(mobil, /EN_FAZLA_FOTOGRAF = 10/);
  assert.match(mobil, /KOVA_SINIRI = 5 \* 1024 \* 1024/);
  assert.match(gizlilik, /konum \(GPS\) bilgisi silinir/);
  assert.match(oku('mobil/src/veri/gorsel-temizle.ts'), /export function konumBilgisiniTemizle/);
  assert.match(oku('src/components/sosyal/PaylasimOlustur.tsx'), /EXIF \(KONUM DAHİL\) BURADA DÜŞÜYOR/);
});

test('bildirim metni koşullu ve gövde gönderilmediği kodda doğrulanıyor', () => {
  assert.match(gizlilik, /Mobil uygulamada bildirime izin verirseniz/);
  assert.match(gizlilik, /Bildirimde mesaj içeriği yer almaz/);
  assert.match(oku('supabase/functions/push-tetik/mesaj.ts'), /Gövde \(body\) hiçbir türde gönderilmiyor/);
  const goc = oku('supabase/migrations/20270306010000_push_altyapisi.sql');
  assert.match(goc, /user_id\s+uuid not null references auth\.users\(id\) on delete cascade/);
  assert.match(goc, /push_basvuru/);
});

test('hesap silme adı sitedeki gerçek bağlantı ve düğme adıyla aynı', () => {
  /* Yalnız bu iki metin: /hesap-silme mobil düğmeyi anlatırken "Hesabımı sil" diyor. */
  assert.doesNotMatch(gizlilik + kvkk, /<strong>Hesabımı sil<\/strong>/);
  assert.match(gizlilik, /<strong>Hesabını sil<\/strong>/);
  assert.match(gizlilik, /<strong>Hesabımı kalıcı olarak sil<\/strong>/);
  const pencere = oku('src/components/HesapSilmePenceresi.tsx');
  assert.match(pencere, /Hesabını sil/);
  assert.match(pencere, /'Hesabımı kalıcı olarak sil'/);
  assert.match(gizlilik, /href="\/hesap-silme"/);
  assert.match(kvkk, /href="\/hesap-silme"/);
});

test('üçüncü taraflar ve yurt dışı aktarım: dayanak hukuki onaya bırakıldı', () => {
  for (const ad of ['Expo', 'Google Firebase Cloud Messaging', 'Google Play']) {
    assert.ok(gizlilik.includes(`<strong>${ad}</strong>`), `${ad} gizlilikte yok`);
    assert.ok(kvkk.includes(ad), `${ad} KVKK aktarımında yok`);
  }
  assert.match(gizlilik, /KVKK madde 9/);
  assert.match(gizlilik, /\[HUKUKİ ONAY: aktarım dayanağı\]/);
  assert.match(kvkk, /\[HUKUKİ ONAY: aktarım dayanağı\]/);
  /* Dayanak metinde seçilmiş olmamalı: hukuki onay bunu yapacak. */
  assert.doesNotMatch(gizlilik, /standart sözleşme|m\.9\/[0-9]/i);
});

test('KVKK: onaylanan üç hukuki sebep yazılı, yalnız aktarım yer tutucusu duruyor', () => {
  const madde = (ad) => {
    const bas = kvkk.indexOf(`<strong>${ad}</strong>`);
    assert.ok(bas > 0, `${ad} maddesi yok`);
    return kvkk.slice(bas, kvkk.indexOf('</p>', bas));
  };
  assert.match(madde('Paylaşım fotoğrafları'), /sözleşmenin ifası \(m\.5\/2-c\)/);
  assert.match(madde('Şikâyet ve engelleme kayıtları'), /meşru menfaat \(m\.5\/2-f\)/);
  const cihaz = madde('Telefon bildirimi cihaz kaydı');
  assert.match(cihaz, /açık rıza \(m\.5\/1\)/);
  assert.match(cihaz, /izin penceresinde/);
  assert.match(cihaz, /telefon ayarlarından/);
  assert.deepEqual(
    yasal.match(/\[HUKUKİ ONAY:[^\]]*\]/g),
    ['[HUKUKİ ONAY: aktarım dayanağı]', '[HUKUKİ ONAY: aktarım dayanağı]'],
  );
});

test('reklam metni izne bağlı AdSense davranışını anlatıyor', () => {
  assert.doesNotMatch(gizlilik, /doğrulama betiği her sayfada/);
  assert.match(gizlilik, /AdSense betiği yalnızca çerez bandında reklama izin/);
});

test('güncelleme tarihi 26 Aralık 2026', () => {
  assert.match(yasal, /gizlilik: '26 Aralık 2026'/);
  assert.match(yasal, /'kvkk-aydinlatma-metni': '26 Aralık 2026'/);
});
