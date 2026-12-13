/**
 * Profil sekmesi kaynak denetimi (Profil v2 tasarımı). Düz JS: tip
 * denetimine Node tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js
 * ile aynı neden).
 *
 * Neyi koruyor: satırların sırası ve hedefleri; Hesap Ayarları'nın mobil
 * ayar ekranı uydurmadan web profiline gitmesi; Çıkış Yap'ın satırlardan
 * sonra, Hesabımı sil'in en altta olması; tasarım değişirken CV
 * işlemlerinin (yükle/görüntüle/değiştir/sil) ekrandan düşmemesi;
 * referans görseldeki istatistik şeridinin (uydurma sayı) girmemesi;
 * tamamlama yüzdesinin ana sayfayla aynı veri fonksiyonlarından gelmesi.
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar atılıyor: gerekçe yorumları görselden alınmayanların adını anıyor. */
const kod = (yol) => oku(yol).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

const SEKME = kod('app/(sekmeler)/profil.tsx');
const KART = kod('src/bilesenler/ProfilKarti.tsx');
const TAMAMLAMA = kod('src/bilesenler/ProfilTamamlama.tsx');
const SATIR = kod('src/bilesenler/ProfilBaglantisi.tsx');

/* Giriş yapmış görünüm: çıkış işlevinden sonraki return (misafir dalı önce geliyor). */
const girisGorunumu = SEKME.slice(SEKME.indexOf('const cik = async'));

