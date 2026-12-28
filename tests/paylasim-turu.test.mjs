/**
 * PAYLAŞIM TÜRÜ (19 Aralık 2026): Deneyim / Soru / Proje / Etkinlik etiketi.
 * Fotoğraf zorunluluğu değişmedi (kullanıcı kararı: tür yalnız etiket).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const GOC = oku('supabase/migrations/20270320010000_paylasim_turu.sql');
const SORGU = oku('src/lib/queries/sosyal.ts');
const OLUSTUR = oku('src/components/sosyal/PaylasimOlustur.tsx');
const AGIM = oku('src/components/sosyal/AgimSayfasi.tsx');
const KART = oku('src/components/sosyal/AkisKarti.tsx');

test('göç: boş olabilen, sabit değer kümeli kolon; yalnız tür için update izni', () => {
  assert.match(GOC, /alter table public\.posts add column if not exists tur text;/);
  assert.match(GOC, /check \(tur is null or tur in \('deneyim', 'soru', 'proje', 'etkinlik'\)\)/);
  assert.match(GOC, /grant update \(tur\) on public\.posts to authenticated;/);
  /* Fonksiyon imzası ve fotoğraf kuralı değişmiyor. */
  assert.doesNotMatch(GOC, /sosyal_paylasim_(baslat|tamamla)/);
  assert.doesNotMatch(GOC, /update public\.posts set tur/, 'eski paylaşımlara tür uydurulmuyor');
});

test('istemci değer kümesi göçle aynı', () => {
  const blok = SORGU.slice(SORGU.indexOf('export const PAYLASIM_TURLERI'), SORGU.indexOf('] as const;', SORGU.indexOf('export const PAYLASIM_TURLERI')));
  assert.deepEqual([...blok.matchAll(/deger: '([a-z]+)'/g)].map((m) => m[1]), ['deneyim', 'soru', 'proje', 'etkinlik']);
  assert.match(SORGU, /'id, aciklama, tur, kitle, kulup_id, created_at/);
  assert.match(SORGU, /tur: paylasimTuruOku\(satir\.tur\)/);
});

test('tür taslağa yayından önce yazılıyor; hata taslağı kapatıyor', () => {
  const govde = SORGU.slice(SORGU.indexOf('export async function paylasimOlustur'), SORGU.indexOf('async function paylasimTemizle'));
  const turYeri = govde.indexOf('.update({ tur: girdi.tur })');
  assert.ok(turYeri > 0 && turYeri < govde.indexOf("db.rpc('sosyal_paylasim_tamamla'"));
  assert.match(govde, /throw paylasimHatasi\('Paylaşım türü kaydedilemedi'/);
  assert.match(govde, /await paylasimTemizle\(yuklenenler, postId\);/);
});

test('paylaşım ekranı: tür seçici yok, kısayoldan geliyor, şirket sayfasında yok; fotoğraf yine zorunlu', () => {
  assert.match(OLUSTUR, /tur: sabitKitle \? null : baslangicTuru,/);
  assert.doesNotMatch(OLUSTUR, /PAYLASIM_TURLERI|Paylaşım türü|role="radiogroup"/);
  assert.match(OLUSTUR, /Paylaşım için en az bir fotoğraf seçmen gerekiyor\./);
});

test('akış süzgeci ve kart etiketi', () => {
  assert.match(AGIM, /const gosterilenAkis = turSuzgeci \? tabanAkis\.filter\(\(p\) => p\.tur === turSuzgeci\) : tabanAkis;/);
  const sekmeler = AGIM.slice(AGIM.indexOf('const TUR_SEKMELERI'), AGIM.indexOf('];', AGIM.indexOf('const TUR_SEKMELERI')));
  assert.deepEqual([...sekmeler.matchAll(/etiket: '([^']+)'/g)].map((m) => m[1]), ['Tümü', 'Deneyimler', 'Soru & Cevap']);
  /* Eski proje/etkinlik paylaşımlarının etiketi kartta kalıyor. */
  assert.match(KART, /PAYLASIM_TURLERI\.find\(\(t\) => t\.deger === paylasim\.tur\)\?\.etiket/);
  /* Seçili sekme altı çizili mavi (28 Aralık 2026, ince sekmeler). */
  assert.match(AGIM, /'border-blue-600 font-bold text-blue-700'/);
  assert.match(AGIM, /aria-pressed=\{secili\}/);
  assert.match(AGIM, /Bu türde henüz paylaşım yok\./);
  assert.match(KART, /\{paylasim\.tur && !kulupte && \(/);
});
