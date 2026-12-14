/**
 * Profil sekmesi kaynak denetimi (Profil v3 tasarımı). Düz JS: tip
 * denetimine Node tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js
 * ile aynı neden).
 *
 * v2'den v3'e: satır kartları (Başvurularım … Çıkış Yap, Hesabımı sil)
 * Profil'den Hesap ve Ayarlar ekranına taşındı — onların sırası ve
 * hedefleri artık hesap-ayarlar-kaynak.test.js'te. CV işlemleri Özgeçmiş
 * ekranına (app/profil/cv.tsx) taşındı; aynı denetim orada. Bu dosya
 * profilin kendisini koruyor: alt sekme çubuğu değişmedi, ☰ yalnız
 * profil başlığında, takipçi/takip yok, sayaçlar veriden, iki düğmenin
 * hedefi, üç profil içi sekme ve rollere göre çizim.
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar atılıyor: gerekçe yorumları görselden alınmayanların adını anıyor. */
const kod = (yol) => oku(yol).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

const SEKME = kod('app/(sekmeler)/profil.tsx');
const DUZEN = kod('app/(sekmeler)/_layout.tsx');
const CV = kod('app/profil/cv.tsx');
const ARAYIS = kod('src/bilesenler/ArayisKarti.tsx');
const OZET = kod('src/veri/profil-ozeti.ts');
const TAMAMLAMA = kod('src/bilesenler/ProfilTamamlama.tsx');

test('alt sekme çubuğu aynen: beş sekme, aynı sıra ve simgeler', () => {
  const sekmeler = [...DUZEN.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]);
  expect(sekmeler).toEqual(['index', 'ilanlar', 'topluluk', 'mesajlar', 'profil']);
  const basliklar = [...DUZEN.matchAll(/title: '([^']+)'/g)].map((m) => m[1]);
  expect(basliklar).toEqual(['Ana Sayfa', 'İlanlar', 'Topluluk', 'Mesajlar', 'Profil']);
  for (const [dolu, cizgi] of [['home', 'home-outline'], ['briefcase', 'briefcase-outline'], ['people', 'people-outline'], ['chatbubbles', 'chatbubbles-outline'], ['person', 'person-outline']]) {
    expect([dolu, DUZEN.includes(`simge('${dolu}', '${cizgi}')`)]).toEqual([dolu, true]);
  }
});

