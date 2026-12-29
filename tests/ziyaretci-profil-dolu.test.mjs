import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KULUP_GORSELI_OLANLAR, kulupKucukGorselStili } from '../src/lib/kulup-kategorileri.mjs';

const oku = (yol) => readFileSync(new URL(`../src/${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const sayfa = oku('components/sosyal/SosyalProfilSayfasi.tsx');
const gorunum = oku('components/sosyal/SosyalProfilGorunumu.tsx');
const yan = oku('components/sosyal/ZiyaretciYanSutun.tsx');
const topluluk = oku('components/sosyal/ProfildeTopluluk.tsx');

test('ek kutular yalnız bakan öğrenciyken; şirket ve resmî hesap bakınca yok', () => {
  assert.match(sayfa, /kullaniciId && bakanKaydi && profil && !profil\.sirketId && !profil\.resmiMi/);
  assert.match(sayfa, /\{bakan && bakanKaydi && <BakaninUygunIlanlari /);
  assert.match(yan, /\{bakan && kulupBitti && <ProfilOnerileri /);
  assert.match(sayfa, /topluluktan=\{\s*bakan && paylasimSahibi === ziyaretciProfili\.profilId \?/);
  assert.match(oku('App.tsx'), /bakanKaydi=\{session\?\.role === 'student' \? student : null\}/);
});

test('Hakkında boşsa sağ sütunda çizilmiyor; sekmede kart kalıyor', () => {
  assert.match(yan, /\(!bakan \|\| profil\.sehir\) && <ProfilHakkinda/);
  /* Sekmedeki kopyaya `bakan` verilmiyor: kart duruyor, öneri isteği de atılmıyor. */
  assert.match(gorunum, /<ZiyaretciYanSutun profil=\{profil\} onNavigate=\{onNavigate\} hakkindaEki=/);
});

test('Topluluktan yalnız hazır ve gerçekten boş listede, Paylaşımlar sekmesinde', () => {
  assert.match(gorunum, /const bosVeTopluluk = sekme === 'liste' && paylasimDurumu === 'hazir' && paylasimlar\.length === 0 && Boolean\(topluluktan\);/);
  /* Telefonda kutunun hemen altında, geniş ekranda kişinin kartının DIŞINDA; ikisi birden değil. */
  assert.match(gorunum, /\{telefonda && topluluktan\}/);
  assert.match(gorunum, /\{!telefonda && bosVeTopluluk && <div/);
  assert.match(gorunum, /Henüz paylaşım yok\.<\/span>/);
  assert.match(gorunum, /Paylaşım yaptığında burada göreceksin\./);
  assert.doesNotMatch(gorunum, /[Gg]örebileceğin bir paylaşım/);
  assert.match(topluluk, /akisiGetir\(\{\s*kullaniciId,\s*limit: ADET,/);
  assert.match(topluluk, /const ADET = 3;/);
  assert.match(topluluk, /href="\/agim"/);
});

test('Cevapla, Topluluk kutusunu günün sorusuyla bir kez açıyor', () => {
  assert.match(topluluk, /bellegeYaz\(kullaniciId, SORU_CEVAPLA, true\);\s*onNavigate\('\/agim'\);/);
  assert.match(oku('components/sosyal/AgimSayfasi.tsx'), /bellektenSil\(SORU_CEVAPLA\);\s*setSoruIstegi\(/);
});

test('öneriler: bakılan kişi listeden çıkıyor, bellekteki liste varken yeniden sorulmuyor', () => {
  assert.match(oku('components/sosyal/MeslekiAlanParcalari.tsx'), /oneriKisileri\(veri\)\.filter\(\(k\) => k\.profilId !== gizliId\)/);
  assert.match(oku('components/sosyal/ProfilOnerileri.tsx'), /if \(bellekYeter\) return;/);
});

test('yükleme iskeleti hazır görünümün kabında; ad var/yok ayrımı taşımıyor', () => {
  /* Oturum, kendi satırı ve bakılan profil beklenirken AYNI iskelet. */
  assert.equal((sayfa.match(/return ziyaretciIskeleti\(\);/g) ?? []).length, 3);
  assert.match(sayfa, /solSutun=\{bakaninSolSutunu\}/);
  const iskelet = sayfa.slice(sayfa.indexOf('const ziyaretciIskeleti'), sayfa.indexOf('  if (!oturumHazir) {\n    /*'));
  assert.doesNotMatch(iskelet, /ziyaretciProfili|ziyaretciDurumu/);
  /* Hata da bitiş: kulüpler okunamazsa öneriler yine geliyor. */
  assert.match(yan, /\.finally\(\(\) => !iptal && setKulupBitti\(true\)\)/);
});

test('kulüp küçük resmi her kulüpte sağdaki yazısız kısma yaklaşıyor', () => {
  assert.match(oku('components/sosyal/ProfilYanParcalari.tsx'), /style=\{kulupKucukGorselStili\(k\.slug\)\}/);
  for (const slug of KULUP_GORSELI_OLANLAR) {
    const s = kulupKucukGorselStili(slug);
    assert.equal(s.objectPosition, '100% 50%', slug);
    assert.match(s.transform, /^scale\((1\.15|1\.6|2\.3)\)$/, slug);
  }
});
