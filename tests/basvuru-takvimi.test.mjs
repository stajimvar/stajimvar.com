import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { takvimDurumu, takvimGruplari, kayitSatirlari, pencereMetni, takvimHtml } from '../src/lib/basvuru-takvimi.mjs';

/* 2027 STAJ BAŞVURU TAKVİMİ (26 Aralık 2026) — /staj-takvimi */
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');

const kayit = (ek) => ({
  slug: 'ornek',
  isveren: 'Örnek A.Ş.',
  program: 'Yaz Stajı',
  programUrl: 'https://ornek.com/staj',
  kontrol: '2026-12-26',
  ...ek,
});

test('durum tarihten hesaplanıyor: son gün geçince açık kendiliğinden kapandı oluyor', () => {
  const k = kayit({ donem2027: { acilis: '2027-01-01', kapanis: '2027-01-15', kaynak: 'https://ornek.com' } });
  assert.equal(takvimDurumu(k, '2026-12-26'), 'yakinda');
  assert.equal(takvimDurumu(k, '2027-01-10'), 'acik');
  assert.equal(takvimDurumu(k, '2027-01-15'), 'acik');
  assert.equal(takvimDurumu(k, '2027-01-16'), 'kapandi');
  assert.equal(takvimDurumu(kayit({}), '2027-01-16'), 'duyurulmadi');
});

test('önceki dönem 2027 tarihi gibi gösterilmiyor', () => {
  const k = kayit({ oncekiDonem: { acilis: '2026-03-09', kapanis: '2026-03-25', kaynak: 'https://ornek.com/2026' } });
  const { durumEtiketi, satirlar } = kayitSatirlari(k, '2026-12-26');
  assert.equal(durumEtiketi, '2027 tarihi henüz duyurulmadı');
  assert.equal(satirlar[0].etiket, 'Önceki dönem');
  assert.match(satirlar[0].metin, /önceki dönemde Mart ayında açılmıştı/);
  assert.ok(!satirlar.some((s) => s.etiket.startsWith('2027')));
});

test('yalnız son gün bilinen pencere "son başvuru" diye yazılıyor', () => {
  assert.match(pencereMetni({ kapanis: '2027-01-15', kaynak: 'x' }), /^son başvuru 15 Ocak 2027$/);
});

test('gruplar: açıklar son güne göre, duyurulmayanlar geçen yılki sıraya göre', () => {
  const liste = [
    kayit({ slug: 'b', donem2027: { kapanis: '2027-01-18', kaynak: 'x' } }),
    kayit({ slug: 'a', donem2027: { kapanis: '2027-01-11', kaynak: 'x' } }),
    kayit({ slug: 'mart', oncekiDonem: { acilis: '2026-03-04', kaynak: 'x' } }),
    kayit({ slug: 'subat', oncekiDonem: { acilis: '2026-02-01', kaynak: 'x' } }),
  ];
  const g = takvimGruplari(liste, '2026-12-26');
  assert.deepEqual(g[0].kayitlar.map((k) => k.slug), ['a', 'b']);
  assert.deepEqual(g[1].kayitlar.map((k) => k.slug), ['subat', 'mart']);
});

test('ön render metni her tarihin kaynağını ve program sayfasını taşıyor', () => {
  const k = kayit({ sirketSlug: 'ornek', donem2027: { kapanis: '2027-01-15', kaynak: 'https://ornek.com/kaynak' } });
  const html = takvimHtml([k], '2026-12-26');
  assert.match(html, /href="https:\/\/ornek\.com\/kaynak"/);
  assert.match(html, /href="https:\/\/ornek\.com\/staj"/);
  assert.match(html, /href="\/sirket\/ornek"/);
});

test('veri dosyası: her tarih penceresi resmî kaynak adresi taşıyor, tahmini tarih yok', () => {
  const veri = oku('src/data/basvuruTakvimi.ts');
  const pencereler = veri.match(/(donem2027|oncekiDonem): \{[^}]*\}/g) || [];
  assert.ok(pencereler.length >= 20, 'takvimde en az 20 tarihli pencere olmalı');
  for (const p of pencereler) {
    assert.match(p, /kaynak: "https:\/\//, `kaynaksız pencere: ${p}`);
    assert.match(p, /(acilis|kapanis): "\d{4}-\d{2}-\d{2}"/, `tarihsiz pencere: ${p}`);
  }
  const kayitSayisi = (veri.match(/^ {4}slug: /gm) || []).length;
  const kontrolSayisi = (veri.match(/^ {4}kontrol: '\d{4}-\d{2}-\d{2}'/gm) || []).length;
  assert.equal(kontrolSayisi, kayitSayisi, 'her kaydın son kontrol günü olmalı');
});

test('takvim sayfası ön renderda ve uygulamada aynı adreste', () => {
  const onrender = oku('scripts/onrender.mjs');
  assert.match(onrender, /'\/staj-takvimi': takvimHtml\(STAJ_TAKVIMI\)/);
  assert.match(oku('src/App.tsx'), /temizYol === '\/staj-takvimi'/);
});

test('şirket sayfası: takvim kaydı olan kurum program başlığı ve kaynaklı tarih taşıyor', async () => {
  const { sirketTakvimKaydi, sirketProgramBasligi, sirketProgramHtml, sirketProgramAciklamasi } = await import(
    '../src/lib/basvuru-takvimi.mjs'
  );
  const k = kayit({ sirketSlug: 'ornek', oncekiDonem: { kapanis: '2026-03-25', kaynak: 'https://ornek.com/2026' } });
  assert.equal(sirketTakvimKaydi([k], 'ornek'), k);
  assert.equal(sirketTakvimKaydi([k], 'baska'), null);
  assert.equal(sirketProgramBasligi('Örnek').h1, 'Örnek staj programı 2027');
  assert.match(sirketProgramHtml(k, '2026-12-26'), /href="https:\/\/ornek\.com\/2026"/);
  assert.match(sirketProgramHtml(k, '2026-12-26'), /href="\/staj-takvimi"/);
  assert.match(sirketProgramAciklamasi(k, '2026-12-26'), /2027 tarihi henüz duyurulmadı/);
});

test('takvimdeki her şirket bağlantısı büyük işverenler dizininde var', () => {
  const takvim = oku('src/data/basvuruTakvimi.ts');
  const dizin = oku('src/data/stajProgramlari.ts');
  for (const [, slug] of takvim.matchAll(/sirketSlug: "([^"]+)"/g)) {
    assert.match(dizin, new RegExp(`slug: '${slug}'`), `dizinde yok: ${slug}`);
  }
});

test('şirket sayfası: bileşen ve ön render aynı takvim işlevlerini kullanıyor', () => {
  assert.match(oku('src/components/IsverenKimlikSayfasi.tsx'), /sirketTakvimKaydi\(STAJ_TAKVIMI, program\.slug\)/);
  const onrender = oku('scripts/onrender.mjs');
  assert.match(onrender, /sirketTakvimKaydi\(STAJ_TAKVIMI, k\.slug\)/);
  assert.match(onrender, /dizinDisi: !takvimKaydi/);
});
