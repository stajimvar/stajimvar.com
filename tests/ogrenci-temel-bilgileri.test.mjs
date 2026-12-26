import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TR_ILLERI } from '../src/lib/il-bul.mjs';
import { SEHIR_BICIMI, sehirDuzelt, sehirSorunu, temelBilgiHatalari, temelBilgilerEksik } from '../src/lib/ogrenci-temel-bilgileri.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('okul, bölüm ve şehir zorunlu; boşluk dolu sayılmıyor', () => {
  assert.equal(temelBilgilerEksik({ university: 'Boğaziçi Üniversitesi', department: 'Psikoloji', city: 'İstanbul' }), false);
  assert.deepEqual(Object.keys(temelBilgiHatalari({ university: '  ', department: '', city: undefined })).sort(), ['city', 'department', 'university']);
  assert.equal(temelBilgilerEksik({ university: 'ODTÜ', department: 'Fizik', city: '' }), true);
  assert.equal(temelBilgilerEksik(null), true);
});

test('pencere kapatılamıyor, tek çıkış oturumu kapatmak; App öğrenciye bağlıyor', () => {
  const p = oku('src/components/OgrenciTemelBilgileri.tsx');
  assert.doesNotMatch(p, /onKapat/);
  assert.match(p, /onClick=\{onCikis\}/);
  assert.match(p, /options=\{secenekler\}/);
  for (const v of ['TR_UNIVERSITIES', 'useOkulBolumleri', 'TR_CITIES']) assert.ok(p.includes(v), v);
  const a = oku('src/App.tsx');
  assert.match(a, /session\?\.role === 'student' &&\s+activeStudent &&\s+activeStudent\.id === session\.userId &&\s+!adSoruluyor &&\s+temelBilgilerEksik\(/);
  assert.match(a, /await saveStudentProfile\(activeStudent\.id, bilgi\);/);
  assert.match(a, /\{adSorusu\}\s+\{temelBilgiSorusu\}/);
});

test('şehir: kural göçle aynı; listedeki il listedeki yazıma çevriliyor', () => {
  const goc = oku('supabase/migrations/20270405010000_sehir_sapkali_ve_aksanli_harf.sql');
  assert.equal(/city ~ '([^']+)'/.exec(goc)[1], SEHIR_BICIMI.source);
  for (const il of TR_ILLERI) assert.ok(SEHIR_BICIMI.test(il), il);
  for (const [ham, son] of [['ankara', 'Ankara'], [' izmir ', 'İzmir'], ['hakkari', 'Hakkâri'], ['ISPARTA', 'Isparta'], ['Kraków', 'Kraków']]) {
    assert.equal(sehirDuzelt(ham), son);
    assert.equal(sehirSorunu(ham), null);
  }
  const b = { university: 'ODTÜ', department: 'Fizik', city: 'berlin' };
  assert.match(temelBilgiHatalari(b).city, /büyük harfle/);
  /* Kapatılamayan pencereyi yalnız eksik alan açıyor. */
  assert.equal(temelBilgilerEksik(b), false);
  assert.match(oku('src/components/OgrenciTemelBilgileri.tsx'), /city: sehirDuzelt\(bilgi\.city\)/);
});
