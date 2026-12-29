/**
 * Topluluk kaynak denetimi (mobil B6-5). Düz JS: tip denetimine Node
 * tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: paylaşım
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
  'src/veri/gorsel-denetimi.ts',
  'src/bilesenler/GorselKontrol.tsx',
  'src/bilesenler/PaylasimKarti.tsx',
  'src/bilesenler/PaylasimEylemleri.tsx',
  'src/bilesenler/Yorumlar.tsx',
  'src/bilesenler/KisiEylemleri.tsx',
  'src/bilesenler/KisiHakkinda.tsx',
  'src/veri/yorum.ts',
  'src/veri/baglanti.ts',
  'src/bilesenler/YaziPaylasimKutusu.tsx',
  'app/(sekmeler)/topluluk.tsx',
  'app/topluluklar.tsx',
  'app/kulup/[slug].tsx',
  'src/bilesenler/KulupParcalari.tsx',
  'src/bilesenler/AlanaAc.tsx',
  'app/paylasim/[id].tsx',
  'app/paylasim-olustur.tsx',
  'app/engellediklerim.tsx',
  'app/kaydedilen-paylasimlar.tsx',
];

test.each(DOSYALAR)('%s: imzalı adres, crypto, yasak paket, yatay kaydırma yok', (yol) => {
  const k = kod(yol);
  expect([yol, /createSignedUrl|getPublicUrl/.test(k)]).toEqual([yol, false]);
  expect([yol, /crypto|URLSearchParams|DisplayNames/.test(k)]).toEqual([yol, false]);
  expect([yol, /expo-image-picker|expo-image-manipulator|ImagePicker|ImageManipulator/.test(k)]).toEqual([yol, false]);
  /* `horizontal` özelliği (yatay ScrollView/FlatList); 'ellipsis-horizontal' simge adı sayılmaz. */
  expect([yol, /(^|[\s{(])horizontal\b(?!-)/m.test(k)]).toEqual([yol, false]);
  expect([yol, /console\./.test(k)]).toEqual([yol, false]);
});

