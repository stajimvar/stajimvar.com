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
 *
 * Profil v5 (14 Aralık 2026, referans görsel; kullanıcı kararı "Görseli
 * uygula, Ne arıyorsun? kalsın"): başlık + | logo | ☰, profil başlığında
 * zil yok; üst blok (foto solda, ad/@/sayaçlar sağda, satırlar altta)
 * başkasının profiliyle ortak ProfilUstBlogu; rol satırı ve işveren
 * kutusu profilden kalktı (panel notu Hesap ve Ayarlar'da); Profili
 * Düzenle + Özgeçmiş (CV) rol yerine student_profiles satırına bağlı.
 *
 * 25 Aralık 2026 (kullanıcı: "web sitesinin mobil arayüzü nasılsa öyle
 * yap"): yerleşim webin telefon profiline eşitlendi — satır içi sayaçlar,
 * hap anahtarlar, sekmeler Paylaşımlar | Medya | Hakkında, ortak liste
 * (ProfilListesi) ve düzenleme ekranı (app/profil/duzenle.tsx). Yetki,
 * rıza ve veri kuralları değişmedi.
 */
const { readFileSync, existsSync } = require('fs');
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
const LISTE = kod('src/bilesenler/ProfilListesi.tsx');
const SEKMELER = kod('src/bilesenler/ProfilSekmeleri.tsx');
const DUZENLE = kod('app/profil/duzenle.tsx');

test('alt sekme çubuğu: beş sekme, webin telefon sırası (25 Aralık 2026)', () => {
  const sekmeler = [...DUZEN.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]);
  expect(sekmeler).toEqual(['index', 'ilanlar', 'topluluk', 'rehber', 'profil']);
});

/*
  v3'te ☰ idi, v4'te zil + dişli. Profil v5 (referans görsel): solda "+",
  ortada logo, sağda ☰; profil başlığında zil yok (öteki sekmelerde aynen).
*/
test('Profil v5 başlığı: + | logo | ☰, zil yok; öteki sekmelerde zil aynen', () => {
  /* Genel başlıkta zil aynen (öteki sekmeler). */
  expect(DUZEN).toMatch(/screenOptions=\{\{\s*headerTitle: Logo,\s*headerTitleAlign: 'center',\s*headerRight: \(\) => <BaslikSag kullaniciId=\{kullaniciId\} \/>,/);
  const profilEkrani = DUZEN.slice(DUZEN.indexOf('name="profil"'), DUZEN.indexOf('</Tabs>'));
  /* Misafirde ☰ yok; profil başlığında zil yerine yalnız menü. */
  expect(profilEkrani).toMatch(/headerRight: kullaniciId \? ProfilMenusu : undefined/);
  expect(profilEkrani).not.toMatch(/Zil/);
  const menu = DUZEN.slice(DUZEN.indexOf('function ProfilMenusu'), DUZEN.indexOf('function BaslikSag('));
  expect(menu).not.toMatch(/Zil/);
  expect(menu).toMatch(/accessibilityLabel="Hesap ve Ayarlar"/);
  expect(menu).toMatch(/router\.push\('\/hesap-ayarlar'\)/);
  expect(menu).toMatch(/<Ionicons name="menu-outline"/);
  expect(DUZEN).not.toMatch(/settings-outline|ProfilBasligiSag/);
});

/*
  Profil v5: "+" yalnız paylaşabilene — boş ızgaradaki "Fotoğraf paylaş"
  ile aynı kapı (baslik.paylasabilir = web'in paylasabilirMi'si) ve aynı
  okuma; ekrandan çıkınca kaldırılır. Misafir dalı ProfilGorunumu'nu hiç
  bağlamıyor, dolayısıyla + da yok.
*/
test('başlıktaki + yalnız paylaşabilene: aynı paylasabilir kapısı, /paylasim-olustur', () => {
  expect(SEKME).toMatch(/const paylasabilir = baslik\?\.paylasabilir === true;/);
  expect(SEKME).toMatch(/navigation\.setOptions\(\{ headerLeft: paylasabilir \? PaylasimEkle : undefined \}\);/);
  expect(SEKME).toMatch(/return \(\) => navigation\.setOptions\(\{ headerLeft: undefined \}\);/);
  const ekle = SEKME.slice(SEKME.indexOf('function PaylasimEkle'), SEKME.indexOf('const BOS'));
  expect(ekle).toMatch(/accessibilityLabel="Paylaşım oluştur"/);
  expect(ekle).toMatch(/router\.push\('\/paylasim-olustur'\)/);
  expect(ekle).toMatch(/<Ionicons name="add"/);
  expect(OZET).toMatch(/paylasabilir: paylasabilirMi\(/);
  /* Misafir dalı ProfilGorunumu'ndan önce dönüyor. */
  const misafir = SEKME.slice(SEKME.indexOf("oturum.durum === 'misafir'"), SEKME.indexOf('<ProfilGorunumu'));
  expect(misafir).toMatch(/return \(/);
  expect(misafir).not.toMatch(/PaylasimEkle|setOptions/);
});

/*
  v3: "takipçi / takip yok". v4 (kullanıcı kararı 14 Aralık 2026): Takip
  (kişinin takip ettiği) eklendi; Takipçi hâlâ ne okunuyor ne çiziliyor.
*/
test('sayaçlar Paylaşım | Bağlantı | Takip, veriden; takipçi yok; iki profilde aynı bileşen', () => {
  for (const k of [SEKME, OZET, PARCA, KISI, LISTE]) expect(k).not.toMatch(/Takipçi|takipci/);
  expect(PARCA).toMatch(/sayac\.paylasim != null \? \{ ad: 'paylaşım', deger: sayac\.paylasim \} : null/);
  expect(PARCA).toMatch(/sayac\.baglanti != null \? \{ ad: 'bağlantı', deger: sayac\.baglanti \} : null/);
  expect(PARCA).toMatch(/sayac\.takip != null \? \{ ad: 'takip', deger: sayac\.takip \} : null/);
  /* RPC satır vermediyse (null) satır hiç çizilmez. */
  expect(PARCA).toMatch(/if \(!sayac\) return null;/);
  expect(OZET).toMatch(/takip: sayi\(satir\.takip\)/);
  expect(SEKME).toMatch(/profilSayaclariGetir\(kullaniciId\)/);
  expect(KISI).toMatch(/profilSayaclariGetir\(profil\.profilId\)/);
  /* v5: sayaç satırı ortak üst bloğun içinde; iki ekran ona aynı veriyi veriyor. */
  expect(PARCA).toMatch(/<SayacSatiri sayac=\{sayac\} \/>/);
  for (const k of [SEKME, KISI]) expect(k).toMatch(/<ProfilUstBlogu[\s\S]*?sayac=\{sayac\}/);
  expect(OZET).toMatch(/istemci\.rpc\('sosyal_sayaclar', \{ hedef: kullaniciId \}\)/);
  /* JSX metninde elle yazılmış rakam yok (ör. >17</Text>, >6 Paylaşım</Text>); "i > 0 && …" gibi ifadeler sayılmaz. */
  for (const k of [SEKME, PARCA, KISI]) expect(k).not.toMatch(/>\s*\d+[^<>{}]*<\//);
});

test('Profili düzenle düzenleme ekranına, Özgeçmiş kendi ekranına', () => {
  expect(SEKME).toMatch(/onPress=\{\(\) => router\.push\('\/profil\/duzenle'\)\}/);
  expect(SEKME).toMatch(/>\s*Profili düzenle\s*</);
  expect(SEKME).toMatch(/onPress=\{\(\) => router\.push\('\/profil\/cv'\)\}/);
  expect(SEKME).toMatch(/>\s*Özgeçmiş\s*</);
});

/* Uygulamanın yazabildiği üç bölüm içeride; ötekiler dış bağlantı olduğunu söylüyor. */
test('düzenleme ekranı: yazılabilen bölümler uygulamada, ötekiler web işaretiyle; yüzde veriden', () => {
  expect([...DUZENLE.matchAll(/hedef="([^"]+)"/g)].map((m) => m[1])).toEqual(['/profil/temel-bilgiler', '/profil/cv', '/calisma-tercihleri']);
  for (const yol of ['profil/temel-bilgiler', 'profil/cv', 'calisma-tercihleri']) expect(existsSync(join(__dirname, '..', 'app', `${yol}.tsx`))).toBe(true);
  expect(DUZENLE).toMatch(/hedef \? 'chevron-right' : 'external-link'/);
  expect(DUZENLE).toMatch(/stajimvar\.com'da açılır/);
  expect(DUZENLE).toMatch(/ogrenciVeIlerleme\(kullaniciId\)/);
  expect(DUZENLE).toMatch(/>%\{oran\}</);
  expect(DUZENLE).not.toMatch(/insert\(|update\(|upsert\(|delete\(|\.rpc\(|Yakında/);
});

test('profil içi sekmeler: Paylaşımlar | Medya | Hakkında; eğitim Hakkında içinde; başkasında aynı üçü, kendi adresinde Hakkında yok', () => {
  const adlar = (k) => [...k.matchAll(/\{ ad: '(\w+)', metin: '([^']+)'/g)].map((m) => m[2]);
  expect(adlar(SEKME)).toEqual(['Paylaşımlar', 'Medya', 'Hakkında']);
  expect(adlar(KISI)).toEqual(['Paylaşımlar', 'Medya', 'Hakkında']);
  expect(KISI).toMatch(/sekmeler=\{ogrenciZiyareti \? SEKMELER : IKI_SEKME\}/);
  expect(SEKME).toMatch(/egitimSatirlari\(profil\)/);
  expect(SEKMELER).toMatch(/accessibilityRole="tablist"/);
  expect(SEKMELER).toMatch(/accessibilityRole="tab" accessibilityState=\{\{ selected: etkin \}\}/);
  expect(SEKMELER).toMatch(/minHeight: 44/);
  /* Paylaşım kutusu yalnız kendi profilinde. */
  expect(SEKME).toMatch(/<YaziPaylasimKutusu/);
  expect(KISI).not.toMatch(/YaziPaylasimKutusu/);
});

/* Kare ve ölçüler ProfilParcalari'nda, kayan liste ProfilListesi'nde: iki profilde aynı. */
test('paylaşım ızgarası: 3 sütun kare, görünen kare indirir, dokununca ayrıntı; boş durum dürüst', () => {
  expect(PARCA).toMatch(/export const SUTUN = 3;/);
  expect(PARCA).toMatch(/Math\.floor\(\(genislik - ARA \* \(SUTUN - 1\)\) \/ SUTUN\)/);
  for (const k of [SEKME, KISI]) expect(k).toMatch(/<ProfilListesi/);
  expect(LISTE).toMatch(/i \+= SUTUN/);
  expect(LISTE).toMatch(/onViewableItemsChanged=\{gorunurlukDegisti\}/);
  expect(LISTE).toMatch(/<PaylasimKaresi [^>]*etkin=\{istenebilir\.has\(p\.id\)\}/);
  /* Akışla aynı kart; beğeni toplamı yalnız görünen kart için istenir. */
  expect(LISTE).toMatch(/<PaylasimKarti/);
  expect(LISTE).toMatch(/useEtkilesim\(kullaniciId, \{ sayilarGorunurlukle: true \}\)/);
  expect(LISTE).toMatch(/gorselEtkin=\{etkin\}/);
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
  for (const k of [SEKME, PARCA, KISI, DUZENLE]) expect(k).not.toMatch(/createSignedUrl|getPublicUrl|ImagePicker|name="add-circle|name="camera/);
  /* v5: foto ve tik ortak üst blokta; ekranlar yolu ve resmiMi'yi veriyor. */
  expect(PARCA).toMatch(/<ProfilFotografi ad=\{ad\} yol=\{avatarYolu\} boyut=\{FOTO\} \/>/);
  expect(PARCA).toMatch(/\{resmiMi \? <Ionicons name="checkmark-circle"/);
  expect(SEKME).toMatch(/avatarYolu=\{baslik\?\.avatarYolu \?\? null\}/);
  expect(SEKME).toMatch(/resmiMi=\{baslik\?\.resmiMi === true\}/);
  expect(KISI).toMatch(/avatarYolu=\{profil\.avatarYolu\}/);
  expect(OZET).toMatch(/resmiMi: sosyal\?\.resmi_mi === true/);
});

/*
  v3: arayış yalnız rol === 'student'. v4 (kullanıcı kararı): rol değil
  VERİ — kendi student_profiles satırı okunduysa (yönetici dahil) kart
  çizilir. arayis yalnız tamProfilOku satır döndürdüğünde dolu.
*/
test('roller: arayış ve düğmeler student_profiles satırına, tamamlama öğrenciye bağlı', () => {
  expect(SEKME).toMatch(/const arayis = useMemo\(\(\) => \(profil \? arayisDurumu\(profil\) : null\), \[profil\]\);/);
  expect(SEKME).toMatch(/\{arayis \? <ArayisKarti kullaniciId=\{kullaniciId\} ilk=\{arayis\} \/> : null\}/);
  expect(SEKME).not.toMatch(/rol === 'student' && arayis/);
  expect(SEKME).toMatch(/rol === 'student' \? <ProfilTamamlama kullaniciId=\{kullaniciId\} \/> : null/);
  /* ProfilTamamlama "Ne arıyorsun?"un altında. */
  expect(SEKME.indexOf('<ProfilTamamlama')).toBeGreaterThan(SEKME.indexOf('<ArayisKarti'));
});

/*
  v4'te rol satırı ("Yönetici hesabı" …) ve "İşveren ve yönetim paneli …"
  kutusu profildeydi. Profil v5 (referans görsel): ikisi de profilden
  kalktı; panel notu Hesap ve Ayarlar'da (hesap-ayarlar-kaynak.test.js).
*/
test('Profil v5: rol satırı ve işveren kutusu profil ekranında yok', () => {
  expect(SEKME).not.toMatch(/ROL_METNI|Yönetici hesabı|İşveren hesabı|s\.rol\b/);
  expect(SEKME).not.toMatch(/İşveren ve yönetim paneli/);
  expect(SEKME).not.toMatch(/bilgiKutusu/);
});

/*
  v4'te iki düğme `isveren ? null : …` ile roldeydi. Profil v5: "Ne
  arıyorsun?" gibi VERİYE bağlı — kendi student_profiles satırı
  (tamProfilOku) geldiyse, yönetici hesabında da. Sıra web'inki: arayış,
  düğmeler, tamamlama.
*/
test('Profili düzenle + Özgeçmiş student_profiles satırına bağlı; sıra arayış → düğmeler → tamamlama', () => {
  expect(SEKME).toMatch(/const profil = ogrenci\.durum === 'veri' \? ogrenci\.profil : null;/);
  expect(SEKME).toMatch(/\{profil \? \(\s*<View style=\{s\.dugmeler\}>/);
  expect(SEKME).not.toMatch(/\{isveren \? null : \(/);
  expect(SEKME).toMatch(/tamProfilOku\(kullaniciId\)/);
  expect(SEKME.indexOf("router.push('/profil/cv')")).toBeGreaterThan(SEKME.indexOf('<ArayisKarti'));
  expect(SEKME.indexOf('<ProfilTamamlama')).toBeGreaterThan(SEKME.indexOf("router.push('/profil/cv')"));
  /* Dar ekranda metin küçülür, sığmazsa düğmeler alt alta (flexWrap). */
  expect(SEKME.match(/adjustsFontSizeToFit minimumFontScale=\{0\.8\}/g)).toHaveLength(2);
  expect(SEKME).toMatch(/dugmeler: \{ flexDirection: 'row', flexWrap: 'wrap'/);
});

/*
  Üst blok: foto solda, ad ve @ yanında; altında biyografi, bilgi satırı,
  sayaçlar, rozetler (webin telefon sırası). Blok eylemsiz (başkasının
  profili de kullanıyor).
*/
test('üst blok: foto | ad, @; altında biyografi → bilgiler → sayaçlar → rozet; eylem yok', () => {
  const blok = PARCA.slice(PARCA.indexOf('export function ProfilUstBlogu'), PARCA.indexOf('export function ProfilFotografi'));
  const kimlik = blok.slice(blok.indexOf('<View style={s.kimlik}>'), blok.indexOf('{bilgiVar ?'));
  expect(kimlik).toMatch(/<ProfilFotografi[\s\S]*<View style=\{s\.kimlikMetin\}>[\s\S]*\{ad\}[\s\S]*@\{kullaniciAdi\}/);
  expect(kimlik).not.toMatch(/BilgiSatiri|SayacSatiri/);
  const sira = ['{biyografi ?', '{bilgiVar ?', '<SayacSatiri', '{kurucuAdlari.length ?'].map((x) => blok.indexOf(x));
  expect(sira.every((x) => x > 0)).toBe(true);
  expect(sira).toEqual([...sira].sort((x, y) => x - y));
  const bilgiler = blok.slice(blok.indexOf('{bilgiVar ?'));
  expect([...bilgiler.matchAll(/<BilgiSatiri simge="([\w-]+)"/g)].map((m) => m[1])).toEqual(['school-outline', 'book-outline', 'location-outline', 'calendar-outline']);
  /* Olmayan satır çizilmez. */
  for (const a of ['okul', 'bolumSinif', 'sehir', 'katilma']) expect(bilgiler).toMatch(new RegExp(`\\{${a} \\? <BilgiSatiri`));
  expect(blok).toMatch(/<Text style=\{s\.ad\} numberOfLines=\{2\}/);
  expect(blok).not.toMatch(/Pressable|router\.|onPress/);
  for (const k of [SEKME, KISI]) expect(k).toMatch(/<ProfilUstBlogu/);
  /* Rozet yalnız kurucu_uyeler kaydından. */
  expect(OZET).toMatch(/\.from\('kurucu_uyeler'\)/);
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

/*
  14 Aralık 2026 (kullanıcı isteği: tercihler uygulama içinde, kart az yer
  kaplasın): eski test tercihlerin web'e dış bağlantı olduğunu ve rıza
  metninin her zaman açık durduğunu denetliyordu. Şimdi tercih satırları
  mobil ekrana gidiyor (web adresi yok) ve rıza metni "Görünürlük
  hakkında" satırının arkasında katlanıyor — metin aynı, kaldırılmadı.
  Anahtar, güncellik şeridi ve 45 gün notu denetimleri aynen duruyor.
*/
test('Ne arıyorsun?: anahtarlar web\'in yoluyla yazıyor; tercihler uygulama içi ekrana; web adresi yok', () => {
  expect(ARAYIS).toMatch(/await arayisiCevir\(kullaniciId, d, hangi\)/);
  expect(ARAYIS).toMatch(/accessibilityRole="switch"/);
  expect(ARAYIS).toMatch(/accessibilityState=\{\{ checked: p\.acik, disabled: p\.bekliyor, busy: p\.bekliyor \}\}/);
  expect(ARAYIS).toMatch(/Evet, hâlâ arıyorum/);
  expect(ARAYIS).toMatch(/arayışın 45 gün onaylanmadığı için/);
  /* Tercih satırları: mobil rota; dış bağlantı ve web notu yok. */
  expect(ARAYIS).toMatch(/router\.push\(tur === 'staj' \? '\/tercihler\/staj' : '\/tercihler\/is'\)/);
  expect(ARAYIS).not.toMatch(/Linking|SITE_ADRESI|WEB_NOTU|open-outline|stajimvar\.com/);
  /* Web'deki gibi yalnız o arayış açıkken, "Tercihler ve gizlilik"in içinde. */
  expect(ARAYIS).toMatch(/accessibilityRole="link"/);
  expect(ARAYIS).toMatch(/const baslik = tur === 'staj' \? 'Staj tercihleri' : 'İş tercihleri';\s*return \(\s*<Pressable\s*accessibilityRole="link"\s*accessibilityLabel=\{baslik\}/);
  expect(ARAYIS).toMatch(/\{d\.stajArayan \? <TercihBaglantisi tur="staj" \/> : null\}\s*\{d\.isArayan \? <TercihBaglantisi tur="is" \/> : null\}/);
  expect(ARAYIS).toMatch(/tercih: \{ minHeight: 44,/);
  expect(ARAYIS).not.toMatch(/tercihSatirlari|TercihSatiri/);
  expect(existsSync(join(__dirname, '..', 'app', 'tercihler', '[tur].tsx'))).toBe(true);
});

/* Webin `kompakt` hâli: iki eşit hap, hapın tamamı anahtar; 36 dp + 4 + 4 hitSlop = 44 dp dokunma. */
test('arayış: iki eşit hap anahtar; cevir tek yerden; uyarılar ve rızanın özü hep görünür', () => {
  expect(ARAYIS).toMatch(/<View style=\{s\.haplar\}>\s*\{anahtar\('staj'\)\}\s*\{anahtar\('is'\)\}\s*<\/View>/);
  expect(ARAYIS).toMatch(/hap: \{ flexGrow: 1, flexBasis: 140, minHeight: 36,/);
  expect(ARAYIS).toMatch(/hitSlop=\{\{ top: 4, bottom: 4 \}\}/);
  expect(ARAYIS.match(/cevir\(tur\)/g)).toHaveLength(1);
  /* Güncellik sorusu, kapanma notu ve öz cümle katlanan bölümün DIŞINDA. */
  const katlanan = ARAYIS.indexOf('{rizaAcik ? (');
  for (const x of ["{uyarilar('staj')}", "{uyarilar('is')}", "{acikVar ? 'Açık: ' : 'Açarsan '}yalnız StajımVar’ın doğruladığı şirketler seni ilgili listede görür ve sana mesaj atabilir."]) {
    expect([x, ARAYIS.indexOf(x) > 0 && ARAYIS.indexOf(x) < katlanan]).toEqual([x, true]);
  }
});

test('arayış: rıza metninin tamamı "Tercihler ve gizlilik" arkasında katlanır', () => {
  expect(ARAYIS).toMatch(/const \[rizaAcik, setRizaAcik\] = useState\(false\);/);
  const satir = ARAYIS.slice(ARAYIS.indexOf('accessibilityState={{ expanded: rizaAcik }}'), ARAYIS.indexOf('{rizaAcik ? ('));
  expect(satir).toMatch(/onPress=\{\(\) => setRizaAcik\(\(x\) => !x\)\}/);
  expect(satir).toMatch(/rizaAcik \? 'Tercihleri gizle' : 'Tercihler ve gizlilik'/);
  /* 28 dp görünür + 8 + 8 hitSlop = 44 dp dokunma. */
  expect(satir).toMatch(/hitSlop=\{\{ top: 8, bottom: 8, left: 8, right: 8 \}\}/);
  expect(ARAYIS).toMatch(/ayrinti: \{ minHeight: 28,/);
  /* Metin aynı kartın içinde, bağlantının hemen altında; kaldırılmadı. Web sabitiyle eşitlik arayis.test.ts'te. */
  const metin = ARAYIS.slice(ARAYIS.indexOf('{rizaAcik ? ('), ARAYIS.indexOf('function TercihBaglantisi'));
  /* Satırlardan çıkan açıklama metnin başında, rıza cümlesinden AYRI Text. */
  expect(metin).toMatch(/<Text style=\{yazi\.ikincil\}>\s*"Staj arıyorum" açıksa staj arayan, "İş arıyorum" açıksa iş arayan öğrenciler listesinde görünürsün\.\s*<\/Text>\s*<Text style=\{yazi\.ikincil\}>\s*\{acikVar/);
  expect(metin).toMatch(/\{acikVar \? 'Şu an' : 'Açarsan'\} yalnızca <Text style=\{s\.kalin\}>StajımVar'ın doğruladığı şirketler<\/Text>/);
  expect(metin).toMatch(/\{PAYLASILAN\} onlara görünür/);
  expect(metin).toMatch(/45 gün yanıt vermezsen arayışın kendiliğinden kapanır\./);
});

test('tamamlama yüzdesi ana sayfayla aynı veri fonksiyonlarından', () => {
  expect(TAMAMLAMA).toMatch(/import \{ ilerlemeHedefi, profilIlerlemesi \} from '\.\.\/veri\/profil'/);
  expect(TAMAMLAMA).toMatch(/sonuc\.ilerleme\.tamam\) return null;/);
  expect(TAMAMLAMA).toMatch(/Profilin %\{oran\} tamam/);
});