test('satır sırası: Başvurularım, Kaydedilen İlanlar/Fırsatlar/Gönderiler, Engellediklerim, Hesap Ayarları', () => {
  const sira = [
    ['Başvurularım', 'hedef="/basvurularim"'],
    ['Kaydedilen İlanlar', 'hedef="/kaydedilenler"'],
    ['Kaydedilen Fırsatlar', 'hedef="/kaydedilen-firsatlar"'],
    ['Kaydedilen Gönderiler', 'hedef="/kaydedilen-paylasimlar"'],
    ['Engellediklerim', 'hedef="/engellediklerim"'],
    ['Hesap Ayarları', 'webAdresi={`${SITE_ADRESI}/profil`}'],
  ];
  const yerler = sira.map(([metin, hedef]) => girisGorunumu.indexOf(`<ProfilBaglantisi metin="${metin}" ${hedef}`));
  for (let i = 0; i < sira.length; i++) expect([sira[i][0], yerler[i] > -1]).toEqual([sira[i][0], true]);
  expect([...yerler].sort((a, b) => a - b)).toEqual(yerler);
  /* Her satırın açıklaması ve simgesi var; sayı/rozet prop'u yok. */
  expect(girisGorunumu.match(/<ProfilBaglantisi /g)).toHaveLength(sira.length);
  expect(girisGorunumu.match(/<ProfilBaglantisi [^>]*aciklama="[^"]+"/g)).toHaveLength(sira.length);
  expect(girisGorunumu.match(/<ProfilBaglantisi [^>]*simge="[a-z-]+"/g)).toHaveLength(sira.length);
});

test('Hesap Ayarları web profiline gider: dış bağlantı simgesi, dürüst açıklama, link rolü', () => {
  expect(SEKME).toMatch(/import \{ SITE_ADRESI \} from '\.\.\/\.\.\/src\/veri\/ilan-bicimi'/);
  expect(SEKME).toMatch(/metin="Hesap Ayarları" webAdresi=\{`\$\{SITE_ADRESI\}\/profil`\} simge="settings-outline" aciklama="stajimvar\.com'da açılır"/);
  expect(SATIR).toMatch(/if \(webAdresi\) Linking\.openURL\(webAdresi\)/);
  expect(SATIR).toMatch(/webAdresi \? 'open-outline' : 'chevron-forward'/);
  expect(SATIR).toMatch(/accessibilityRole="link"/);
  /* Mobilde ayar ekranı kurulmadı: uygulama içi bir ayar yoluna gidilmiyor. */
  expect(SEKME).not.toMatch(/\/ayarlar/);
});

test('Çıkış Yap satırlardan sonra, Hesabımı sil en altta; çıkış akışı aynen', () => {
  const ayarlar = girisGorunumu.indexOf('metin="Hesap Ayarları"');
  const cikis = girisGorunumu.indexOf('>Çıkış Yap<');
  const sil = girisGorunumu.indexOf('>Hesabımı sil<');
  expect(ayarlar).toBeGreaterThan(-1);
  expect(cikis).toBeGreaterThan(ayarlar);
  expect(sil).toBeGreaterThan(cikis);
  /* Hesabımı sil'den sonra başka eleman yok: kaydırma görünümü hemen kapanıyor. */
  expect(girisGorunumu.slice(sil)).toMatch(/^>Hesabımı sil<\/Text>\s*<\/Pressable>\s*<\/ScrollView>/);
  expect(girisGorunumu).toMatch(/onPress=\{\(\) => router\.push\('\/hesap-sil'\)\} style=\{s\.silBaglantisi\}/);
  expect(SEKME).toMatch(/silBaglantisi: \{ minHeight: 44,/);
  /* Çıkış: mevcut cikisYap → /hosgeldin; hata metni ve yükleniyor durumu. */
  expect(SEKME).toMatch(/await cikisYap\(\);\s*router\.replace\('\/hosgeldin'\);/);
  expect(girisGorunumu).toMatch(/\{hata \? <Text style=\{s\.hata\}>\{hata\}<\/Text> : null\}/);
  expect(girisGorunumu).toMatch(/disabled=\{cikiliyor\}/);
  expect(girisGorunumu).toMatch(/cikiliyor \? <ActivityIndicator/);
});

test('CV işlemleri ekranda: yükle, görüntüle, değiştir, sil; mantık aynı veri fonksiyonlarında', () => {
  for (const metin of [">CV yükle<", ">CV'yi görüntüle<", '>Değiştir<', '>Sil<']) expect([metin, KART.includes(metin)]).toEqual([metin, true]);
  expect(KART).toMatch(/onPress=\{cvAc\}/);
  expect(KART.match(/onPress=\{cvSec\}/g)).toHaveLength(2);
  expect(KART).toMatch(/onPress=\{cvKaldir\}/);
  expect(KART).toMatch(/await cvYukle\(kullaniciId, secim\.assets\[0\], profil\.cvYolu\)/);
  expect(KART).toMatch(/await cvSil\(yol\)/);
  expect(KART).toMatch(/Linking\.openURL\(await cvAdresi\(profil\.cvYolu\)\)/);
  /* Silmeden önce onay sorulmaya devam ediyor. */
  expect(KART).toMatch(/Alert\.alert\("CV'yi sil"/);
  expect(SEKME).toMatch(/<ProfilKarti kullaniciId=\{oturum\.kullaniciId\}/);
});

test('başlık kartı: Profili Düzenle temel bilgilere; işveren bilgisi korunuyor; fotoğraf indirilmiyor', () => {
  expect(KART).toMatch(/router\.push\('\/profil\/temel-bilgiler'\)/);
  expect(KART).toMatch(/>Profili Düzenle</);
  expect(KART).toMatch(/rol === 'company' \|\| rol === 'admin' \?/);
  expect(KART).toMatch(/İşveren ve yönetim paneli şu an yalnız stajimvar\.com'da\./);
  /* Profil fotoğrafı için yeni indirme altyapısı kurulmadı: baş harf. */
  expect(KART).toMatch(/basHarfler\(ad\)/);
  expect(KART).not.toMatch(/<Image|createSignedUrl|avatar_path/);
});

test('tamamlama yüzdesi ana sayfayla aynı veri fonksiyonlarından; yalnız öğrencide', () => {
  expect(TAMAMLAMA).toMatch(/import \{ ilerlemeHedefi, profilIlerlemesi \} from '\.\.\/veri\/profil'/);
  expect(TAMAMLAMA).toMatch(/sonuc\.ilerleme\.tamam\) return null;/);
  expect(TAMAMLAMA).toMatch(/Linking\.openURL\(`\$\{SITE_ADRESI\}\/profil`\)/);
  expect(TAMAMLAMA).toMatch(/web \? 'open-outline' : 'chevron-forward'/);
  expect(KART).toMatch(/rol === 'student' \? <ProfilTamamlama kullaniciId=\{kullaniciId\} \/> : null/);
});

test('uydurma sayı/istatistik yok: görseldeki şerit, takipçi, bildirim ve yardım satırları girmedi', () => {
  for (const k of [SEKME, KART, SATIR]) {
    expect(k).not.toMatch(/Takipçi|Bildirimler|Yardım|Destek|rozet|sayac|sayi=/i);
    /* JSX içinde elle yazılmış rakam yok (ör. >17<, >5 Başvuru<). */
    expect(k).not.toMatch(/>\s*\d+[^<]*</);
  }
  /* Tek yüzde kaynağı profilIlerlemesi'nin oranı. */
  expect(TAMAMLAMA).toMatch(/Profilin %\{oran\} tamam/);
});
