/**
 * Başkasının profili ve Profil v4 yerleşimi — kaynak denetimi. Düz JS:
 * tip denetimine Node tipleri eklemeden dosya okunuyor
 * (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: /kisi ekranı kendisi yazmıyor, eylemler tek bileşende
 * (KisiEylemleri) ve yalnız başkasında; takip et yok; dört durum ayrı, görünmez profilin tek cümlesi;
 * paylaşım kartında yazar dokunuşunun iki hedefi; "Ne arıyorsun?"
 * iki sütunun dar ekranda alt alta düşmesi; alt sekme listesi aynı.
 *
 * Profil v5: üst blok kendi profilindekiyle aynı bileşen (ProfilUstBlogu);
 * foto/tik/satırlar oradan, ekran yalnız veriyi veriyor.
 */
const { readFileSync, existsSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
const kod = (yol) => oku(yol).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

const KISI = kod('app/kisi/[kullaniciAdi].tsx');
const KART = kod('src/bilesenler/PaylasimKarti.tsx');
const DUZEN = kod('app/(sekmeler)/_layout.tsx');

test('rota dosyası yerinde', () => {
  expect(existsSync(join(__dirname, '..', 'app', 'kisi', '[kullaniciAdi].tsx'))).toBe(true);
});

test('ekran yazmıyor: eylemler ayrı bileşende (KisiEylemleri) ve yalnız başkasında', () => {
  for (const yasak of [/Bağlan/, /Mesaj gönder|Mesaj at|>\s*Mesaj\s*</, /Takip et/, /baglantiKur|takipEt|insert\(|update\(|upsert\(|delete\(|\.rpc\(/, /Profili Düzenle|ArayisKarti|\/profil\/cv/]) {
    expect([String(yasak), yasak.test(KISI)]).toEqual([String(yasak), false]);
  }
  expect(KISI).toMatch(/\{ogrenciZiyareti \? <KisiEylemleri /);
  /* Ekrandaki tek düğmeler: misafir için Giriş yap ve hata için Tekrar dene (BaglantiHatasi). */
  expect(KISI.match(/accessibilityRole="button"/g)).toHaveLength(1);
  expect(KISI).toMatch(/router\.push\('\/giris'\)/);
});

test('dört durum: iskelet, hata + Tekrar dene, görüntülenemiyor, profil; misafire giriş', () => {
  expect(KISI).toMatch(/icerik = <ProfilIskeleti \/>/);
  expect(KISI).toMatch(/<BaglantiHatasi tur=\{durum\.tur\} onTekrar=\{\(\) => yukle\(\)\}/);
  expect(KISI).toMatch(/\{GORUNTULENEMIYOR\}/);
  expect(KISI).toMatch(/p \? \{ durum: 'veri', profil: p \} : \{ durum: 'yok' \}/);
  expect(KISI).toMatch(/Profilleri görmek için giriş yap\./);
  expect(oku('src/veri/kisi.ts')).toMatch(/export const GORUNTULENEMIYOR = 'Bu profil görüntülenemiyor\.';/);
});

test('gösterilenler yalnız sorgunun alanları; Hakkında yalnız biyografi varsa; tik yalnız resmiMi', () => {
  expect(KISI).toMatch(/kisiProfiliOku\(ad\)/);
  /* Biyografi ortak blokta; boşsa blok satırı çizmiyor. */
  expect(KISI).toMatch(/biyografi=\{profil\.biyografi\}/);
  /* Profil v5: tik ve okul satırı ortak blokta; ekran resmiMi'yi ve (öğrenci kimliği çizilirse) okulu veriyor. */
  expect(KISI).toMatch(/resmiMi=\{profil\.resmiMi\}/);
  expect(KISI).toMatch(/okul=\{ogrenciKimligi && okul \? okul : ''\}/);
  expect(KISI).toMatch(/const bolumSinif = ogrenciKimligi \? bolumSinifMetni\(profil\) : '';/);
  expect(KISI).toMatch(/paylasimlariGetir\(profil\.profilId\)/);
  /* Boş ızgara "hiç paylaşımı yok" iddia etmiyor: RLS yalnız bakana açık olanları veriyor. */
  expect(KISI).toMatch(/Sana açık bir paylaşım yok\./);
});

test('paylaşım kartı: yazar dokunuşu kendi profilinde /profil sekmesine, başkasında /kisi/[kullaniciAdi]', () => {
  expect(KART).toMatch(/const hedef = yazarHedefi\(benimMi, paylasim\.yazar\.kullaniciAdi\);/);
  expect(KART).toMatch(/hedef\.tur === 'kendi' \? router\.navigate\('\/profil'\) : router\.push\(\{ pathname: '\/kisi\/\[kullaniciAdi\]', params: \{ kullaniciAdi: hedef\.kullaniciAdi \} \}\)/);
  /* Baş harf ve ad aynı bağlantının içinde; ⋯ menüsü dışarıda (iç içe dokunuş yok). */
  const bag = KART.slice(KART.indexOf('style={({ pressed }) => [s.yazar'), KART.indexOf('{!benimMi || kulupte ? ('));
  expect(bag).toMatch(/<KarsiGorseli/);
  expect(bag).toMatch(/\{ad\}/);
  expect(bag).not.toMatch(/Paylaşım seçenekleri/);
  expect(KART).toMatch(/disabled=\{!yazaraGit\}/);
  expect(KART).toMatch(/yazar: \{ flex: 1, minWidth: 0, minHeight: 44/);
});

/* Profil v5: aynı üst blok; düğme, arayış ve başlıktaki + burada yok; başlık mevcut yığın başlığı. */
test('Profil v5: başkasının profili aynı üst bloğu kullanıyor', () => {
  expect(KISI).toMatch(/<ProfilUstBlogu\s+ad=\{gorunenAd\}/);
  expect(KISI).toMatch(/kullaniciAdi=\{profil\.gorunenAd \? profil\.kullaniciAdi : null\}/);
  expect(KISI).not.toMatch(/ProfilFotografi|SayacSatiri|PaylasimEkle|setOptions|headerLeft|paylasim-olustur|hesap-ayarlar/);
  expect(KISI).toMatch(/<Stack\.Screen options=\{BASLIK\('Profil'\)\} \/>/);
});

test('/kisi sekme değil', () => {
  expect([...DUZEN.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1])).toEqual(['index', 'ilanlar', 'topluluk', 'rehber', 'profil']);
  /* /kisi bir sekme değil, yığın ekranı. */
  expect(DUZEN).not.toMatch(/kisi/);
});
