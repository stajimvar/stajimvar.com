import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

/*
  EXCEL STAJ İLANLARI (10 Aralık 2026, yönetici teslimi:
  staj-ilanlari-sirket-sayfalari.xlsx, kontrol 9 Aralık)

  - Anayasa Mahkemesi ve DSİ: elle, logolu, resmî sayfaya yönlendiren ilan
    (20270301010000).
  - Baykar, Siemens TR, Amazon TR: mevcut resmî ilan sayfası kaynaklarına
    açık bağlantılar; Peak ve THY yeni kaynak, logolu.
  - Siemens'in 403 → Error'a giden (kapanmış) 14 ilanı alınmadı: bu
    adaptör 403 görünce kaynağın bütününü bırakıyor.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270301010000_anayasa_mahkemesi_dsi_staj.sql');
const KAYNAKLAR = JSON.parse(oku('automation/sources.json')).sources;
const kaynak = (id) => KAYNAKLAR.find((s) => s.id === id);

function png128(dosya) {
  const yol = new URL(`../public/isveren-logolari/${dosya}`, import.meta.url);
  assert.ok(existsSync(yol), dosya);
  const b = readFileSync(yol);
  assert.equal(b.toString('ascii', 1, 4), 'PNG');
  assert.equal(b.readUInt32BE(16), 128);
  assert.equal(b.readUInt32BE(20), 128);
}

test('yeni logolar depoda ve 128×128 PNG', () => {
  for (const d of ['anayasa-mahkemesi.png', 'dsi.png', 'turk-hava-yollari.png']) png128(d);
  assert.match(GOC, /'\/isveren-logolari\/anayasa-mahkemesi\.png'/);
  assert.match(GOC, /'\/isveren-logolari\/dsi\.png'/);
});

test('kurum ilanları dış başvuru, son tarihleri kurum sayfasından, tekrar eklemiyor', () => {
  assert.match(GOC, /date '2026-12-11', 'published', 'manual', 'external',\s*\n\s*'https:\/\/ayam\.anayasa\.gov\.tr\/tr\/staj'/);
  assert.match(GOC, /date '2026-12-14', 'published', 'manual', 'external',\s*\n\s*'https:\/\/ulusalstajprogrami\.iskur\.gov\.tr'/);
  assert.equal((GOC.match(/son_tarih_kaynagi/g) ?? []).length, 2);
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'anayasa-mahkemesi'\)/);
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'dsi'\)/);
  assert.equal((GOC.match(/and not exists \(\s*select 1 from public\.listings l/g) ?? []).length, 2);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  /* Kurucu şirketlerine dokunulmuyor. */
  assert.doesNotMatch(GOC, /32065e10|c45398eb|b06a206a|1db9b3ef/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

test('kaynaklar: açık bağlantılar eklendi, kapanmış Siemens ilanları yok, yeni kaynaklar logolu', () => {
  const baykar = kaynak('baykar-tr-ilan-sayfasi');
  assert.equal(baykar.urls.length, 141);
  assert.equal(new Set(baykar.urls).size, baykar.urls.length);
  for (const u of baykar.urls) assert.match(u, /^https:\/\/kariyer\.baykartech\.com\/tr\/acik-pozisyonlar\/detay\//);

  const siemens = kaynak('siemens-tr-ilan-sayfasi').urls;
  assert.ok(siemens.some((u) => u.endsWith('/529351')));
  for (const kapali of ['501793', '495039', '506558', '525914', '507534', '509166', '490014', '490630', '515628', '497889', '492219', '509361', '509043', '497588']) {
    assert.ok(!siemens.some((u) => u.endsWith(`/${kapali}`)), `kapanmış ${kapali}`);
  }

  assert.ok(kaynak('amazon-tr-ilan-sayfasi').urls.some((u) => u.includes('/10622985/')));

  for (const id of ['peak-tr-ilan-sayfasi', 'thy-tr-ilan-sayfasi']) {
    const k = kaynak(id);
    assert.equal(k.type, 'resmi_ilan_sayfasi');
    assert.equal(k.aciklik_dogrulanmadi, true, 'açıklığı doğrulanmamış hat: taslak düşer');
    assert.ok(k.logo_url, `${id} logolu`);
    assert.equal(k.urls.length, 1);
  }
  assert.equal(kaynak('peak-tr-ilan-sayfasi').company_name, 'Peak');
});
