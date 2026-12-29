import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  PROFİLİN TELEFON DÜZENİ (29 Aralık 2026, kullanıcı onaylı görsel).
  Yalnız 640 pikselin altı; kendi profilin ve başkasınınki aynı başlığı
  paylaşıyor. Geniş ekran eski düzeninde.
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
const ziyaretci = oku('sosyal/SosyalProfilGorunumu.tsx');
const secenek = oku('sosyal/PaylasimSecenekleri.tsx');

test('telefon başlığı yalnız sm altında; kendi profilin ve ziyaretçi AYNI bileşen', () => {
  assert.match(kart, /const telefonda = !useGenisEkran\(SM_SORGUSU\);/);
  assert.match(kart, /if \(telefonda\) \{\n\s*return \(/);
  assert.match(ziyaretci, /const telefonda = !useGenisEkran\(SM_SORGUSU\) && !sahibiMi;/);
  assert.match(ziyaretci, /\{telefonda \? \(\n\s*<header>\n\s*<ProfilTelefonBasligi/);
  assert.match(ziyaretci, /<ProfilYapiskanCubuk/);
});

test('marka bandı: beyaz zemin, sitenin yazılı logosu, dekoratif; kapak düğmesi yok', () => {
  assert.match(baslik, /import \{ Logo \} from '\.\/Logo';/);
  assert.match(baslik, /border-b border-gray-200 bg-white \$\{KAPAK_SINIFI\}/);
  assert.match(baslik, /<div ref=\{logoRef\} aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center [^"]*">\n\s*<Logo \/>/);
  /* Tam orta: görünen harfler ölçülüyor, sabit üst pay geri gelmesin. */
  assert.match(baslik, /useLayoutEffect\(\(\) => gorunenYaziyiOrtala\(logoRef\.current\), \[\]\)/);
  assert.doesNotMatch(baslik, /top-\[33%\]/);
  /* Arkadaki yazılar gerçek metin ama dekoratif; taşan kısım bantta kesiliyor. */
  assert.match(baslik, /aria-hidden\n\s*data-nosnippet\n\s*className="pointer-events-none absolute inset-0 select-none overflow-hidden /);
  assert.equal(baslik.match(/\{ kayma: -/g)?.length, 6);
  assert.match(baslik, /maskImage: LOGO_BOSLUGU, WebkitMaskImage: LOGO_BOSLUGU/);
  assert.doesNotMatch(baslik, /bg-blue-50" \/>|apak ekle|<img/);
  /* Logo iskelette yok (gelen sayfa şirket olabilir) ama bandın yeri var. */
  assert.match(baslik, /<MarkaBandi logosuz \/>/);
  assert.match(sayfa, /\{telefonda \? <ProfilTelefonIskeleti \/> : <ProfilIskeleti \/>\}/);
  assert.match(baslik, /aria-label="Ayarlar"/);
  assert.match(baslik, /min-h-11 min-w-11/);
});

test('ziyaretçinin telefon başlığında sahibe özel hiçbir şey yok, eylemler duruyor', () => {
  const dal = ziyaretci.slice(ziyaretci.indexOf('{telefonda ? ('), ziyaretci.indexOf('<header className="border-gray-200'));
  assert.ok(dal.length > 0);
  assert.doesNotMatch(dal, /Telefon(Ayar|Sahip|Kisayol)|onDuzenle|onCv|arayis|onGorunurluk/);
  assert.match(dal, /\{eylemHucreleri\}/);
  assert.match(dal, /\{engelMenusu\}/);
  /* Başlıkta yeri olmayan bilgi kaybolmuyor, "Hakkında"ya iniyor. */
  assert.match(ziyaretci, /hakkindaEki=\{hakkindaEki\}/);
  /* Rozet yalnız oturumlu bakana soruluyor ve "Hakkında" ikinci kez sormuyor. */
  assert.match(ziyaretci, /const rozetSorulacak = telefonda && Boolean\(bakanId\);/);
  assert.match(oku('sosyal/ZiyaretciYanSutun.tsx'), /if \(!rozetHazir\) kurucuRozetleriGetir\(profil\.profilId\)/);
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
  assert.match(akis, /oneCikar=\{onOneCikar && telefonda \? /);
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
  assert.match(sayfa, /onClick=\{yaziKutusunuAc\} className=\{CUBUK_DUGMESI\}/);
});
