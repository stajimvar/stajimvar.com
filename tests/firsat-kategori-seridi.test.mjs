import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FIRSAT_KATEGORILERI } from '../src/lib/firsat-kategori.mjs';

/*
  FIRSATTA TÜR SEÇİMİ

  Seçim önce filtre panelinde, sonra daire şeridindeydi. 28 Aralık 2026'da
  (kullanıcının onayladığı görsel) şerit, mavi afiş, öne çıkanlar ve sayaç
  kutuları kalktı; tür tek yerde, soldaki "Ne arıyorsun?" bölümünde.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const firsatlar = oku('src/components/OpportunitiesPage.tsx');
const serit = oku('src/components/KonuSeridi.tsx');

test('şerit, afiş, öne çıkanlar ve sayaç kutuları geri gelmedi', () => {
  assert.doesNotMatch(firsatlar, /KonuSeridi|OneCikanSeridi|bg-gradient-to-br|sayaclar/);
  assert.doesNotMatch(firsatlar, /takvimGorunumu/, 'takvim görünümü geri gelmiş');
});

test('KonuSeridi varsayılanları değişmedi', () => {
  assert.match(serit, /birim = 'rehber'/);
  assert.match(serit, /tumuEtiketi = 'Tüm konular'/);
});

test('her kategorinin kısa ve tekil adı var', () => {
  for (const ad of ['KATEGORI_KISA_ADLARI', 'KATEGORI_TEKIL_ADLARI']) {
    const i = firsatlar.indexOf(`const ${ad}`);
    const harita = firsatlar.slice(i, firsatlar.indexOf('};', i));
    for (const kategori of FIRSAT_KATEGORILERI) assert.match(harita, new RegExp(`'?${kategori}'?:`), `${ad}: ${kategori}`);
  }
});

test('kaydı olmayan tür çizilmiyor, sayılar listeyle aynı kaynaktan', () => {
  const hesap = firsatlar.slice(firsatlar.indexOf('const turSecenekleri'), firsatlar.indexOf('const kaynakSayimlari'));
  /* Seçili tür sayısı sıfır olsa da duruyor: listeyi neyin boşalttığı görünsün. */
  assert.match(hesap, /\.filter\(\(kategori\) => kategori\.adet > 0 \|\| kategori\.id === filters\.kategori\)/);
  assert.match(hesap, /kategoriSayimlari\[id\]/);
});

test('hiçbir süzgeç kaybolmadı: kısa liste ve "Daha fazla filtre"', () => {
  const panel = firsatlar.slice(firsatlar.indexOf('const Suzgecler'), firsatlar.indexOf('FIRSAT SATIRI'));
  const [kisa, diger] = panel.split('Daha fazla filtre');
  for (const b of ['Ne arıyorsun?', 'Nerede', 'Son başvuru']) assert.ok(kisa.includes(`baslik="${b}"`), b);
  for (const b of ['Kaynak', 'Listem', 'Şehir veya ülke', 'Katılım', 'Ayrıca göster']) assert.ok(diger.includes(`baslik="${b}"`), b);
  /* İçinde açık süzgeç varken bölüm kapalı gelmiyor. */
  assert.match(panel, /filters\.kaynak \|\| filters\.banaUygun \|\| filters\.kaydedilen \|\| filters\.sehir \|\| filters\.mod \|\| filters\.arsiv/);
  /* Sıralama geniş ekranda listenin üstünde, dar ekranda panelde: bir genişlikte tek yerde. */
  assert.match(panel, /<div className="lg:hidden">\s*<FiltreBlogu baslik="Sıralama">/);
  assert.match(firsatlar, /<label className="relative hidden lg:inline-flex/);
  for (const s of ['"yeni"', '"son-tarih"']) assert.ok(firsatlar.includes(`<option value=${s}>`));
});

test('gruplama yalnız varsayılan sırada ve açık listede', () => {
  assert.match(firsatlar, /filters\.siralama \|\| filters\.arsiv\s*\? \[\{ id: 'hepsi', baslik: '', items: filtered \}\]\s*: firsatGruplari\(filtered\)/);
});
