import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ANASAYFA_DONEMLERI,
  anaSayfaDuyurulari,
  donemSlaytlari,
  gecerliDonemler,
  istanbulAyi,
  yazStajiYili,
} from '../src/lib/anasayfa-takvimi.mjs';

/*
  DİNAMİK ANA SAYFA TAKVİMİ (17 Aralık 2026, kullanıcı kararı)

  "Mevsime, akademik takvime ve öğrencilerin ihtiyaçlarına göre değişen
  ana sayfa." Vitrin slaytları ve Duyurular bu ay tablosundan geliyor.
*/

const tarih = (iso) => new Date(iso);

test('ay Istanbul saatine göre okunuyor', () => {
  /* 31 Aralık 22:30 UTC = 1 Ocak 01:30 Istanbul. */
  assert.equal(istanbulAyi(tarih('2026-12-31T22:30:00Z')), 1);
  assert.equal(istanbulAyi(tarih('2026-12-17T12:00:00Z')), 12);
});

test('yaz stajı yılı: Ekim ve sonrası bir sonraki yaz', () => {
  assert.equal(yazStajiYili(tarih('2026-12-17T12:00:00Z')), 2027);
  assert.equal(yazStajiYili(tarih('2027-02-10T12:00:00Z')), 2027);
  assert.equal(yazStajiYili(tarih('2026-09-30T12:00:00Z')), 2026);
});

test('her ayın en az bir dönemi var (vitrin hiç boş kalmıyor)', () => {
  for (let ay = 1; ay <= 12; ay += 1) {
    const iso = `2027-${String(ay).padStart(2, '0')}-15T12:00:00Z`;
    assert.ok(gecerliDonemler(tarih(iso)).length >= 1, `ay ${ay}`);
  }
});

test('Aralık: yaz stajı başvuruları ve burs dönemi değil, yaz stajı öne çıkıyor', () => {
  const slaytlar = donemSlaytlari(tarih('2026-12-17T12:00:00Z'));
  assert.equal(slaytlar[0].id, 'yaz-staji-basvurulari');
  assert.match(slaytlar[0].baslik, /2027 yaz stajı/);
  assert.equal(slaytlar[0].dugme.href, '/staj-ilanlari/yaz-staji');
});

test('Temmuz: staj dönemi', () => {
  const ids = gecerliDonemler(tarih('2027-07-10T12:00:00Z')).map((d) => d.id);
  assert.deepEqual(ids, ['staj-donemi']);
});

test('Ekim: yaz stajı ve burs dönemi birlikte, "yeni" yalnız dönemin ilk ayında', () => {
  const slaytlar = donemSlaytlari(tarih('2026-10-05T12:00:00Z'));
  assert.deepEqual(slaytlar.map((s) => s.id), ['yaz-staji-basvurulari', 'burs-donemi']);
  assert.equal(slaytlar[0].yeni, true);
  assert.equal(slaytlar[1].yeni, false);
});

test('duyurular: en fazla 3, canlı son başvuru ikinci sırada, bağlantılar tekrarsız', () => {
  const satirlar = anaSayfaDuyurulari({
    simdi: tarih('2026-12-17T12:00:00Z'),
    sonTarih: { baslik: 'Örnek A.Ş.: Stajyer', tarih: '20 Aralık', href: '/ilan/ornek' },
  });
  assert.ok(satirlar.length <= 3);
  assert.equal(satirlar[0].tur, 'takvim');
  assert.equal(satirlar[1].tur, 'son-tarih');
  assert.equal(satirlar[1].alt, 'Son başvuru: 20 Aralık');
  assert.equal(new Set(satirlar.map((s) => s.href)).size, satirlar.length);
});

test('duyurular: Kariyer Takvimi\'nde duran son başvuru tekrar yazılmıyor', () => {
  const sonTarih = { baslik: 'Örnek A.Ş.: Stajyer', tarih: '20 Aralık', href: '/ilan/ornek' };
  const turler = (takvim) =>
    anaSayfaDuyurulari({ simdi: tarih('2026-12-17T12:00:00Z'), sonTarih, takvim }).map((s) => s.tur);
  assert.ok(!turler([{ href: '/ilan/ornek' }]).includes('son-tarih'));
  assert.ok(turler([{ href: '/ilan/baska' }]).includes('son-tarih'));
});

test('takvimdeki tarih yalnız ay düzeyinde: gün uydurulmuyor', () => {
  for (const d of ANASAYFA_DONEMLERI) {
    for (const ay of d.aylar) {
      for (const s of d.duyurular(2027, ay)) {
        assert.doesNotMatch(`${s.baslik} ${s.alt}`, /\b\d{1,2}\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\b/);
      }
    }
  }
});

test('takvimin gösterdiği rehber yazılarının hepsi var', () => {
  const rehberler = fs
    .readdirSync('src/data', { recursive: true })
    .filter((f) => /\.(tsx?|mjs)$/.test(String(f)))
    .map((f) => fs.readFileSync(`src/data/${f}`, 'utf8'))
    .join('\n');
  const kaynak = fs.readFileSync('src/lib/anasayfa-takvimi.mjs', 'utf8');
  const sluglar = [...new Set([...kaynak.matchAll(/\/rehber\/([a-z0-9-]+)/g)].map((m) => m[1]))];
  assert.ok(sluglar.length > 0);
  for (const slug of sluglar) assert.ok(rehberler.includes(`slug: '${slug}'`), slug);
});

test('vitrin "/" adresinde (21 Aralık 2026: telefonda da), ilan listesi /staj-ilanlari', () => {
  const app = fs.readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /anaSayfaVitriniGoster = kabukRolu === 'student' && temizYol === '\/' && !stajIlanlariAdresi/);
  const header = fs.readFileSync('src/components/Header.tsx', 'utf8');
  /* 21 Aralık 2026: telefonun alt menüsünde ayrı "Ana Sayfa" (/) ve "İlanlar" (/staj-ilanlari). */
  assert.match(header, /altMenuOgesi\(anaSayfadaMi\)/);
  assert.match(header, /altMenuOgesi\(masaustuIlanlardaMi\)/);
  assert.match(header, /id="nav-tab-home"\s*\n\s*href="\/"/);
  /* "Ana Sayfa" adresi / yapmalı; yalnız sekme durumu /staj-ilanlari'nda bir şey değiştirmiyordu. */
  assert.match(header, /if \(onOpenAnaSayfa\) \{\s*onOpenAnaSayfa\(\);/);
  assert.match(app, /onOpenAnaSayfa=\{\(\) => \{\s*if \(temizYol !== '\/'\) navigate\('\/'\);/);
});
