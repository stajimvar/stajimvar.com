/**
 * Topluluk kaynak denetimi (mobil B6-5). Düz JS: tip denetimine Node
 * tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: yorum (comment) eylemi yok (web'de de yok); paylaşım
 * görseli imzalı adresle açılmıyor; Hermes'te garantisi olmayan
 * crypto.randomUUID / URLSearchParams / Intl.DisplayNames yok; yeni görsel
 * paketi (expo-image-picker / image-manipulator) yok; `posts` tablosuna
 * istemciden yazma yok (yalnız RPC); yatay çip satırı yok (kullanıcı kuralı).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar gerekçe anlatırken yasak sözcükleri anabiliyor; denetim koda bakar. */
const kod = (yol) => oku(yol).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const DOSYALAR = [
  'src/veri/topluluk.ts',
  'src/veri/gorsel-temizle.ts',
  'src/bilesenler/PaylasimKarti.tsx',
  'src/bilesenler/PaylasimEylemleri.tsx',
  'app/(sekmeler)/topluluk.tsx',
  'app/paylasim/[id].tsx',
  'app/paylasim-olustur.tsx',
  'app/engellediklerim.tsx',
  'app/kaydedilen-paylasimlar.tsx',
];

test.each(DOSYALAR)('%s: yorum eylemi, imzalı adres, crypto, yasak paket, yatay kaydırma yok', (yol) => {
  const k = kod(yol);
  expect([yol, /comment|yorum/i.test(k)]).toEqual([yol, false]);
  expect([yol, /createSignedUrl|getPublicUrl/.test(k)]).toEqual([yol, false]);
  expect([yol, /crypto|URLSearchParams|DisplayNames/.test(k)]).toEqual([yol, false]);
  expect([yol, /expo-image-picker|expo-image-manipulator|ImagePicker|ImageManipulator/.test(k)]).toEqual([yol, false]);
  /* `horizontal` özelliği (yatay ScrollView/FlatList); 'ellipsis-horizontal' simge adı sayılmaz. */
  expect([yol, /(^|[\s{(])horizontal\b(?!-)/m.test(k)]).toEqual([yol, false]);
  expect([yol, /console\./.test(k)]).toEqual([yol, false]);
});

test('posts / post_media tablosuna istemciden yazma yok; paylaşım yalnız RPC ile', () => {
  for (const yol of DOSYALAR) {
    const k = kod(yol);
    for (const m of k.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)([\s\S]{0,300})/g)) {
      if (['posts', 'post_media'].includes(m[1])) {
        expect([yol, m[1], /\.(insert|update|delete|upsert)\(/.test(m[2])]).toEqual([yol, m[1], false]);
      }
    }
  }
  const k = kod('src/veri/topluluk.ts');
  const rpcler = [...new Set([...k.matchAll(/\.rpc\(\s*'([a-z_]+)'/g)].map((m) => m[1]))].sort();
  expect(rpcler).toEqual(
    [
      'akis_paylasimlari',
      'engellediklerim',
      'paylasim_begeni_sayisi',
      'sosyal_paylasim_baslat',
      'sosyal_paylasim_iptal',
      'sosyal_paylasim_tamamla',
      'sosyal_topluluga_katil',
      'sosyal_topluluklar',
      'sosyal_topluluktan_ayril',
    ].sort(),
  );
  /* Yazılan tablolar yalnız web'in yazdıkları. */
  const yazilan = new Set();
  for (const m of k.matchAll(/\.from\(\s*'([a-z_]+)'\s*\)([\s\S]{0,120})/g)) {
    if (/\.(insert|update|delete|upsert)\(/.test(m[2])) yazilan.add(m[1]);
  }
  expect([...yazilan].sort()).toEqual(['blocks', 'post_likes', 'post_saves', 'reports', 'sosyal_resmi_sessiz'].sort());
});

test('paylaşım görseli oturumla iniyor (download → FileReader), kova adı tek yerde', () => {
  const k = kod('src/veri/topluluk.ts');
  expect(k).toMatch(/\.download\(yol\)/);
  expect(k).toMatch(/readAsDataURL/);
  expect(k).toMatch(/SOSYAL_PAYLASIM_KOVASI = 'sosyal-paylasim'/);
});

test('paylaşım akışı yüklemeden önce konum bilgisini temizliyor; 5 MB denetimi temizlenmiş baytta', () => {
  const k = kod('src/veri/topluluk.ts');
  const govde = k.slice(k.indexOf('export async function paylasimOlustur'));
  const okuma = govde.indexOf('await baytOku(');
  const temizle = govde.indexOf('konumBilgisiniTemizle(');
  const sinir = govde.indexOf('temiz.byteLength > KOVA_SINIRI');
  const yukle = govde.indexOf('.upload(yol, govde');
  expect([okuma, temizle, sinir, yukle].every((x) => x > -1)).toBe(true);
  expect(okuma < temizle && temizle < sinir && sinir < yukle).toBe(true);
  expect(govde).toMatch(/Bu fotoğraf işlenemedi, başka bir fotoğraf seç\./);
  expect(kod('src/veri/gorsel-temizle.ts')).not.toMatch(/^import /m);
});

test('seçici yalnız mevcut expo-document-picker; üç görsel türü ve çoklu seçim', () => {
  const k = kod('app/paylasim-olustur.tsx');
  expect(k).toMatch(/from 'expo-document-picker'/);
  expect(k).toMatch(/getDocumentAsync\(\{ type: \[\.\.\.IZIN_VERILEN_TURLER\], multiple: true/);
  expect(kod('src/veri/topluluk.ts')).toMatch(/IZIN_VERILEN_TURLER = \['image\/jpeg', 'image\/png', 'image\/webp'\]/);
  const paket = JSON.parse(oku('package.json'));
  const bagimliliklar = Object.keys({ ...paket.dependencies, ...paket.devDependencies });
  expect(bagimliliklar).not.toContain('expo-image-picker');
  expect(bagimliliklar).not.toContain('expo-image-manipulator');
});

test('Topluluk sekmesi tek parça seçici kullanıyor; ⋯ yalnız başkasının paylaşımında', () => {
  expect(kod('app/(sekmeler)/topluluk.tsx')).toMatch(/<KapsamSecici<Bolum>/);
  expect(kod('src/bilesenler/PaylasimKarti.tsx')).toMatch(/\{!benimMi \? \(/);
  expect(kod('app/(sekmeler)/topluluk.tsx')).toMatch(/benimMi=\{item\.yazarId === kullaniciId\}/);
});

test('⋯ menüsü seçenekleri paylasimMenusu fonksiyonundan: engel ve sessize al koşullu çiziliyor', () => {
  const k = kod('src/bilesenler/PaylasimEylemleri.tsx');
  expect(k).toMatch(/paylasimMenusu\(menu\)/);
  expect(k).toMatch(/secenekler\.includes\('engelle'\) \? \(/);
  expect(k).toMatch(/secenekler\.includes\('sessiz'\) \? \(/);
  expect(kod('app/(sekmeler)/topluluk.tsx')).toMatch(/onSessizeAlindi: \(\) => \{\s*setSessiz\(true\);\s*setListe\(\(l\) => l\.filter\(\(p\) => !p\.resmiMi\)\)/);
  expect(kod('app/paylasim/[id].tsx')).toMatch(/onSessizeAlindi/);
});

/*
  Profil v2: başlık "Kaydedilen Gönderiler" oldu (görseldeki büyük harf); hedef aynı.
  Profil v3: iki bağlantı Profil'den Hesap ve Ayarlar'a taşındı —
  Engellediklerim doğrudan orada, Kaydedilen Gönderiler "Kaydedilenler"
  ara ekranında. Hedefler aynı; kaybolmadıkları burada denetleniyor.
*/
test('Hesap ve Ayarlar\'dan Kaydedilen Gönderiler ve Engellediklerim bağlantısı', () => {
  const ayarlar = oku('app/hesap-ayarlar.tsx');
  expect(ayarlar).toMatch(/metin="Kaydedilenler" hedef="\/kaydedilenler-menu"/);
  expect(oku('app/kaydedilenler-menu.tsx')).toMatch(/metin="Kaydedilen Gönderiler" hedef="\/kaydedilen-paylasimlar"/);
  expect(ayarlar).toMatch(/metin="Engellediklerim" hedef="\/engellediklerim"/);
});

test('bildirimden paylaşım ayrıntısına ve Topluluk sekmesine gidiliyor', () => {
  const k = oku('app/bildirimler.tsx');
  expect(k).toMatch(/router\.push\(\{ pathname: '\/paylasim\/\[id\]', params: \{ id: hedef\.id \} \}\)/);
  expect(k).toMatch(/router\.navigate\('\/topluluk'\)/);
});

/* Y6: ekran dışındaki kart görsel indirmez; akış görsel ve beğeni toplamını görünürlükle ister. */
test('akış: etkin değilken indirme başlamaz; görünürlük bağlı', () => {
  const kart = kod('src/bilesenler/PaylasimKarti.tsx');
  const etkinSiniri = kart.indexOf('if (!etkin) return;');
  expect(etkinSiniri).toBeGreaterThan(0);
  expect(kart.indexOf('gorselIndir(gorsel.storageYolu)')).toBeGreaterThan(etkinSiniri);
  const akis = kod('app/(sekmeler)/topluluk.tsx');
  expect(akis).toMatch(/onViewableItemsChanged=\{gorunurlukDegisti\}/);
  expect(akis).toMatch(/useEtkilesim\(kullaniciId, \{ sayilarGorunurlukle: true \}\)/);
  expect(akis).toMatch(/gorselEtkin=\{istenebilir\.has\(item\.id\)\}/);
});
