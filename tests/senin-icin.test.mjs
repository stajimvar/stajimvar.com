import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seninIcinSec, SENIN_ICIN_ADET, SENIN_ICIN_ADIMI } from '../src/lib/senin-icin.mjs';
import { sirketBasinaYay } from '../src/lib/anasayfa-arama.mjs';
import { ANASAYFA_LISTE_KART, ANASAYFA_LISTE_ADIMI, ANASAYFA_ILK_KART } from '../src/lib/anasayfa-baglantilari.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => fs.readFileSync(path.join(KOK, y), 'utf8');

const bugun = new Date('2026-12-16T12:00:00Z');
let sayac = 0;
const ilan = (x) => ({
  id: `i${++sayac}`,
  companyId: x.sirket ?? `s${sayac}`,
  companyName: x.sirket ?? `Şirket ${sayac}`,
  title: x.baslik ?? 'Stajyer',
  description: '',
  department: x.bolum ?? '',
  city: x.sehir ?? 'Ankara',
  applicationDeadline: x.bitis ?? '',
});

const ogrenci = (x = {}) => ({ id: 'o1', department: 'Bilgisayar Mühendisliği', city: '', preferences: { cities: [] }, ...x });

test('ziyaretçi ya da boş profil: bölüm çizilmiyor', () => {
  const liste = [ilan({}), ilan({}), ilan({})];
  assert.equal(seninIcinSec(liste, null, { bugun }), null);
  assert.equal(seninIcinSec(liste, { id: 'o', department: '', preferences: { cities: [] } }, { bugun }), null);
});

test('önce bölüm, sonra şehir, sonra en yeniler; tekrar yok', () => {
  const yeni = ilan({ baslik: 'Pazarlama Stajyeri', sehir: 'Bursa' });
  const sehirli = ilan({ baslik: 'İK Stajyeri', sehir: 'İstanbul' });
  const yazilim = ilan({ baslik: 'Yazılım Geliştirme Stajyeri', sehir: 'Ankara' });
  const yazilimIst = ilan({ baslik: 'Backend Yazılım Stajyeri', sehir: 'İstanbul' });
  const gosterilen = ilan({ baslik: 'Yazılım Stajyeri', sehir: 'İstanbul' });
  const sonuc = seninIcinSec([yeni, sehirli, yazilim, yazilimIst, gosterilen], ogrenci({ preferences: { cities: ['İstanbul'] } }), {
    bugun,
    haric: new Set([gosterilen.id]),
  });
  assert.ok(sonuc);
  assert.deepEqual(sonuc.kayitlar.map((x) => x.id), [yazilimIst.id, yazilim.id, sehirli.id, yeni.id]);
  assert.equal(sonuc.bolumVar, true);
  assert.equal(sonuc.sehirVar, true);
});

test('süresi geçmiş ilan seçilmiyor; aynı kademede son başvurusu yakın olan önce', () => {
  const gecmis = ilan({ baslik: 'Yazılım Stajyeri', bitis: '2026-12-01' });
  const uzak = ilan({ baslik: 'Yazılım Stajyeri', bitis: '2027-03-01' });
  const yakin = ilan({ baslik: 'Yazılım Stajyeri', bitis: '2026-12-20' });
  const tarihsiz = ilan({ baslik: 'Yazılım Stajyeri' });
  const sonuc = seninIcinSec([gecmis, uzak, yakin, tarihsiz], ogrenci(), { bugun });
  assert.deepEqual(sonuc.kayitlar.map((x) => x.id), [yakin.id, uzak.id, tarihsiz.id]);
});

test('hiç eşleşme yoksa ya da 3 ilandan azsa bölüm çizilmiyor (boş liste yok)', () => {
  assert.equal(seninIcinSec([ilan({}), ilan({}), ilan({})], ogrenci(), { bugun }), null);
  assert.equal(seninIcinSec([ilan({ baslik: 'Yazılım Stajyeri' }), ilan({})], ogrenci(), { bugun }), null);
});

