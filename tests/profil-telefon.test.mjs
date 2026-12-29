import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  KENDİ PROFİLİN TELEFON DÜZENİ (29 Aralık 2026, kullanıcı onaylı görsel).
  Yalnız 640 pikselin altı; geniş ekran ve ziyaretçi eski düzeninde.
*/
const oku = (y) => readFileSync(new URL(`../src/components/${y}`, import.meta.url), 'utf8');
const baslik = oku('ProfilTelefonBasligi.tsx');
const kart = oku('ProfilBasligi.tsx');
const arayis = oku('ArayisKartlari.tsx');
const cubuk = oku('sosyal/ProfilYapiskanCubuk.tsx');
const ust = oku('Header.tsx');
const sayfa = oku('sosyal/SosyalProfilSayfasi.tsx');
const gorunum = oku('StudentProfileView.tsx');
const akis = oku('sosyal/AkisKarti.tsx');
const secenek = oku('sosyal/PaylasimSecenekleri.tsx');

test('telefon başlığı yalnız sm altında ve yalnız sahibin kartında', () => {
  assert.match(kart, /const telefonda = !useGenisEkran\(SM_SORGUSU\);/);
  assert.match(kart, /if \(telefonda\) \{\n\s*return \(/);
  assert.doesNotMatch(oku('sosyal/SosyalProfilGorunumu.tsx'), /ProfilTelefonBasligi|ProfilYapiskanCubuk/);
});

test('kapak: yokken düz zemin ve "Kapak ekle", varken adlı düğme; satır okunmadan düğme yok', () => {
  assert.match(baslik, /kapakYolu === null \? \(\n\s*<div aria-hidden className="aspect-\[3\/1\] w-full bg-blue-50" \/>/);
  assert.match(baslik, /onKapak && kapakYolu !== undefined &&/);
  assert.match(baslik, /Kapak ekle/);
  assert.match(baslik, /aria-label="Kapağı değiştir"/);
  assert.match(baslik, /aria-label="Ayarlar"/);
  assert.match(baslik, /min-h-11 min-w-11/);
});

test('üç karo var olan eylemler; eylemi olmayan karo çizilmiyor, takipçi yok', () => {
  for (const [ad, eylem] of [['Başvurularım', 'onBasvurular'], ['Kaydettiklerim', 'onKaydettiklerim'], ['Başkası gibi gör', 'onBaskasiGibi']]) {
    assert.match(baslik, new RegExp(`etiket: '${ad}', ikon: \\w+, eylem: ${eylem}`));
  }
  assert.match(baslik, /\.filter\(\(k\) => k\.eylem\)/);
  assert.doesNotMatch(baslik, /takipçi/i);
});

test('arayış kartı: rızanın özü her durumda görünür, yazma yolu aynı anahtarlar', () => {
  const k = arayis.slice(arayis.indexOf('const telefonKarti = ('), arayis.indexOf('{ayrintiAcik && anahtarlar}'));
  assert.match(k, /aria-expanded=\{ayrintiAcik\}/);
  assert.match(k, /StajımVar’ın doğruladığı şirketler seni ilgili listede görür ve sana mesaj atabilir\./);
  assert.match(k, /Şirketler şu an seni listede görmüyor\. Açarsan yalnız/);
  assert.equal((arayis.match(/<KucukAnahtar /g) ?? []).length, 2, 'anahtarların ikinci kopyası yok');
});

test('yapışkan çubuk: akışta yeri yok, kapalıyken odak almıyor, site başlığıyla tek karar', () => {
  assert.match(cubuk, /createPortal\(/);
  assert.match(cubuk, /inert=\{!acik\}/);
  assert.match(cubuk, /fixed inset-x-0 top-0 z-30/);
  assert.match(cubuk, /safe-area-inset-top/);
  assert.match(cubuk, /motion-reduce:transition-none/);
  assert.match(cubuk, /translateY\(var\(--site-basligi, 0px\)\)/);
  assert.match(ust, /const baslikGizli = profilCubugu && !altMenuGorunur && !aramaAcik;/);
  assert.match(ust, /inert=\{baslikGizli\}/);
  assert.match(sayfa, /\{telefonda && \(\n\s*<ProfilYapiskanCubuk/);
});

test('"Öne çıkar" telefonda ⋯ menüsünde; durum etiketi kartta kalıyor', () => {
  assert.match(akis, /\{onOneCikar && telefonda && \(\n\s*<PaylasimSecenekleri/);
  assert.match(akis, /onOneCikar && !oneCikan && !telefonda/);
  assert.match(akis, /Öne çıkan paylaşım/);
  assert.match(secenek, /aria-haspopup="menu"/);
  assert.match(secenek, /olay\.key !== 'Escape'/);
  assert.match(secenek, /addEventListener\('mousedown', disari\)/);
});

test('fotoğraf telefonda kartın kenarına yaslı ve dokununca tamamı açılıyor', () => {
  assert.match(akis, /const telefonda = telefonKarti && !yazili && !genisEkran;/);
  assert.match(akis, /if \(yazili \|\| telefonda\) \{/);
  assert.doesNotMatch(akis, /tk\('max-lg:mx-3\.5 max-lg:mt-1/);
});

test('sayfa sonu: ilanlar ve en çok üç kulüp, aynı veriyle; kulüpler Hakkında’da tekrar etmiyor', () => {
  const son = gorunum.slice(gorunum.indexOf('const sayfaSonu ='), gorunum.indexOf('if (duzenleme) {', gorunum.indexOf('const sayfaSonu =')));
  assert.match(son, /<ProfilUygunIlanlar ogrenci=\{student\} ilanlar=\{katalogIlanlari\}/);
  assert.match(son, /baslik="Kulüplerin"\n\s*enCok=\{3\}/);
  assert.match(gorunum, /\{!telefonda && \(\n\s*<ProfilKulupleri/);
  assert.match(gorunum, /max-sm:-mb-8 max-sm:pb-0/);
  assert.match(sayfa, /sayfaSonu && paylasimDurumu !== 'yukleniyor'/);
});

test('"+ Paylaş" yazı kutusunu dokunuşun içinde açıp odaklıyor; paylaşım kapalıysa açıklamaya gidiyor', () => {
  const ac = sayfa.slice(sayfa.indexOf('const yaziKutusunuAc = '), sayfa.indexOf('const sekmeler = ('));
  assert.match(ac, /flushSync\(\(\) => setProfilSekmesi\('liste'\)\);/);
  assert.match(ac, /engelRef\.current \?\? metin/);
  assert.match(ac, /hedef\.focus\(\{ preventScroll: true \}\);/);
  /* iOS klavyesi: odak bir sonraki kareye ya da zamanlayıcıya bırakılmıyor. */
  assert.doesNotMatch(ac, /requestAnimationFrame|setTimeout|await /);
  assert.match(sayfa, /onPaylas=\{yaziKutusunuAc\}/);
});