/*
  Kullanıcı kuralı: yatay kaydırma yok; TEK istisna Topluluk'taki kişi
  kartları (25 Aralık 2026). Bütün ekran ve bileşenlerde aranıyor.
*/
test('yana kaydırılan tek liste kişi önerileri', () => {
  const { readdirSync } = require('fs');
  const gez = (d) =>
    readdirSync(join(__dirname, '..', d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? gez(`${d}/${x.name}`) : /\.tsx$/.test(x.name) ? [`${d}/${x.name}`] : []));
  const yatay = [...gez('app'), ...gez('src/bilesenler')].filter((y) => /(^|[\s{(])horizontal\b(?!-)/m.test(kod(y)));
  /* Pano: ana sayfanın sayfa sayfa dönen görseli (1. parça), liste değil. */
  expect(yatay.sort()).toEqual(['src/bilesenler/OneriSeridi.tsx', 'src/bilesenler/anasayfa/Pano.tsx']);
});

test('tür listesi web ile aynı', () => {
  const al = (m) => /PAYLASIM_TURLERI = \[([\s\S]*?)\]/.exec(m)[1].replace(/\s+/g, ' ').trim();
  expect(al(oku('src/veri/topluluk.ts'))).toBe(al(readFileSync(join(__dirname, '..', '..', 'src/lib/queries/sosyal.ts'), 'utf8')));
});

/*
  Üç istisna, üçü de web'in yolu: kendi taslağının tür etiketi (sütun izni
  20270320010000) ve eski "bağlantılarım" paylaşımını sahibinin açması,
  kendi kulüp gönderisini kaldırma (arşivleme).
*/
const IZINLI_YAZMALAR = [/update\(\{ tur \}\)\.eq\('id', postId\)/, /\.update\(\{ kitle: 'profil' \}\)\s*\.eq\('id', postId\)\s*\.eq\('kitle', 'baglantilarim'\)/, /\.update\(\{ archived_at: new Date\(\)\.toISOString\(\) \}\)\s*\.eq\('id', postId\)\s*\.is\('archived_at', null\)/];
test('posts / post_media tablosuna istemciden yazma yok (üç izinli güncelleme dışında); paylaşım yalnız RPC ile', () => {
  for (const yol of DOSYALAR) {
    const k = kod(yol);
    for (const m of k.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)([\s\S]{0,300})/g)) {
      if (['posts', 'post_media'].includes(m[1])) {
        expect([yol, m[1], /\.(insert|update|delete|upsert)\(/.test(IZINLI_YAZMALAR.reduce((x, izin) => x.replace(izin, ''), m[2]))]).toEqual([yol, m[1], false]);
      }
    }
  }
  const k = kod('src/veri/topluluk.ts');
  const rpcler = [...new Set([...k.matchAll(/\.rpc\(\s*'([a-z_]+)'/g)].map((m) => m[1]))].sort();
  expect(rpcler).toEqual(
    [
      'akis_paylasimlari',
      'engellediklerim',
      'kurucu_durumum',
      'paylasim_begeni_sayisi',
      'sosyal_kulup_paylasimi_baslat',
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
  expect([...yazilan].sort()).toEqual(['blocks', 'post_likes', 'post_saves', 'posts', 'reports', 'sosyal_resmi_sessiz'].sort());
});

test('paylaşım görseli oturumla iniyor (download → FileReader), kova adı tek yerde', () => {
  const k = kod('src/veri/topluluk.ts');
  expect(k).toMatch(/\.download\(yol\)/);
  expect(k).toMatch(/readAsDataURL/);
  expect(k).toMatch(/SOSYAL_PAYLASIM_KOVASI = 'sosyal-paylasim'/);
});

test('paylaşım akışı yüklemeden önce konum bilgisini temizliyor; 5 MB denetimi temizlenmiş baytta', () => {
  const k = kod('src/veri/topluluk.ts');
  /* Okuma, temizlik ve sınır tek yardımcıda; denetim de yükleme de onun döndürdüğü baytı kullanıyor. */
  const olustur = k.slice(k.indexOf('export async function paylasimOlustur'), k.indexOf('async function turYaz'));
  expect(olustur).not.toMatch(/await baytOku\(/);
  expect(olustur.indexOf('const temiz = await fotografiHazirla(')).toBeGreaterThan(-1);
  const govde = k.slice(k.indexOf('async function fotografiHazirla'), k.indexOf('async function gorselleriDenetle')) + olustur;
  const okuma = govde.indexOf('await baytOku(');
  const temizle = govde.indexOf('konumBilgisiniTemizle(');
  const sinir = govde.indexOf('temiz.byteLength > KOVA_SINIRI');
  const yukle = govde.indexOf('.upload(yol, govde');
  expect([okuma, temizle, sinir, yukle].every((x) => x > -1)).toBe(true);
  expect(okuma < temizle && temizle < sinir && sinir < yukle).toBe(true);
  expect(govde).toMatch(/Bu fotoğraf işlenemedi, başka bir fotoğraf seç\./);
  expect(kod('src/veri/gorsel-temizle.ts')).not.toMatch(/^import /m);
});

/* Uygunsuz görsel süzgeci: denetim taslaktan önce, ekran denetleyiciyi hep veriyor, başka ekranda WebView yok. */
test('görsel denetimi: baslat\'tan önce; WebView yalnız paylaşım ekranında ve en az yetkiyle', () => {
  const k = kod('src/veri/topluluk.ts');
  const olustur = k.slice(k.indexOf('export async function paylasimOlustur'));
  const denetim = olustur.indexOf('await gorselleriDenetle(');
  expect(denetim).toBeGreaterThan(-1);
  expect(denetim).toBeLessThan(olustur.indexOf('await taslakAc('));
  const ekran = kod('app/paylasim-olustur.tsx');
  expect(ekran).toMatch(/denetle: async \(bayt, mime\) => kontrol\.current\?\.denetle\(bayt, mime\) \?\? 'calismadi'/);
  expect(ekran).toMatch(/<GorselKontrol ref=\{kontrol\} \/>/);

  const { readdirSync } = require('fs');
  const gez = (d) =>
    readdirSync(join(__dirname, '..', d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? gez(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []));
  const dosyalar = [...gez('app'), ...gez('src')];
  expect(dosyalar.filter((y) => /react-native-webview/.test(kod(y)))).toEqual(['src/bilesenler/GorselKontrol.tsx']);
  expect(dosyalar.filter((y) => /<GorselKontrol\b/.test(kod(y)))).toEqual(['app/paylasim-olustur.tsx']);

  const w = kod('src/bilesenler/GorselKontrol.tsx');
  for (const x of [
    /originWhitelist=\{\[kontrolKokeni\(\)\]\}/,
    /onShouldStartLoadWithRequest=\{\(istek\) => gezinmeSerbestMi\(istek\.url\)\}/,
    /onRenderProcessGone=/,
    /allowFileAccess=\{false\}/,
    /thirdPartyCookiesEnabled=\{false\}/,
    /domStorageEnabled=\{false\}/,
    /onHttpError=\{dustu\}/,
  ]) expect(w).toMatch(x);
  /* Gizli kip uygulamanın bütün WebView çerezlerini siliyor; önbellek kapanırsa model her açılışta yeniden iner. */
  expect(w).not.toMatch(/incognito|cacheEnabled/);
  /* Oturum ya da kullanıcı bilgisi WebView'e yaklaşmıyor. */
  expect(w + kod('src/veri/gorsel-denetimi.ts')).not.toMatch(/supabase|token|oturum|kullaniciId|headers/i);
  /* Geliştirme adresi yalnız __DEV__ dalında: yayın derlemesinde dal siliniyor. */
  expect(kod('src/veri/gorsel-denetimi.ts')).toMatch(/__DEV__ \? gelistirmeAdresi\(process\.env\.EXPO_PUBLIC_GORSEL_KONTROL_ADRESI\) : CANLI_ADRES/);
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

/* Kullanıcı kararı (28 Aralık 2026): kitle seçimi yok; profil paylaşımı hep 'profil', kulüpten açılan yalnız o kulübe. */
test('paylaşım oluşturma: tür isteğe bağlı ve şirkette yok; kitle seçtirilmiyor', () => {
  const k = kod('app/paylasim-olustur.tsx');
  expect(k).toMatch(/PAYLASIM_TURLERI\.map/);
  expect(k).toMatch(/tur: sabit \? null : tur,/);
  expect(k).toMatch(/kitle: sabit \?\? 'profil',\s*kulupId,/);
  const kutu = kod('src/bilesenler/YaziPaylasimKutusu.tsx');
  expect(kutu).toMatch(/yaziPaylas\(\{ istemciAnahtari: anahtar\.current, metin, kitle: 'profil', kulupId,/);
  for (const m of [k, kutu]) {
    expect(m).not.toMatch(/Kimler görebilir|alan-toplulugum|baglantilarim|setKitle/);
  }
  /* 29 Aralık 2026: şirketler yalnız fotoğrafı görüyor; cümle web'le aynı, ayrı izin sorusu yok. */
  expect(k).toMatch(/kulupId \? KULUP_GORUNURLUK_NOTU : `\$\{PROFIL_GORUNURLUK_NOTU\} \$\{FOTOGRAF_SIRKET_NOTU\}`/);
  expect(kutu).toMatch(/kulupId \? KULUP_GORUNURLUK_NOTU : YAZI_GORUNURLUK_NOTU/);
  const basvur = kod('app/basvur/[id].tsx');
  expect(basvur).not.toMatch(/paylasimIzni/i);
  expect(basvur).toContain('Profilindeki fotoğraflı paylaşımların bu şirkete görünür. Yazdıkların görünmez.');
});

test('Topluluk: hızlı paylaşım, tür süzgeci, kulüpler yolu; ⋯ yalnız başkasının paylaşımında', () => {
  const t = kod('app/(sekmeler)/topluluk.tsx');
  expect(t.indexOf('<YaziPaylasimKutusu')).toBeLessThan(t.indexOf('<TurSuzgeci secili'));
  expect(t).toMatch(/router\.push\('\/topluluklar'\)/);
  expect(kod('src/bilesenler/PaylasimKarti.tsx')).toMatch(/\{!benimMi \|\| kulupte \? \(/);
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

/* Kullanıcı kararı: kulüpte üye sayısı yok. Kurallar web'in metni; Ayrıl uygulamada kaybolmadı. */
test('kulüpler: üye sayısı yok, kurallar web ile aynı, iki bölüm, katılma yalnız kural onayından', () => {
  const k = kod('app/topluluklar.tsx');
  const ekran = kod('app/kulup/[slug].tsx');
  const parca = kod('src/bilesenler/KulupParcalari.tsx');
  for (const m of [k, ekran, parca]) expect(m).not.toMatch(/uyeSayisi|\} üye|uyeler\.length|uyeler\?\.length/);
  expect(k).toMatch(/kulupBolumleri\(gorunen\)/);
  /* Katılma isteği tek yerde, işaretsiz açılan kutunun arkasında. */
  for (const m of [k, ekran]) {
    expect(m).not.toMatch(/toplulugaKatil/);
    expect(m).toMatch(/useKulubeKatil\(/);
  }
  expect(parca).toMatch(/useState\(false\);\s*const \{ bottom \}/);
  expect(parca).toMatch(/disabled=\{!kabul \|\| islemde\}/);
  expect(ekran).toMatch(/topluluktanAyril\(kulup\.sektorId\)/);
  const web = readFileSync(join(__dirname, '..', '..', 'src/components/sosyal/TopluluklarSayfasi.tsx'), 'utf8');
  const kurallar = [...k.slice(k.indexOf('const KURALLAR'), k.indexOf('];', k.indexOf('const KURALLAR'))).matchAll(/'([^']+)'/g)].map((m) => m[1]);
  expect(kurallar).toHaveLength(6);
  for (const x of kurallar) expect(web).toContain(x);
});

/* Üye olmayanda gönderi ve üye isteği ATILMAZ: iki okuma da yalnız üyede bağlanan bileşende. */
test('kulüp ekranı: üye olmayan yalnız tanıtım; metinler web ile aynı', () => {
  const k = kod('app/kulup/[slug].tsx');
  const uye = k.slice(k.indexOf('function UyeIcerigi('), k.indexOf('function UyeSatiri('));
  const geri = k.replace(uye, '');
  for (const x of ['kulupAkisiGetir(', 'kulupUyeleriGetir(']) {
    expect(uye).toContain(x);
    expect(geri).not.toContain(x);
  }
  expect(geri).toMatch(/if \(kulup\.uyeMiyim\) \{\s*return \(\s*<UyeIcerigi/);
  expect(k.match(/<UyeIcerigi/g)).toHaveLength(1);
  /* "İlk 50" sözü yalnız kişinin kendi alanının kulübünde. */
  expect(k).toMatch(/!kulup\.uygunMu \|\| !katilabilir \|\| kontenjanAcik === false \? \[\]/);
  expect(k).toMatch(/kulup\.uygunMu && kurucu \?/);
  const webOku = (y) => readFileSync(join(__dirname, '..', '..', 'src/components/sosyal', y), 'utf8').replace(/\s+/g, ' ');
  const web = webOku('KulupSayfasi.tsx');
  for (const x of [
    'Özel kulüp · Paylaşımları yalnız üyeler görür', 'İçeride neler var?', 'Yalnız üyelere açık sohbet', 'Soru sor, deneyim oku', 'Aynı konuya ilgi duyanlarla tanış',
    'Paylaşımlar kulüp üyelerine özel', 'Kulüplere yalnız öğrenciler katılabilir.', 'Kulübe bir şey yaz…', 'Kulüpte henüz paylaşım yok. İlk paylaşımı sen yap.',
    'Kulüp paylaşımları alınamadı.', 'Üyeler alınamadı.', 'Daha eski paylaşımlar', 'Giriş yapmış her öğrenci',
    'Bu alanda okuyan, çalışmak isteyen ya da merak eden öğrencilerin kendi yeri.',
  ]) {
    expect(web).toContain(x);
    expect(k).toContain(x);
  }
  const onay = 'Kulüp kurallarını okudum, kabul ediyorum.';
  expect(webOku('KulupKatilPenceresi.tsx')).toContain(onay);
  expect(kod('src/bilesenler/KulupParcalari.tsx')).toContain(onay);
  const acma = 'Bu paylaşımı şu an yalnız bağlantıların görüyor. Açarsan alanındaki öğrenciler de görür; sonra yeniden daraltamazsın.';
  expect(webOku('AlanaAc.tsx')).toContain(acma);
  expect(kod('src/bilesenler/AlanaAc.tsx')).toContain(acma);
  const sirket = 'Fotoğraflarını, başvurduğun ve kaydettiğin şirketler de görebilir.';
  expect(webOku('AlanaAc.tsx')).toContain(sirket);
  expect(kod('src/bilesenler/AlanaAc.tsx')).toContain(sirket);
  expect(kod('src/bilesenler/PaylasimKarti.tsx')).toMatch(/fotografli=\{paylasim\.gorselSayisi > 0\}/);
});

/* Misafirin (anon) sectors.tur sütununa izni yok; adı sorguda geçince bütün sorgu 401 dönüyor. */
test('sectors.tur hiçbir sorguda geçmiyor', () => {
  const { readdirSync } = require('fs');
  const gez = (d) =>
    readdirSync(join(__dirname, '..', d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? gez(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []));
  const bozuk = [...gez('app'), ...gez('src')].filter((y) => /sectors(![a-z_]+)?\s*\([^)]*\btur\b|sectors\.tur|from\('sectors'\)[\s\S]{0,120}\btur\b/.test(kod(y)));
  expect(bozuk).toEqual([]);
});

test('"Kulüpten kaldır" yalnız kendi kulüp gönderinde ve onaylı; metin web ile aynı', () => {
  const k = kod('src/bilesenler/PaylasimEylemleri.tsx');
  expect(k).toMatch(/\{benimMi && menu\?\.kitle === 'kulup' \? \(/);
  expect(k).toMatch(/menu && !benimMi \? paylasimMenusu\(menu\) : \[\]/);
  expect(k.match(/paylasimiArsivle\(/g)).toHaveLength(1);
  expect(k.indexOf("Alert.alert('Paylaşımı kulüpten kaldır?'")).toBeLessThan(k.indexOf('paylasimiArsivle('));
  const web = readFileSync(join(__dirname, '..', '..', 'src/components/sosyal/KulupPaylasimMenusu.tsx'), 'utf8');
  for (const x of ['Kulüpten kaldır', 'Paylaşımı kulüpten kaldır?', 'Kulüpte kimse göremez ve geri getiremezsin.', 'Paylaşım kaldırılamadı. Yeniden deneyebilirsin.']) {
    expect(web).toContain(x);
    expect(k).toContain(x);
  }
});

test('"Alanındakilere de aç" yalnız sahibinde ve eski bağlantı paylaşımında', () => {
  expect(kod('src/bilesenler/PaylasimKarti.tsx')).toMatch(/benimMi && onAlanaAc && paylasim\.kitle === 'baglantilarim' \?/);
  expect(kod('src/bilesenler/ProfilListesi.tsx')).toMatch(/onAlanaAc=\{benimMi \? \(\) => onAlanaAc\(p\.id\) : undefined\}/);
  expect(kod('app/(sekmeler)/topluluk.tsx')).not.toMatch(/AlanaAc/);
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