test('tüm uygun ilanlar seçiliyor, hiçbiri atılmıyor; şirketler turlarla yayılıyor', () => {
  const liste = Array.from({ length: 10 }, () => ilan({ baslik: 'Yazılım Stajyeri', sirket: 'Bosch' }))
    .concat(Array.from({ length: 10 }, () => ilan({ baslik: 'Yazılım Stajyeri' })));
  const sonuc = seninIcinSec(liste, ogrenci(), { bugun });
  assert.equal(sonuc.kayitlar.length, 20);
  /* İlk 6'da Bosch en fazla 2 kez; kalan Bosch ilanları sonra geliyor. */
  assert.equal(sonuc.kayitlar.slice(0, SENIN_ICIN_ADET).filter((x) => x.companyName === 'Bosch').length, 2);
  assert.equal(SENIN_ICIN_ADET, 6);
  assert.equal(SENIN_ICIN_ADIMI, 6);
  /* İstenirse sınır hâlâ verilebiliyor. */
  assert.equal(seninIcinSec(liste, ogrenci(), { bugun, adet: 6 }).kayitlar.length, 6);
});

test('sirketBasinaYay: hiçbir kaydı atmıyor, tur içinde sıra korunuyor', () => {
  const k = [
    { id: 1, company_id: 'a' }, { id: 2, company_id: 'a' }, { id: 3, company_id: 'a' },
    { id: 4, company_id: 'b' }, { id: 5, company_id: 'a' }, { id: 6 },
  ];
  assert.deepEqual(sirketBasinaYay(k).map((x) => x.id), [1, 2, 4, 6, 3, 5]);
});

test('ilanlar sayfası: "Senin için" 6 ilan ve "Devamını gör"; liste 18 ilan, 18er açılıyor', () => {
  assert.equal(ANASAYFA_LISTE_KART, 18);
  assert.equal(ANASAYFA_LISTE_ADIMI, 18);
  assert.equal(ANASAYFA_ILK_KART, 6);
  const mv = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(mv, /gosterilenIlanlar\.length < Math\.max\(ANASAYFA_ILK_KART, listeSiniri\)/);
  assert.match(mv, /gosterilenIlanlar\.slice\(0, listeSiniri\)/);
  assert.match(mv, /seninIcin\.kayitlar\.slice\(0, seninIcinSiniri\)/);
  assert.match(mv, /Devamını gör/);
  assert.match(mv, /Senin için seçtiklerimiz/);
  assert.match(mv, /Yeni eklenenler/);
  /* Tek liste: şirket sınırı yok, katalog sırası (yeniden eskiye). */
  assert.match(mv, /const gosterilenIlanlar = filteredListings;/);
});

test('giriş yapan öğrencide "Senin için" yeni eklenenlerin üstünde, bilgisayarda yalnız ilk sayfada', () => {
  const mv = oku('src/components/MatchedInternshipsView.tsx');
  assert.ok(mv.indexOf('data-senin-icin') < mv.indexOf('data-yeni-eklenenler'));
  assert.match(mv, /\{seninIcin && \(!sayfali \|\| masaustuSayfa === 0\) && \(/);
  assert.match(mv, /gosterilenIlanlar\.slice\(0, ANASAYFA_LISTE_KART\)/);
});

test('uygunlukOlcer: "Senin İçin" ile aynı ölçü; eşleşmeyen kademe 3, süresi geçen null, yetersiz profil null', async () => {
  const { uygunlukOlcer: olcer, seninIcinSec: sec } = await import('../src/lib/senin-icin.mjs');
  const bugun = new Date('2026-12-22T09:00:00+03:00');
  assert.equal(olcer(null, bugun), null);
  assert.equal(olcer({ id: 'x' }, bugun), null);
  const ogrenci = { id: 'x', city: 'Ankara' };
  const ilanlar = [
    { id: '1', title: 'Stajyer', companyName: 'A', city: 'İzmir' },
    { id: '2', title: 'Stajyer', companyName: 'B', city: 'Ankara' },
    { id: '3', title: 'Stajyer', companyName: 'C', il: 'Ankara', applicationDeadline: '2026-12-01' },
  ];
  const olc = olcer(ogrenci, bugun);
  assert.equal(olc(ilanlar[0]).kademe, 3);
  assert.equal(olc(ilanlar[1]).kademe, 2);
  assert.equal(olc(ilanlar[2]), null);
  assert.deepEqual(sec(ilanlar, ogrenci, { enAz: 1, bugun }).kayitlar.map((x) => x.id), ['2', '1']);
});
