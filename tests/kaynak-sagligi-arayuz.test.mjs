import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DURUMLAR, basariOrani, csv, durumSayilari, kaynaklariSirala, kaynaklariSuz,
} from '../src/lib/kaynak-sagligi.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const K = (ad, durum, ek = {}) => ({ kaynak_id: ad, ad, slug: ad, adapter: 'greenhouse', durum, ardisik: 0, kosu_7g: 10, basarili_7g: 10, yayinda_ilan: 0, ...ek });

test('başarı oranı: tarama yoksa null (sıfır değil)', () => {
  assert.equal(basariOrani(0, 0), null);
  assert.equal(basariOrani(9, 10), 90);
  assert.equal(basariOrani(2, 3), 66.7);
});

test('varsayılan sıralama önce sorunlu: hatalı, erişilemiyor, uyarılı… sağlıklı en sonda', () => {
  const s = kaynaklariSirala([K('a', 'saglikli'), K('b', 'uyarili'), K('c', 'hatali', { ardisik: 7 }), K('d', 'erisilemiyor'), K('e', 'hatali', { ardisik: 30 })]);
  assert.deepEqual(s.map((x) => x.ad), ['e', 'c', 'd', 'b', 'a']);
  assert.deepEqual(DURUMLAR.slice(0, 2), ['hatali', 'erisilemiyor']);
});

test('süzgeç: durum, tür, arama birlikte', () => {
  const l = [K('Bosch', 'hatali'), K('Bayer', 'hatali', { adapter: 'workday' }), K('PwC', 'saglikli', { adapter: 'workday' })];
  assert.deepEqual(kaynaklariSuz(l, { durum: 'hatali', tur: 'workday' }).map((x) => x.ad), ['Bayer']);
  assert.deepEqual(kaynaklariSuz(l, { arama: 'bos' }).map((x) => x.ad), ['Bosch']);
  assert.equal(durumSayilari(l).hatali, 2);
});

test('CSV: Türkçe için BOM, virgül/tırnak kaçırılıyor', () => {
  const c = csv([{ a: 'x, "y"' }], [{ baslik: 'A', deger: (r) => r.a }]);
  assert.ok(c.startsWith('﻿A\r\n'));
  assert.ok(c.endsWith('"x, ""y"""'));
});

test('arayüz kuralı kopyalamıyor: durum sunucudan, istemcide eşik yok', () => {
  const sayfa = oku('src/components/yonetim/TaramaSayfasi.tsx');
  assert.doesNotMatch(sayfa, /ardisik\s*>=\s*6\s*\?\s*'hatali'/);
  assert.match(sayfa, /<DurumHapi durum=\{k\.durum\} \/>/);
});

test('yönetici işlemleri tek uçtan ve anında tetikleme iddiası yok', () => {
  const sayfa = oku('src/components/yonetim/TaramaSayfasi.tsx');
  assert.match(sayfa, /tetikleme henüz yok/);
  assert.match(sayfa, /bir sonraki saatlik koşuda/);
  assert.match(oku('src/lib/queries/kaynak-sagligi.ts'), /rpc\('yonetim_kaynak_islemi'/);
});

test('detay rotası bağlı', () => {
  assert.ok(oku('src/App.tsx').includes(String.raw`yonetim\/tarama\/[0-9a-f-]{36}$/i.test(temizYol)`));
  assert.match(oku('src/components/yonetim/YonetimPaneli.tsx'), /<TaramaSayfasi yol=\{yol\} onNavigate=\{onNavigate\} \/>/);
});

test('CSV: formül gibi başlayan metin etkisizleşiyor, sayı olduğu gibi', () => {
  const c = csv(
    [{ a: '=HYPERLINK("http://x")', b: -3, c: '@SUM(1)', d: 'Normal ilan' }],
    [{ baslik: 'A', deger: (r) => r.a }, { baslik: 'B', deger: (r) => r.b }, { baslik: 'C', deger: (r) => r.c }, { baslik: 'D', deger: (r) => r.d }],
  );
  const satir = c.split('\r\n')[1];
  assert.ok(satir.startsWith(`"'=HYPERLINK(""http://x"")"`), satir);
  assert.ok(satir.includes(',-3,'), 'eksi sayı bozulmamalı');
  assert.ok(satir.includes(`"'@SUM(1)"`));
  assert.ok(satir.endsWith(',Normal ilan'));
});
