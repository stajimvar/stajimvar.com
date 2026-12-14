/**
 * Profil sekmesi kaynak denetimi (Profil v3 tasarımı). Düz JS: tip
 * denetimine Node tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js
 * ile aynı neden).
 *
 * v2'den v3'e: satır kartları (Başvurularım … Çıkış Yap, Hesabımı sil)
 * Profil'den Hesap ve Ayarlar ekranına taşındı — onların sırası ve
 * hedefleri artık hesap-ayarlar-kaynak.test.js'te. CV işlemleri Özgeçmiş
 * ekranına (app/profil/cv.tsx) taşındı; aynı denetim orada. Bu dosya
 * profilin kendisini koruyor: alt sekme çubuğu değişmedi, dişli yalnız
 * profil başlığında, takipçi yok, sayaçlar veriden, iki düğmenin
 * hedefi, üç profil içi sekme ve rollere göre çizim.
 *
 * v4 (14 Aralık 2026, kullanıcı kararları): ☰ → dişli; Takip sayacı
 * eklendi (takipçi hâlâ yok); profil fotoğrafı oturumla indiriliyor;
 * "Ne arıyorsun?" rol yerine student_profiles satırına bağlı. Sayaç,
 * foto ve ızgara karesi başkasının profiliyle ortak dosyada
 * (src/bilesenler/ProfilParcalari.tsx); ilgili denetimler oraya bakıyor.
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
const PARCA = kod('src/bilesenler/ProfilParcalari.tsx');
const KISI = kod('app/kisi/[kullaniciAdi].tsx');

test('alt sekme çubuğu aynen: beş sekme, aynı sıra ve simgeler', () => {
  const sekmeler = [...DUZEN.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]);
  expect(sekmeler).toEqual(['index', 'ilanlar', 'topluluk', 'mesajlar', 'profil']);
  const basliklar = [...DUZEN.matchAll(/title: '([^']+)'/g)].map((m) => m[1]);
  expect(basliklar).toEqual(['Ana Sayfa', 'İlanlar', 'Topluluk', 'Mesajlar', 'Profil']);
  for (const [dolu, cizgi] of [['home', 'home-outline'], ['briefcase', 'briefcase-outline'], ['people', 'people-outline'], ['chatbubbles', 'chatbubbles-outline'], ['person', 'person-outline']]) {
    expect([dolu, DUZEN.includes(`simge('${dolu}', '${cizgi}')`)]).toEqual([dolu, true]);
  }
});

/* v3'te ☰ (menu-outline) idi; v4'te dişli (settings-outline), aynı hedef. */
test('dişli yalnız profil sekmesinin başlığında; zil korunuyor, Hesap ve Ayarlar açılıyor', () => {
  /* Genel başlıkta zil aynen (öteki sekmeler). */
  expect(DUZEN).toMatch(/screenOptions=\{\{\s*headerRight: kullaniciId \? \(\) => <Zil kullaniciId=\{kullaniciId\} \/> : undefined,/);
  const profilEkrani = DUZEN.slice(DUZEN.indexOf('name="profil"'));
  expect(profilEkrani).toMatch(/headerRight: kullaniciId \? \(\) => <ProfilBasligiSag kullaniciId=\{kullaniciId\} \/> : undefined/);
  expect(DUZEN.match(/<ProfilBasligiSag /g)).toHaveLength(1);
  const sag = DUZEN.slice(DUZEN.indexOf('function ProfilBasligiSag'), DUZEN.indexOf('function useMesajRozeti'));
  expect(sag).toMatch(/<Zil kullaniciId=\{kullaniciId\} \/>/);
  expect(sag).toMatch(/accessibilityLabel="Hesap ve Ayarlar"/);
  expect(sag).toMatch(/router\.push\('\/hesap-ayarlar'\)/);
  expect(sag).toMatch(/<Ionicons name="settings-outline"/);
  expect(DUZEN).not.toMatch(/menu-outline/);
});

/*
  v3: "takipçi / takip yok". v4 (kullanıcı kararı 14 Aralık 2026): Takip
  (kişinin takip ettiği) eklendi; Takipçi hâlâ ne okunuyor ne çiziliyor.
*/
test('sayaçlar Paylaşım | Bağlantı | Takip, veriden; takipçi yok; iki profilde aynı bileşen', () => {
  for (const k of [SEKME, OZET, PARCA, KISI]) expect(k).not.toMatch(/Takipçi|takipci/);
  expect(PARCA).toMatch(/sayac\.paylasim != null \? \{ ad: 'Paylaşım', deger: sayac\.paylasim \} : null/);
  expect(PARCA).toMatch(/sayac\.baglanti != null \? \{ ad: 'Bağlantı', deger: sayac\.baglanti \} : null/);
  expect(PARCA).toMatch(/sayac\.takip != null \? \{ ad: 'Takip', deger: sayac\.takip \} : null/);
  /* RPC satır vermediyse (null) satır hiç çizilmez. */
  expect(PARCA).toMatch(/if \(!sayac\) return null;/);
  expect(OZET).toMatch(/takip: sayi\(satir\.takip\)/);
  expect(SEKME).toMatch(/profilSayaclariGetir\(kullaniciId\)/);
  expect(KISI).toMatch(/profilSayaclariGetir\(profil\.profilId\)/);
  for (const k of [SEKME, KISI]) expect(k).toMatch(/<SayacSatiri sayac=\{sayac\} \/>/);
  expect(OZET).toMatch(/istemci\.rpc\('sosyal_sayaclar', \{ hedef: kullaniciId \}\)/);
  /* JSX metninde elle yazılmış rakam yok (ör. >17</Text>, >6 Paylaşım</Text>); "i > 0 && …" gibi ifadeler sayılmaz. */
  for (const k of [SEKME, PARCA, KISI]) expect(k).not.toMatch(/>\s*\d+[^<>{}]*<\//);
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

/* v4: kare ve ölçüler ProfilParcalari'na taşındı (başkasının profiliyle ortak); kurallar aynı. */
test('paylaşım ızgarası: 3 sütun kare, görünen kare indirir, dokununca ayrıntı; boş durum dürüst', () => {
  expect(PARCA).toMatch(/export const SUTUN = 3;/);
  expect(PARCA).toMatch(/Math\.floor\(\(genislik - ARA \* \(SUTUN - 1\)\) \/ SUTUN\)/);
  for (const k of [SEKME, KISI]) {
    expect(k).toMatch(/numColumns=\{SUTUN\}/);
    expect(k).toMatch(/onViewableItemsChanged=\{gorunurlukDegisti\}/);
    expect(k).toMatch(/etkin=\{istenebilir\.has\(item\.id\)\}/);
  }
  const kare = PARCA.slice(PARCA.indexOf('export const PaylasimKaresi = memo'));
  expect(kare.indexOf('if (!etkin) return;')).toBeGreaterThan(-1);
  expect(kare.indexOf('if (!etkin) return;')).toBeLessThan(kare.indexOf('gorselIndir(kapak)'));
  expect(kare).toMatch(/router\.push\(\{ pathname: '\/paylasim\/\[id\]', params: \{ id: paylasim\.id \} \}\)/);
  expect(kare).toMatch(/paylasim\.gorselSayisi > 1 \?/);
  expect(SEKME).toMatch(/Henüz paylaşımın yok\./);
  expect(SEKME).toMatch(/baslik\?\.paylasabilir \?[\s\S]{0,120}router\.push\('\/paylasim-olustur'\)/);
});

/*
  v3: "profil fotoğrafı yok". v4: foto sosyal-avatar kovasından OTURUMLA
  iniyor (gorselIndir'in kova parametresi), imzalı adres yok; yükleme/"+"
  hâlâ yok; yoksa/düşerse baş harf.
*/
test('profil fotoğrafı: oturumla indirme, imzalı adres yok; yedek baş harf; "+" yok; tik yalnız resmi_mi', () => {
  expect(PARCA).toMatch(/gorselIndir\(yol, undefined, SOSYAL_AVATAR_KOVASI\)/);
  expect(PARCA).toMatch(/gorselOnbellektenAl\(yol, SOSYAL_AVATAR_KOVASI\)/);
  expect(PARCA).toMatch(/basHarfler\(ad\)/);
  expect(PARCA).toMatch(/onError=\{\(\) => setBozuk\(true\)\}/);
  for (const k of [SEKME, PARCA, KISI]) expect(k).not.toMatch(/createSignedUrl|getPublicUrl|ImagePicker|name="add-circle|name="camera/);
  expect(SEKME).toMatch(/<ProfilFotografi ad=\{ad\} yol=\{baslik\?\.avatarYolu \?\? null\} boyut=\{FOTO\} \/>/);
  expect(KISI).toMatch(/<ProfilFotografi ad=\{gorunenAd\} yol=\{profil\.avatarYolu\} boyut=\{FOTO\} \/>/);
  expect(SEKME).toMatch(/baslik\?\.resmiMi \? <Ionicons name="checkmark-circle"/);
  expect(OZET).toMatch(/resmiMi: sosyal\?\.resmi_mi === true/);
});

/*
  v3: arayış yalnız rol === 'student'. v4 (kullanıcı kararı): rol değil
  VERİ — kendi student_profiles satırı okunduysa (yönetici dahil) kart
  çizilir. arayis yalnız tamProfilOku satır döndürdüğünde dolu.
*/
test('roller: işveren bilgisi korunuyor; arayış student_profiles satırına, tamamlama öğrenciye bağlı', () => {
  expect(SEKME).toMatch(/const isveren = rol === 'company' \|\| rol === 'admin';/);
  expect(SEKME).toMatch(/İşveren ve yönetim paneli şu an yalnız stajimvar\.com'da\./);
  expect(SEKME).toMatch(/\{isveren && rol \? <Text style=\{s\.rol\}>\{ROL_METNI\[rol\]\}<\/Text> : null\}/);
  expect(SEKME).toMatch(/const arayis = useMemo\(\(\) => \(profil \? arayisDurumu\(profil\) : null\), \[profil\]\);/);
  expect(SEKME).toMatch(/\{arayis \? <ArayisKarti kullaniciId=\{kullaniciId\} ilk=\{arayis\} \/> : null\}/);
  expect(SEKME).not.toMatch(/rol === 'student' && arayis/);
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
