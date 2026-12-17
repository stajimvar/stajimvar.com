/**
 * Hesap ve Ayarlar kaynak denetimi (Profil v3). Düz JS: tip denetimine
 * Node tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: grupların ve satırların sırası; her satırın hedef türü
 * (uygulama içi / web / Yakında-dokunulamaz) ve adresi; Profil'den taşınan
 * hiçbir işlevin düşmemesi (Kaydedilen Gönderiler, Engellediklerim, Çıkış,
 * Hesabımı Sil); Çıkış Yap ve Hesabımı Sil'in en sonda ve kırmızı olması;
 * "Yakında" satırının gerçekten dokunulamaz olması; doğrulanmamış bir web
 * adresine (/sss, /yardim, /gizlilik) bağlanılmaması.
 */
const { readFileSync, existsSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
const kod = (yol) => oku(yol).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

const EKRAN = kod('app/hesap-ayarlar.tsx');
const MENU = kod('app/kaydedilenler-menu.tsx');
const SATIR = kod('src/bilesenler/AyarSatiri.tsx');

/* Ekrandaki satırlar sırayla: { metin, tur, hedef }. */
const satirlar = (k) =>
  [...k.matchAll(/<AyarSatiri metin="([^"]+)" ([^>]*?)\/>/g)].map(([, metin, ozellik]) => {
    const h = /hedef="([^"]+)"/.exec(ozellik);
    const w = /webAdresi=\{`\$\{SITE_ADRESI\}([^`]+)`\}/.exec(ozellik);
    const e = /eylem=\{(\w+)\}/.exec(ozellik);
    const tur = h ? 'mobil' : w ? 'web' : /\byakinda\b/.test(ozellik) ? 'yakinda' : e ? 'eylem' : '?';
    return { metin, tur, hedef: h?.[1] ?? w?.[1] ?? e?.[1] ?? null, tehlike: /\btehlike\b/.test(ozellik), ozellik };
  });

const BEKLENEN = [
  ['Profil Bilgileri', 'mobil', '/profil/temel-bilgiler'],
  ['Eğitim Bilgileri', 'web', '/profil'],
  /* 14 Aralık 2026: web'e dış bağlantı yerine uygulama içi ara ekran (Staj / İş). */
  ['Çalışma Tercihleri', 'mobil', '/calisma-tercihleri'],
  ['İlgi Alanları', 'web', '/profil'],
  ['Hakkımda', 'web', '/profil'],
  ['Kaydedilenler', 'mobil', '/kaydedilenler-menu'],
  ['Fırsatlarım', 'mobil', '/kaydedilen-firsatlar'],
  ['Başvurularım', 'mobil', '/basvurularim'],
  ['Bildirim Ayarları', 'web', '/ayarlar/bildirimler'],
  ['Gizlilik ve Güvenlik', 'yakinda', null],
  ['Engellediklerim', 'mobil', '/engellediklerim'],
  ['Hesap Ayarları', 'web', '/profil'],
  ['Yardım ve Destek', 'web', '/iletisim'],
  ['Çıkış Yap', 'eylem', 'cik'],
  ['Hesabımı Sil', 'mobil', '/hesap-sil'],
];

test('satır sırası ve her satırın hedefi (mobil / web / Yakında)', () => {
  expect(satirlar(EKRAN).map((x) => [x.metin, x.tur, x.hedef])).toEqual(BEKLENEN);
});

test('dört grup, görseldeki sırayla; Çıkış Yap ve Hesabımı Sil son grupta', () => {
  const gruplar = [...EKRAN.matchAll(/<AyarGrubu etiket="([^"]+)">([\s\S]*?)<\/AyarGrubu>/g)].map(([, ad, ic]) => [ad, satirlar(ic).map((x) => x.metin)]);
  expect(gruplar).toEqual([
    ['Profil', ['Profil Bilgileri', 'Eğitim Bilgileri', 'Çalışma Tercihleri', 'İlgi Alanları', 'Hakkımda']],
    ['Kayıtlar ve başvurular', ['Kaydedilenler', 'Fırsatlarım', 'Başvurularım', 'Bildirim Ayarları']],
    ['Gizlilik ve hesap', ['Gizlilik ve Güvenlik', 'Engellediklerim', 'Hesap Ayarları', 'Yardım ve Destek']],
    ['Oturum', ['Çıkış Yap', 'Hesabımı Sil']],
  ]);
});

test('Çıkış Yap ve Hesabımı Sil en sonda ve kırmızı; Hesabımı Sil /hesap-sil\'e gider ve Çıkış\'tan sonra gelir', () => {
  const liste = satirlar(EKRAN);
  const son = liste.slice(-2);
  expect(son.map((x) => [x.metin, x.tehlike])).toEqual([['Çıkış Yap', true], ['Hesabımı Sil', true]]);
  expect(liste.filter((x) => x.tehlike)).toHaveLength(2);
  expect(son[1].ozellik).toMatch(/simge="trash-outline"/);
  expect(EKRAN.indexOf('metin="Hesabımı Sil" hedef="/hesap-sil"')).toBeGreaterThan(EKRAN.indexOf('metin="Çıkış Yap"'));
  /* Tehlike rengi satır bileşeninde: başlık ve simge kırmızı. */
  expect(SATIR).toMatch(/const renkMetin = tehlike \? KIRMIZI : renk\.metin;/);
  expect(SATIR).toMatch(/const renkSimge = tehlike \? KIRMIZI/);
  expect(SATIR).toMatch(/export const KIRMIZI = '#B91C1C';/);
});

test('çıkış akışı aynen: cikisYap → /hosgeldin, yükleniyor ve hata metni', () => {
  expect(EKRAN).toMatch(/await cikisYap\(\);\s*router\.replace\('\/hosgeldin'\);/);
  expect(EKRAN).toMatch(/eylem=\{cik\} mesgul=\{cikiliyor\}/);
  expect(EKRAN).toMatch(/\{hata \? \(\s*<Text style=\{s\.hata\}/);
  expect(SATIR).toMatch(/mesgul \? <ActivityIndicator/);
  expect(SATIR).toMatch(/disabled=\{yakinda \|\| mesgul\}/);
});

test('"Yakında" satırı dokunulamaz ve açıkça yazıyor; bağlantı rolü yok, chevron yok', () => {
  expect(SATIR).toMatch(/accessibilityState=\{\{ disabled: yakinda \|\| mesgul, busy: mesgul \}\}/);
  expect(SATIR).toMatch(/if \(yakinda \|\| mesgul\) return;/);
  expect(SATIR).toMatch(/\{yakinda \? \(\s*<View style=\{s\.yakinda\}>\s*<Text style=\{s\.yakindaMetni\}>Yakında<\/Text>/);
  /* Gizlilik politikası bir ayar sayfası değil: o satır /gizlilik'e bağlanmıyor. */
  expect(EKRAN).not.toMatch(/\/gizlilik/);
});

test('dış bağlantılar: open-outline + "stajimvar.com\'da açılır", link rolü; yalnız doğrulanmış adresler', () => {
  expect(SATIR).toMatch(/export const WEB_NOTU = "stajimvar\.com'da açılır";/);
  expect(SATIR).toMatch(/web \? 'open-outline' : 'chevron-forward'/);
  expect(SATIR).toMatch(/accessibilityRole=\{eylem \? 'button' : 'link'\}/);
  const dogrulanmis = new Set(['/profil', '/ayarlar/bildirimler', '/iletisim']);
  for (const x of satirlar(EKRAN).filter((y) => y.tur === 'web')) expect([x.metin, dogrulanmis.has(x.hedef)]).toEqual([x.metin, true]);
  expect(EKRAN).not.toMatch(/\/sss|\/yardim/);
  /* Web adresleri web uygulamasının rota tablosunda var. */
  const web = readFileSync(join(__dirname, '../../src/App.tsx'), 'utf8');
  expect(web).toMatch(/temizYol === '\/ayarlar\/bildirimler'/);
  expect(web).toMatch(/temizYol === '\/profil'/);
  expect(readFileSync(join(__dirname, '../../src/lib/yasal-rotalar.ts'), 'utf8')).toMatch(/\/iletisim/);
});

test('mobil hedeflerin ekranı var', () => {
  for (const x of [...satirlar(EKRAN), ...satirlar(MENU)].filter((y) => y.tur === 'mobil')) {
    expect([x.hedef, existsSync(join(__dirname, '..', 'app', `${x.hedef}.tsx`))]).toEqual([x.hedef, true]);
  }
});

/*
  Çalışma Tercihleri (14 Aralık 2026): tek satır iki ayrı ekrana gidiyor;
  doğrudan staja bağlansaydı iş tercihi Ayarlar'dan ulaşılamaz kalırdı.
  İki hedef tek dinamik rota (app/tercihler/[tur].tsx). Dış bağlantı yok.
*/
test('Çalışma Tercihleri ara ekranı: Staj ve İş tercihleri uygulama içi', () => {
  const ARA = kod('app/calisma-tercihleri.tsx');
  expect(satirlar(ARA).map((x) => [x.metin, x.tur, x.hedef])).toEqual([
    ['Staj tercihleri', 'mobil', '/tercihler/staj'],
    ['İş tercihleri', 'mobil', '/tercihler/is'],
  ]);
  expect(ARA).not.toMatch(/webAdresi|SITE_ADRESI/);
  expect(existsSync(join(__dirname, '..', 'app', 'tercihler', '[tur].tsx'))).toBe(true);
  expect(satirlar(EKRAN).find((x) => x.metin === 'Çalışma Tercihleri').ozellik).not.toMatch(/webAdresi/);
});

test('Kaydedilenler ara ekranı: Kaydedilen İlanlar ve Kaydedilen Gönderiler erişilebilir', () => {
  expect(satirlar(MENU).map((x) => [x.metin, x.tur, x.hedef])).toEqual([
    ['Kaydedilen İlanlar', 'mobil', '/kaydedilenler'],
    ['Kaydedilen Gönderiler', 'mobil', '/kaydedilen-paylasimlar'],
  ]);
});

/*
  v3: işveren/yönetici rolünde öğrenciye özgü satırlar gizliydi. v4
  (kullanıcı kararı 14 Aralık 2026): rol değil VERİ — Profil grubu ve
  Başvurularım kendi student_profiles satırın varsa (yönetici dahil);
  Profil sekmesindeki "Ne arıyorsun?" ile aynı kural (ogrenciSatirlariGorunur,
  davranışı profil-ozeti.test.ts'te).
*/
test('öğrenciye özgü satırlar student_profiles satırına bağlı (rol değil)', () => {
  expect(EKRAN).toMatch(/ogrenciSatiriVarMi\(kullaniciId\)\.then/);
  expect(EKRAN).toMatch(/const ogrenciSatirlari = ogrenciSatirlariGorunur\(ogrenciSatiri, oturum\.rol\);/);
  expect(EKRAN).toMatch(/\{ogrenciSatirlari \? \(\s*<AyarGrubu etiket="Profil">/);
  expect(EKRAN).toMatch(/\{ogrenciSatirlari \? <AyarSatiri metin="Başvurularım"/);
  expect(EKRAN).not.toMatch(/const isveren/);
});

/*
  Profil v5: "İşveren ve yönetim paneli şu an yalnız stajimvar.com'da."
  Profil ekranından kalktı; bilgi kaybolmasın diye burada en üstte,
  şirket/yönetici rolünde (panelin kapısı web'de rol). Dokunulamaz not.
*/
test('Profil v5: işveren paneli notu şirket/yönetici hesabında en üstte', () => {
  expect(EKRAN).toMatch(/const panelNotu = oturum\.rol === 'company' \|\| oturum\.rol === 'admin';/);
  expect(EKRAN).toMatch(/<ScrollView contentContainerStyle=\{s\.icerik\}>\s*\{panelNotu \? \(/);
  const not = EKRAN.slice(EKRAN.indexOf('{panelNotu ? ('), EKRAN.indexOf('<AyarGrubu'));
  expect(not).toMatch(/İşveren ve yönetim paneli şu an yalnız stajimvar\.com'da\./);
  expect(not).not.toMatch(/Pressable|onPress/);
});

test('tam ekran: modal, X ile kapanır, başlık "Hesap ve Ayarlar"', () => {
  expect(EKRAN).toMatch(/presentation: 'modal'/);
  expect(EKRAN).toMatch(/title: 'Hesap ve Ayarlar'/);
  expect(EKRAN).toMatch(/accessibilityLabel="Kapat" onPress=\{kapat\}/);
  expect(EKRAN).toMatch(/<Ionicons name="close"/);
});
