/*
  GÖMÜLEBİLİR STAJ İLANLARI KUTUCUĞU (27 Aralık 2026) — /gomulu/staj-ilanlari

  Kilitler: parametreler sınırlı, seçim süresi geçmiş ve ince ilanı almıyor,
  Türkiye ilanları önce; kod tek adrese çerçeve açıyor, altında düz
  bağlantı var; başlıklar ve kenar aynı adresi çerçeveye açıyor, joker yok.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  gomuluParametreleri,
  genelIlanlar,
  gomuluSecim,
  gomuluKodu,
  GOMULU_BOLUMLERI,
  GOMULU_EN_COK,
} from '../src/lib/gomulu-ilanlar.mjs';

const oku = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const uzun = 'Staj programı kapsamında yazılım geliştirme, test ve dokümantasyon işlerinde ekibe destek olacak öğrenciler arıyoruz. '.repeat(8);
const ilan = (id, o = {}) => ({
  id,
  title: `İlan ${id}`,
  description: uzun,
  status: 'published',
  country_code: 'TR',
  companies: { name: `Şirket ${id}`, logo_url: null },
  ...o,
});
const SIMDI = Date.parse('2026-12-27T12:00:00Z');

test('parametreler: bilinmeyen bölüm yok sayılıyor, adet 1 ile üst sınır arasında', () => {
  assert.deepEqual(gomuluParametreleri(''), { bolum: null, adet: 6 });
  assert.equal(gomuluParametreleri('?bolum=yok-boyle').bolum, null);
  assert.equal(gomuluParametreleri('?bolum=makine-muhendisligi').bolum, 'makine-muhendisligi');
  assert.equal(gomuluParametreleri('?adet=99').adet, GOMULU_EN_COK);
  assert.equal(gomuluParametreleri('?adet=0').adet, 1);
  assert.ok(GOMULU_BOLUMLERI.includes('bilgisayar-muhendisligi'));
});

test('genel seçim: süresi geçen, ince ve tekrar eden ilan yok; Türkiye önce', () => {
  const liste = [
    ilan('a', { country_code: 'DE' }),
    ilan('b'),
    ilan('c', { application_deadline: '2026-12-01' }),
    ilan('d', { description: 'kısa' }),
    ilan('e', { title: 'İlan b', companies: { name: 'Şirket b', logo_url: null } }),
    ilan('f', { status: 'closed' }),
    ilan('g'),
  ];
  const s = genelIlanlar({ ilanlar: liste, simdi: SIMDI, adet: 10 });
  assert.deepEqual(s.map((i) => i.id), ['b', 'g', 'a']);
  assert.equal(genelIlanlar({ ilanlar: liste, simdi: SIMDI, adet: 1 }).length, 1);
});

test('seçim başlığı ve "tüm ilanlar" adresi bölüme göre değişiyor', () => {
  const genel = gomuluSecim({ bolum: null, ilanlar: [ilan('b')], sektorler: [], simdi: SIMDI });
  assert.equal(genel.baslik, 'Güncel staj ilanları');
  assert.equal(genel.tumu, 'https://stajimvar.com/staj-ilanlari');
  const bolum = gomuluSecim({ bolum: 'makine-muhendisligi', ilanlar: [], sektorler: [], simdi: SIMDI });
  assert.equal(bolum.tumu, 'https://stajimvar.com/bolum/makine-muhendisligi');
});

test('ekleme kodu: tek çerçeve adresi, başlık, tembel yükleme ve altında düz bağlantı', () => {
  const k = gomuluKodu();
  assert.match(k, /^<iframe src="https:\/\/stajimvar\.com\/gomulu\/staj-ilanlari" /);
  assert.match(k, /title="StajımVar güncel staj ilanları"/);
  assert.match(k, /loading="lazy"/);
  assert.match(k, /<p><a href="https:\/\/stajimvar\.com\/staj-ilanlari">Güncel staj ilanları<\/a> — StajımVar<\/p>$/);
  const b = gomuluKodu({ bolum: 'makine-muhendisligi', adet: 4 });
  assert.match(b, /gomulu\/staj-ilanlari\?bolum=makine-muhendisligi&adet=4"/);
  assert.match(b, /href="https:\/\/stajimvar\.com\/bolum\/makine-muhendisligi"/);
});

test('başlıklar ve kenar: yalnız iki gömülü adres çerçeveye açık, ikisi de dizine kapalı', () => {
  const h = oku('public/_headers');
  const blok = h.slice(h.indexOf('\n/gomulu/staj-ilanlari\n'));
  assert.ok(h.includes('\n/gomulu/staj-ilanlari\n'));
  assert.match(blok, /\n  ! X-Frame-Options\n/);
  assert.match(blok, /frame-ancestors \*/);
  assert.match(blok, /\n  X-Robots-Tag: noindex/);
  assert.doesNotMatch(h, /\n\/gomulu\/\*\n/);
  const m = oku('functions/_middleware.ts');
  assert.match(m, /const GOMULU_ADRESLER = new Set\(\['\/gomulu\/staj-gunu-hesaplama', '\/gomulu\/staj-ilanlari'\]\);/);
  assert.match(m, /'\/gomulu\/staj-ilanlari',/);
  const app = oku('src/App.tsx');
  const r = app.slice(app.indexOf("if (temizYol === '/gomulu/staj-ilanlari')"));
  assert.doesNotMatch(r.slice(0, 200), /icerikSayfasi/);
  /* Kutucuğun bağlantıları yeni sekmede açılıyor. */
  const k = oku('src/components/GomuluStajIlanlari.tsx');
  assert.ok((k.match(/target="_blank"/g) || []).length >= 3);
});

test('şirket başına en çok iki ilan; başka şirket kalmazsa fazlası sona ekleniyor', async () => {
  const { sirketCesitliligi } = await import('../src/lib/gomulu-ilanlar.mjs');
  const b = (id, sirket) => ({ id, companies: { name: sirket } });
  const liste = [b(1, 'A'), b(2, 'A'), b(3, 'A'), b(4, 'B'), b(5, 'A'), b(6, 'C')];
  assert.deepEqual(sirketCesitliligi(liste, 4).map((i) => i.id), [1, 2, 4, 6]);
  assert.deepEqual(sirketCesitliligi(liste, 6).map((i) => i.id), [1, 2, 4, 6, 3, 5]);
  const genel = genelIlanlar({
    ilanlar: ['a', 'b', 'c', 'd'].map((id) => ilan(id, { title: `İlan ${id}`, companies: { name: 'Tek', logo_url: null } })).concat(ilan('e')),
    simdi: SIMDI,
    adet: 3,
  });
  assert.deepEqual(genel.map((i) => i.id), ['a', 'b', 'e']);
});