test('☰ yalnız profil sekmesinin başlığında; zil korunuyor, Hesap ve Ayarlar açılıyor', () => {
  /* Genel başlıkta zil aynen (öteki sekmeler). */
  expect(DUZEN).toMatch(/screenOptions=\{\{\s*headerRight: kullaniciId \? \(\) => <Zil kullaniciId=\{kullaniciId\} \/> : undefined,/);
  const profilEkrani = DUZEN.slice(DUZEN.indexOf('name="profil"'));
  expect(profilEkrani).toMatch(/headerRight: kullaniciId \? \(\) => <ProfilBasligiSag kullaniciId=\{kullaniciId\} \/> : undefined/);
  expect(DUZEN.match(/<ProfilBasligiSag /g)).toHaveLength(1);
  const sag = DUZEN.slice(DUZEN.indexOf('function ProfilBasligiSag'), DUZEN.indexOf('function useMesajRozeti'));
  expect(sag).toMatch(/<Zil kullaniciId=\{kullaniciId\} \/>/);
  expect(sag).toMatch(/accessibilityLabel="Hesap ve Ayarlar"/);
  expect(sag).toMatch(/router\.push\('\/hesap-ayarlar'\)/);
});

test('takipçi / takip yok; sayaçlar yalnız Paylaşım ve Bağlantı, veriden', () => {
  for (const k of [SEKME, OZET]) expect(k).not.toMatch(/Takipçi|Takip\b|takipci|takip:/);
  expect(SEKME).toMatch(/sayac\?\.paylasim != null \? \{ ad: 'Paylaşım', deger: sayac\.paylasim \} : null/);
  expect(SEKME).toMatch(/sayac\?\.baglanti != null \? \{ ad: 'Bağlantı', deger: sayac\.baglanti \} : null/);
  expect(SEKME).toMatch(/profilSayaclariGetir\(kullaniciId\)/);
  expect(OZET).toMatch(/istemci\.rpc\('sosyal_sayaclar', \{ hedef: kullaniciId \}\)/);
  /* JSX metninde elle yazılmış rakam yok (ör. >17</Text>, >6 Paylaşım</Text>); "i > 0 && …" gibi ifadeler sayılmaz. */
  expect(SEKME).not.toMatch(/>\s*\d+[^<>{}]*<\//);
});

test('Profili Düzenle temel bilgilere, Özgeçmiş (CV) yeni yığın ekranına', () => {
  expect(SEKME).toMatch(/onPress=\{\(\) => router\.push\('\/profil\/temel-bilgiler'\)\}/);
  expect(SEKME).toMatch(/>\s*Profili Düzenle\s*</);
  expect(SEKME).toMatch(/onPress=\{\(\) => router\.push\('\/profil\/cv'\)\}/);
  expect(SEKME).toMatch(/>\s*Özgeçmiş \(CV\)\s*</);
});

test('üç profil içi sekme: Paylaşımlar | Hakkında | Eğitim (segment, tab rolü)', () => {
  const sekmeler = [...SEKME.matchAll(/\{ ad: '(\w+)', metin: '([^']+)'/g)].map((m) => m[2]);
  expect(sekmeler).toEqual(['Paylaşımlar', 'Hakkında', 'Eğitim']);
  expect(SEKME).toMatch(/accessibilityRole="tablist"/);
  expect(SEKME).toMatch(/accessibilityRole="tab"\s+accessibilityState=\{\{ selected: secili \}\}/);
});

test('paylaşım ızgarası: 3 sütun kare, görünen kare indirir, dokununca ayrıntı; boş durum dürüst', () => {
  expect(SEKME).toMatch(/const SUTUN = 3;/);
  expect(SEKME).toMatch(/numColumns=\{SUTUN\}/);
  expect(SEKME).toMatch(/Math\.floor\(\(width - ARA \* \(SUTUN - 1\)\) \/ SUTUN\)/);
  expect(SEKME).toMatch(/onViewableItemsChanged=\{gorunurlukDegisti\}/);
  expect(SEKME).toMatch(/etkin=\{istenebilir\.has\(item\.id\)\}/);
  const kare = SEKME.slice(SEKME.indexOf('const Kare = memo'));
  expect(kare.indexOf('if (!etkin) return;')).toBeGreaterThan(-1);
  expect(kare.indexOf('if (!etkin) return;')).toBeLessThan(kare.indexOf('gorselIndir(kapak)'));
  expect(kare).toMatch(/router\.push\(\{ pathname: '\/paylasim\/\[id\]', params: \{ id: paylasim\.id \} \}\)/);
  expect(kare).toMatch(/paylasim\.gorselSayisi > 1 \?/);
  expect(SEKME).toMatch(/Henüz paylaşımın yok\./);
  expect(SEKME).toMatch(/baslik\?\.paylasabilir \?[\s\S]{0,120}router\.push\('\/paylasim-olustur'\)/);
});

test('profil fotoğrafı yok: baş harf; "+" yok; tik yalnız resmi_mi', () => {
  expect(SEKME).toMatch(/basHarfler\(ad\)/);
  expect(SEKME).not.toMatch(/avatar_path|avatarYolu|createSignedUrl|sosyal-avatar/);
  expect(SEKME).toMatch(/baslik\?\.resmiMi \? <Ionicons name="checkmark-circle"/);
  expect(OZET).toMatch(/resmiMi: sosyal\?\.resmi_mi === true/);
});

test('roller: işveren bilgisi korunuyor; arayış ve tamamlama yalnız öğrencide', () => {
  expect(SEKME).toMatch(/const isveren = rol === 'company' \|\| rol === 'admin';/);
  expect(SEKME).toMatch(/İşveren ve yönetim paneli şu an yalnız stajimvar\.com'da\./);
  expect(SEKME).toMatch(/rol === 'student' && arayis \? <ArayisKarti kullaniciId=\{kullaniciId\} ilk=\{arayis\} \/> : null/);
  expect(SEKME).toMatch(/rol === 'student' \? <ProfilTamamlama kullaniciId=\{kullaniciId\} \/> : null/);
  /* ProfilTamamlama "Ne arıyorsun?"un altında. */
  expect(SEKME.indexOf('<ProfilTamamlama')).toBeGreaterThan(SEKME.indexOf('<ArayisKarti'));
});

test('eski satır kartları profilden kalktı (Hesap ve Ayarlar\'a taşındı)', () => {
  for (const m of ['Başvurularım', 'Kaydedilen', 'Engellediklerim', 'Çıkış Yap', 'Hesabımı sil', 'cikisYap', '/hesap-sil']) {
    expect([m, SEKME.includes(m)]).toEqual([m, false]);
  }
});

test('CV işlemleri Özgeçmiş ekranında: yükle, görüntüle, değiştir, sil; mantık aynı veri fonksiyonlarında', () => {
  for (const metin of ['>CV yükle<', ">CV'yi görüntüle<", '>Değiştir<', '>Sil<']) expect([metin, CV.includes(metin)]).toEqual([metin, true]);
  expect(CV).toMatch(/onPress=\{cvAc\}/);
  expect(CV.match(/onPress=\{cvSec\}/g)).toHaveLength(2);
  expect(CV).toMatch(/onPress=\{cvKaldir\}/);
  expect(CV).toMatch(/await cvYukle\(kullaniciId, secim\.assets\[0\], profil\.cvYolu\)/);
  expect(CV).toMatch(/await cvSil\(yol\)/);
  expect(CV).toMatch(/Linking\.openURL\(await cvAdresi\(profil\.cvYolu\)\)/);
  expect(CV).toMatch(/Alert\.alert\("CV'yi sil"/);
  expect(CV).toMatch(/BASLIK\('Özgeçmiş \(CV\)'\)/);
});

test('Ne arıyorsun?: anahtarlar web\'in yoluyla yazıyor; tercihler web\'e dış bağlantı; rıza metni her zaman', () => {
  expect(ARAYIS).toMatch(/await arayisiCevir\(kullaniciId, d, hangi\)/);
  expect(ARAYIS).toMatch(/accessibilityRole="switch"/);
  expect(ARAYIS).toMatch(/accessibilityState=\{\{ checked: p\.acik, disabled: p\.bekliyor, busy: p\.bekliyor \}\}/);
  expect(ARAYIS).toMatch(/Linking\.openURL\(`\$\{SITE_ADRESI\}\/profil`\)/);
  expect(ARAYIS).toMatch(/accessibilityRole="link"/);
  expect(ARAYIS).toMatch(/\{PAYLASILAN\} onlara görünür/);
  expect(ARAYIS).toMatch(/Evet, hâlâ arıyorum/);
});

test('tamamlama yüzdesi ana sayfayla aynı veri fonksiyonlarından', () => {
  expect(TAMAMLAMA).toMatch(/import \{ ilerlemeHedefi, profilIlerlemesi \} from '\.\.\/veri\/profil'/);
  expect(TAMAMLAMA).toMatch(/sonuc\.ilerleme\.tamam\) return null;/);
  expect(TAMAMLAMA).toMatch(/Profilin %\{oran\} tamam/);
});
