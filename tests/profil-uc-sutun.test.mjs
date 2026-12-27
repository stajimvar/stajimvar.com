import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { disaridanGorunenler } from '../src/lib/disaridan-gorunum.mjs';

/* Kendi profilin üç sütunlu masaüstü hâli ve "Başkası gibi gör" (28 Aralık 2026). */

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const kod = (p) => oku(p).replace(/\/\*[\s\S]*?\*\//g, ' ');
const cv = kod('src/components/StudentProfileView.tsx');
const kart = kod('src/components/ProfilBasligi.tsx');
const parcalar = kod('src/components/sosyal/ProfilYanParcalari.tsx');
const disaridan = kod('src/components/sosyal/DisaridanProfil.tsx');

const p = (id, kitle, ek = {}) => ({ id, kitle, ...ek });
const idler = (l) => l.map((x) => x.id);

test('dışarıdan görünüm: bağlantılara açık paylaşım kimseye, alan paylaşımı yalnız alandakine', () => {
  const l = [p('b', 'baglantilarim'), p('a', 'alan-toplulugum'), p('r', 'resmi'), p('ars', 'alan-toplulugum', { arsivAni: '2026-12-01' }), p('?', 'yeni-kitle')];
  assert.deepEqual(idler(disaridanGorunenler(l, 'alan')), ['a']);
  assert.deepEqual(idler(disaridanGorunenler(l, 'diger')), []);
  assert.deepEqual(idler(disaridanGorunenler(l, 'diger', { resmiMi: true })), ['r']);
  assert.deepEqual(disaridanGorunenler(null, 'alan'), []);
});

test('süzgeç sunucudaki kuralla aynı kitleleri tanıyor', () => {
  const goc = oku('supabase/migrations/20270317010000_sikayet_moderasyonu.sql');
  assert.match(goc, /p\.kitle = 'baglantilarim'\s+and sosyal_gizli\.baglanti_var/);
  assert.match(goc, /p\.kitle = 'alan-toplulugum' and sosyal_gizli\.ayni_mesleki_alanda/);
});

test('dışarıdan görünüm ziyaretçi bileşenini kullanıyor; sahibin sayısı ve düğmeleri yok', () => {
  assert.match(disaridan, /<SosyalProfilGorunumu/);
  assert.match(disaridan, /sahibiMi=\{false\}/);
  assert.match(disaridan, /paylasimlar=\{gorunenler\}/);
  assert.match(disaridan, /paylasim: gorunenler\.length/);
  assert.doesNotMatch(disaridan, /bakanId|onMesaj|ProfilCvKarti|ProfilKulupleri/);
  /* Gizli profil çizilmiyor; geri dönüş her durumda ekranda. */
  assert.match(disaridan, /else if \(gizliMi\) \{\s*govde = \(\s*<div[^>]*>\s*<h1[^>]*>Bu profil şu anda görüntülenemiyor/);
  assert.match(disaridan, /onClick=\{onKapat\}[\s\S]*?Profilime dön/);
});

test('karttan kalkan iki işlev aynı ekranda duruyor: Ayarlar solda, özgeçmiş sağda', () => {
  assert.match(cv, /onAyarlar=\{\(\) => window\.dispatchEvent\(new Event\('stajimvar:profil-menusu'\)\)\}/);
  assert.match(kart, /addEventListener\('stajimvar:profil-menusu', ac\)/);
  assert.match(cv, /<ProfilCvKarti[\s\S]*?onIndir=\{\s*onOpenCv\s*\? \(\) => \{\s*if \(eksikler\.length > 0\) setCvUyarisi\(true\);\s*else onOpenCv\(\);/);
  assert.match(kart, /\{!genisDuzen && \(\s*<div className=\{`\$\{ZIYARETCI_EYLEMLERI\}/);
  /* Satır gelmediyse sol menü yok; kart eski düzende kalıyor, Ayarlar kaybolmuyor. */
  assert.match(cv, /const ucSutun = solAcik && sosyalPortfolyoSatiri !== null;/);
});

test('sol menü: kendi profilinde kimlik ve Paylaşımlar yok, başkasınınkinde duruyor', () => {
  const kendi = cv.slice(cv.indexOf('<ProfilMenusu'), cv.indexOf('/>', cv.indexOf('<ProfilMenusu')));
  assert.doesNotMatch(kendi, /avatarYolu|onPaylasimlar=/);
  assert.match(kendi, /onBaskasiGibi=\{disaridanAc\}/);
  const sayfa = kod('src/components/sosyal/SosyalProfilSayfasi.tsx');
  const baskasi = sayfa.slice(sayfa.indexOf('<ProfilMenusu'), sayfa.indexOf('/>', sayfa.indexOf('<ProfilMenusu')));
  assert.match(baskasi, /avatarYolu=/);
  assert.match(baskasi, /onPaylasimlar=/);
  assert.doesNotMatch(baskasi, /onBaskasiGibi/);
  assert.match(parcalar, /onBaskasiGibi \? \[\{ etiket: 'Başkası gibi gör'/);
});

test('uygun ilanlar: ortak kural, App kataloğu, eşleşmeyen ilan yok; öneriler boşsa kutu yok', () => {
  const ilanlar = kod('src/components/sosyal/ProfilUygunIlanlar.tsx');
  assert.match(ilanlar, /seninIcinSec\(ilanlar, ogrenci, \{ adet: ADET \}\)/);
  assert.match(ilanlar, /const ADET = 3;/);
  assert.match(ilanlar, /kademe \?\? 3\) < 3/);
  assert.match(ilanlar, /if \(secilenler\.length === 0\) return null;/);
  assert.doesNotMatch(ilanlar, /supabase|fetch|lib\/queries/);
  assert.match(kod('src/components/sosyal/MeslekiAlanParcalari.tsx'), /if \(profilde && kisiler\.length === 0\) return null;/);
});
