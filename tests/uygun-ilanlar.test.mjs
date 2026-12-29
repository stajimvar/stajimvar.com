import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ogrenciIlleri, profilUygunIlanlari } from '../src/lib/uygun-ilanlar.mjs';
import { seninIcinSec } from '../src/lib/senin-icin.mjs';

const TEKSTIL = 'sektor-tekstil';
const bugun = new Date('2026-12-29T10:00:00');
const ogrenci = { id: 'o1', department: 'Giyim Üretim Teknolojisi', city: 'İstanbul' };
const ilan = (id, ek = {}) => ({ id, title: 'Intern', companyName: `Şirket ${id}`, city: 'İstanbul', il: 'İstanbul', applicationDeadline: '', alanIdleri: [], ...ek });
const sec = (ek) => profilUygunIlanlari({ sektorIlanlari: [], katalog: [], ogrenci, sektorId: TEKSTIL, bugun, ...ek }).map((i) => i.id);

/* Canlıda tekstil öğrencisine önerilen üç ilan. */
const YANLISLAR = [
  ilan('bcg', { companyName: 'Boston Consulting Group', alanIdleri: ['sektor-isletme'] }),
  ilan('mesem', { title: 'MESEM Çıraklık' }),
  ilan('mekatronik', { title: 'Mekatronik Mühendisliği Stajyeri', alanIdleri: ['sektor-makine'] }),
];

test('yalnız şehirden ya da açıklamadan eşleşen ilan çıkmıyor; hiç uyan yoksa liste boş', () => {
  assert.deepEqual(sec({ katalog: YANLISLAR }), []);
  assert.deepEqual(sec({ katalog: YANLISLAR, sektorId: null }), []);
  const aciklama = ilan('a', { description: 'Tekstil ve moda firmalarıyla çalışan ekibimiz.' });
  assert.deepEqual(sec({ katalog: [aciklama] }), []);
  assert.deepEqual(sec({ katalog: [aciklama], sektorId: null }), []);
});

test('sektörü uyan ilan katalogda olmasa da çıkıyor, tek ilan yetiyor', () => {
  assert.deepEqual(sec({ sektorIlanlari: [ilan('zara')], katalog: YANLISLAR }), ['zara']);
});

test('süresi geçen yok, bugün biten var', () => {
  const l = [ilan('eski', { applicationDeadline: '2026-12-28' }), ilan('bugun', { applicationDeadline: '2026-12-29' })];
  assert.deepEqual(sec({ sektorIlanlari: l }), ['bugun']);
  assert.deepEqual(sec({ katalog: l.map((i) => ({ ...i, departmentTags: ['moda-tasarimi'] })) }), ['bugun']);
});

test('sıra: alan ve şehir, yalnız alan, bölüm etiketi; içinde yakın tarih önce, tarihsiz sonda', () => {
  const sektorIlanlari = [
    ilan('izmir', { il: 'İzmir', city: 'İzmir', applicationDeadline: '2026-12-30' }),
    ilan('tarihsiz'),
    ilan('gec', { applicationDeadline: '2027-02-01' }),
    ilan('yakin', { applicationDeadline: '2027-01-02' }),
  ];
  const katalog = [ilan('etiket', { departmentTags: ['moda-tasarimi'] }), ...YANLISLAR, sektorIlanlari[2]];
  assert.deepEqual(sec({ sektorIlanlari, katalog }), ['yakin', 'gec', 'tarihsiz', 'izmir', 'etiket']);
});

test('başlık eşleşmesi yalnız sektör bilinmiyorken sayılıyor', () => {
  const katalog = [ilan('baslik', { title: 'Grafik Tasarım Stajyeri' })];
  assert.deepEqual(sec({ katalog }), []);
  assert.deepEqual(sec({ katalog, sektorId: null }), ['baslik']);
});

test('bir şirketten en çok iki ilan; katalog ve sunucu satırı aynı şirket sayılıyor', () => {
  const zara = (id, ek) => ilan(id, { companyName: 'Zara', ...ek });
  assert.deepEqual(
    sec({ sektorIlanlari: [zara('1'), zara('2'), zara('3'), ilan('x')], katalog: [zara('4', { companyId: 'c', alanIdleri: [TEKSTIL] })] }),
    ['1', '2', 'x'],
  );
});

test('iller sunucudaki yazımla; ana sayfadaki "Senin İçin" doldurmaya devam ediyor', () => {
  assert.deepEqual(ogrenciIlleri(ogrenci), ['İstanbul']);
  assert.deepEqual(ogrenciIlleri({ ...ogrenci, preferences: { cities: ['izmir', 'Berlin'] } }), ['İzmir']);
  assert.deepEqual(ogrenciIlleri(null), []);
  assert.equal(seninIcinSec(YANLISLAR, ogrenci, { bugun }).kayitlar.length, 3);
});

test('sorgu küçük: uzun metin yok, süre sunucuda da eleniyor, en çok 12 satır, bellekte', () => {
  const k = readFileSync(new URL('../src/lib/queries/anasayfa.ts', import.meta.url), 'utf8');
  const s = k.slice(k.indexOf('export function uygunSektorIlanlari'));
  assert.match(s, /\.select\('id, title, city, il, application_deadline, companies \( name, logo_url \)'\)/);
  assert.match(s, /application_deadline\.gte\.\$\{istanbulBugun\(\)\}/);
  assert.deepEqual([...s.matchAll(/\.limit\((\d+)\)/g)].map((m) => m[1]), ['6', '6', '12']);
  assert.match(s, /if \(eski\) return eski;/);
});
