import test from 'node:test';
import assert from 'node:assert/strict';
import { darHali } from './profil-karti-kaynagi.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  BIYOGRAFI_SINIRI,
  KULLANICI_ADI_DESENI,
  biyografiHatasi,
  kullaniciAdiGecerliMi,
  kullaniciAdiHatasi,
  kullaniciAdiNormalize,
  profilYolu,
} from '../src/lib/sosyal-kullanici-adi.mjs';

/*
  SOSYAL PORTFOLYO — B AŞAMASI ARAYÜZÜ

  Bu dosyanın konusu üç şey:

  1. Kullanıcı adı kuralının veritabanındaki CHECK kısıtından AYRILMAMASI.
     Arayüz gevşek davransaydı, kullanıcı sunucunun reddedeceği bir adı
     "geçerli" görüp kaydet düğmesine basardı.

  2. Görünürlüğün bir güvenlik sınırı olduğu: sahibe özel menüler
     ziyaretçide gizlenmiyor, DOM'a HİÇ girmiyor; profilin var/yok ayrımı
     tek bir güvenli ekranın arkasında kalıyor.

  3. Arka ucu olmayan hiçbir satırın çizilmemesi. Göç dosyaları
     `highlights` tablosunu açıkça ertelemiş, mesaj ve yorum tablosu hiç
     yok; bunların arayüzde karşılığı da olmamalı — "yakında" etiketi
     dahil.

  Veritabanı hiçbir yere uygulanmadı, dolayısıyla burada gerçek sorgu
  çalıştırılmıyor. Ölçülen şey kaynak metnin kendisi.
*/

const KOK = path.resolve(import.meta.dirname, '..');
/*
  SATIR SONU NORMALLEŞTİRİLİYOR — ÖLÇÜLEN ŞEY KAYNAĞIN YAPISI

  Aşağıdaki iddiaların bir kısmı çok satırlı kalıp ölçüyor ve içlerinde
  düz `\n` geçiyor. Depo LF ile saklanıyor; ama `core.autocrlf=true`
  olan bir checkout'ta (bu depo Windows'ta öyle çalışıyor) çalışma kopyası
  CRLF oluyor. Ölçüldü: aynı kaynak, aynı yapı, dört iddia yalnızca araya
  giren `\r` yüzünden düşüyordu — dördü de `\r?\n` ile birebir eşleşti.

  Satır sonu bir ürün gerçeği değil, checkout ayarı. Kalıpları tek tek
  gevşetmek yerine metin tek yerde normalleştiriliyor: aksi halde bundan
  sonra yazılan her çok satırlı iddia aynı tuzağa yeniden düşer. İddianın
  kendisi bir şey kaybetmiyor — eşleşen metin karakteri karakterine aynı.
*/
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');

const sorgular = oku('src/lib/queries/sosyal.ts');
/*
  `SosyalProfilKurulum.tsx` BU LİSTEDEN ÇIKTI — dosya silindi.

  Ekran kullanıcıdan ad, bölüm ve görünürlük alıp `sosyal_profil_kur`
  RPC'sini çağırıyordu. 20260926050000 satırı kayıt anında SUNUCUDA
  açıyor, 20260926090000 da eksik kalanı tamamlamak için argümansız bir
  kapı veriyor: kullanıcının gireceği bir bilgi kalmadı, dolayısıyla
  soracak bir form da. Dosya ağaçta dursaydı hiçbir yerden çizilmeyen
  bir ekranın iddiaları burada ölçülmeye devam eder ve o iddialar
  üründe karşılığı olmayan bir akışı canlı gibi gösterirdi.

  Kurulum ekranına bağlı iddialar (kurulum RPC'si, kurulum hata kodları,
  kurulumdaki bölüm listesi) bu dosyadan kalktı. Kalanlar duruyor.
*/
const gorunum = darHali(oku('src/components/sosyal/SosyalProfilGorunumu.tsx'));
const menu = oku('src/components/sosyal/ProfilAyarMenusu.tsx');
const izgara = oku('src/components/sosyal/PaylasimIzgarasi.tsx');
/*
  `TopluluktaDegilUyarisi.tsx` BU LİSTEDEN ÇIKTI — dosya silindi.

  Kutu "Alan topluluğuna henüz katılmadın" diyordu ve koşulu
  `!yayinda_mi` idi. 20260926040000 o kolonun anlamını yalnız profil
  görünürlüğüne indirdi, üyeliği de `community_members`e taşıdı: cümle
  artık olmayan bir durumu anlatıyordu. Kutuyu "profilin kapalı" diye
  yeniden yazmak, kullanıcının kendi açtığı bir ayarı her açılışta
  uyarıya çevirirdi. Üyeliğin kendi ekranı var (`/topluluklar`).
*/
const topluluklar = oku('src/components/sosyal/TopluluklarSayfasi.tsx');
const arama = oku('src/components/sosyal/KullaniciArama.tsx');
/* Tek profil fotoğrafı: çizen bileşen ve kaynağı seçen yardımcı. */
const fotograf = oku('src/components/sosyal/ProfilFotografi.tsx');
const fotografKaynagi = oku('src/lib/profil-fotografi.ts');
/*
  `PortfolyoUstSatiri.tsx` BU LİSTEDEN ÇIKTI — dosya duruyor ama hiçbir
  yerden çizilmiyor. Sayaçlar, "Paylaş" ve dişli sol sütundaki kimlik
  kartına indi; ölçümleri artık `profilBasligi` ve `sayfa` üstünde.
*/
const olustur = oku('src/components/sosyal/PaylasimOlustur.tsx');
/* Beş sayaçlı şeridi çizen ui parçası: bağlantı sayacı gerçek `<a>`. */
const sayacOgesi = oku('src/ui/StatItem.tsx');
const ogrenciProfili = oku('src/components/StudentProfileView.tsx');
/* 6 Ekim 2026: "Profilini düzenle" kendi bileşeninde. */
const duzenlemeEkrani = oku('src/components/ProfilDuzenleme.tsx');
const profilBasligi = darHali(oku('src/components/ProfilBasligi.tsx'));
const sayfa = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
const duzenleme = oku('src/components/sosyal/SosyalProfilDuzenleme.tsx');
const alanlar = oku('src/components/sosyal/SosyalFormAlanlari.tsx');
/* C aşaması arayüzü. */
const bolumSecimi = oku('src/components/sosyal/BolumSecimi.tsx');
const bolumTalebi = oku('src/components/sosyal/BolumTalebi.tsx');
const baglantiDugmesi = oku('src/components/sosyal/BaglantiDugmesi.tsx');
const baglantilar = oku('src/components/sosyal/BaglantilarSayfasi.tsx');
const talepKuyrugu = oku('src/components/yonetim/BolumTalepleri.tsx');
/* Kuyruğa girişin çizildiği yer: mevcut yönetim paneli. */
const panel = oku('src/components/AdminDashboard.tsx');
const app = oku('src/App.tsx');
/* Alt gezinme çubuğu: birleşik ekranın tek girişi. */
const ustCubuk = oku('src/components/Header.tsx');
const orta = oku('functions/_middleware.ts');
const hesapSayfasi = oku('src/components/AccountSheet.tsx');
const sema = oku('supabase/migrations/20260921010000_sosyal_katman_semasi.sql');
const rls = oku('supabase/migrations/20260921020000_sosyal_katman_rls.sql');
/*
  Kurulum RPC'sinin göç dosyası artık BU DOSYADA okunmuyor: imzasını ve
  hata kodlarını ölçen iki iddia kurulum ekranıyla birlikte kalktı.
  Göç dosyası duruyor ve veritabanı tarafındaki testleri de duruyor —
  ölçümü orada yapılıyor.
*/
const tamamlamaRpc = oku('supabase/migrations/20260926090000_profilimi_tamamla.sql');
const durumRpc = oku('supabase/migrations/20260923080000_baglanti_durumu_rpc.sql');
const kararRpc = oku('supabase/migrations/20260923060000_talep_kuyrugu_karari.sql');
const kararAciklamasiRpc = oku('supabase/migrations/20260923090000_talep_karar_aciklamasi.sql');

/*
  YORUMLAR ÖLÇÜMÜN DIŞINDA

  Bu depoda yorumlar NEDEN'i anlatıyor ve bir şeyin neden ÇİZİLMEDİĞİNİ
  yazmak için o şeyin adını anmak zorundalar ("öne çıkanlar yok",
  "Bağlantıda sayacı yok"). "Şu metin ekranda geçmiyor" ölçümü yorumlara
  bakarsa, doğru yazılmış bir gerekçe testi düşürür. Bu yüzden yokluk
  ölçümleri yorumsuz kaynak üzerinde yapılıyor.
*/
function yorumsuz(kaynak) {
  return kaynak
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    /* `[^:]` öneki adres içindeki `https://` gibi dizileri korumak için. */
    .replace(/(^|[^:])\/\/.*/gm, '$1');
}

/** Bir fonksiyon gövdesini işaretten işarete kesiyor. */
function govdeAl(kaynak, baslangicIsareti, bitisIsareti) {
  const bas = kaynak.indexOf(baslangicIsareti);
  if (bas < 0) return '';
  const son = kaynak.indexOf(bitisIsareti, bas + baslangicIsareti.length);
  return son < 0 ? kaynak.slice(bas) : kaynak.slice(bas, son);
}

const SOSYAL_BILESENLER = [
  gorunum,
  menu,
  izgara,
  sayfa,
  duzenleme,
  alanlar,
  bolumSecimi,
  bolumTalebi,
  baglantiDugmesi,
  baglantilar,
];
const SOSYAL_BILESENLER_YORUMSUZ = SOSYAL_BILESENLER.map(yorumsuz);

/* ------------------------------------------------------------------ */
/*  KULLANICI ADI                                                      */
/* ------------------------------------------------------------------ */

test('arayüz deseni veritabanındaki CHECK kısıtının aynısı', () => {
  /* Kısıt şemada tek satır: username ~ '^[a-z0-9][a-z0-9._]{1,28}[a-z0-9]$' */
  assert.match(sema, /\^\[a-z0-9\]\[a-z0-9\._\]\{1,28\}\[a-z0-9\]\$/);
  assert.equal(KULLANICI_ADI_DESENI.source, '^[a-z0-9][a-z0-9._]{1,28}[a-z0-9]$');
});

test('büyük harf reddedilmiyor, küçültülüyor', () => {
  assert.equal(kullaniciAdiNormalize('  Ayse.Yilmaz '), 'ayse.yilmaz');
  assert.equal(kullaniciAdiHatasi('Ayse.Yilmaz'), null);
});

test('Türkçe karakter sebebiyle birlikte reddediliyor', () => {
  const hata = kullaniciAdiHatasi('ayşe');
  assert.ok(hata, 'Türkçe karakterli ad geçerli sayılmamalı');
  assert.match(hata, /Türkçe karakter/);

  /*
    'İ'.toLowerCase() 'i' + birleşen nokta üretiyor; küçültme tek başına
    kurtarmıyor ve bu tam olarak şemanın kapattığı tuzak.
  */
  const buyukI = kullaniciAdiHatasi('İstanbul');
  assert.ok(buyukI, 'İ ile başlayan ad geçerli sayılmamalı');
});

test('uzunluk sınırları kullanıcıya ayrı ayrı söyleniyor', () => {
  assert.match(kullaniciAdiHatasi('ab'), /en az 3/);
  assert.match(kullaniciAdiHatasi('a'.repeat(31)), /en fazla 30/);
  assert.equal(kullaniciAdiHatasi('abc'), null);
  assert.equal(kullaniciAdiHatasi('a'.repeat(30)), null);
});

test('nokta ve alt çizgi başta ya da sonda olamıyor', () => {
  assert.match(kullaniciAdiHatasi('.ayse'), /başında ya da sonunda/);
  assert.match(kullaniciAdiHatasi('ayse_'), /başında ya da sonunda/);
  assert.equal(kullaniciAdiHatasi('a.y_s.e'), null);
});

test('boşluk ve izinsiz karakter ayrı cümlelerle reddediliyor', () => {
  assert.match(kullaniciAdiHatasi('ayse yilmaz'), /boşluk/);
  assert.match(kullaniciAdiHatasi('ayse-yilmaz'), /nokta ve alt çizgi/);
  assert.match(kullaniciAdiHatasi(''), /gerekiyor/);
  assert.match(kullaniciAdiHatasi('   '), /gerekiyor/);
});

test('geçerlilik yardımcısı desenle aynı sonucu veriyor', () => {
  for (const ad of ['ayse', 'a1.b2_c3', 'x'.repeat(30), 'ab', '.a', 'a_', 'ayşe', '']) {
    assert.equal(
      kullaniciAdiGecerliMi(ad),
      KULLANICI_ADI_DESENI.test(kullaniciAdiNormalize(ad)),
      `desenle ayrışan girdi: ${JSON.stringify(ad)}`,
    );
  }
});

test('biyografi sınırı şemadaki uzunlukla aynı', () => {
  assert.match(sema, /length\(biyografi\) <= 300/);
  assert.equal(BIYOGRAFI_SINIRI, 300);
  assert.equal(biyografiHatasi('a'.repeat(300)), null);
  assert.match(biyografiHatasi('a'.repeat(301)), /en fazla 300/);
});

test('profil adresi tek yerden üretiliyor', () => {
  assert.equal(profilYolu('ayse'), '/profil/ayse');
});

/* ------------------------------------------------------------------ */
/*  SORGULAR                                                           */
/* ------------------------------------------------------------------ */

test('sahiplik kullanıcı adından değil oturum kimliğinden okunuyor', () => {
  /*
    Kendi profilini okuyan sorgu kimliği OTURUMDAN alıyor. Kullanıcı
    adıyla sorgulasaydı, adres çubuğuna başkasının adını yazan kişi
    "böyle bir profil var mı" cevabını sorgunun boş dönüp dönmemesinden
    okurdu.
  */
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function kendiSosyalProfiliGetir',
    'export async function sosyalProfilimiTamamla',
  );
  assert.ok(govde.length > 0, 'kendi profil fonksiyonu bulunamadı');
  assert.match(govde, /\.eq\('profile_id', kullaniciId\)/);
  assert.doesNotMatch(govde, /username/);
});

test('ziyaretçi profili de profile_id ile okunuyor; ad yalnız kimliğe çevriliyor', () => {
  /*
    Rotadaki ad tek başına bir profil getirmiyor: önce RLS'e tabi bir
    sorguyla kimliğe çevriliyor (görünmeyen profil için sıfır satır),
    sonra profil o kimlikle okunuyor. Böylece ziyaretçi yolu ile sahip
    yolu aynı kapıdan geçiyor.
  */
  const cevrim = govdeAl(
    yorumsuz(sorgular),
    'export async function sosyalProfilKimligiGetir',
    'export async function sosyalProfiliGetir',
  );
  assert.ok(cevrim.length > 0, 'kullanıcı adı → kimlik çevrimi bulunamadı');
  /* Çevrim YALNIZ kimliği okuyor: profilin geri kalanı bu sorgudan gelmiyor. */
  assert.match(cevrim, /\.select\('profile_id'\)/);
  assert.match(cevrim, /\.eq\('username', kullaniciAdiNormalize\(kullaniciAdi\)\)/);
  assert.match(cevrim, /return data\?\.profile_id \?\? null;/);

  const okuma = govdeAl(
    yorumsuz(sorgular),
    'export async function sosyalProfiliGetir',
    'export async function kendiSosyalProfiliGetir',
  );
  assert.ok(okuma.length > 0, 'ziyaretçi profil okuması bulunamadı');
  assert.match(okuma, /\.eq\('profile_id', profilId\)/);
});

test('sektör listesi kapalı: aktif olanlar sıraya göre', () => {
  assert.match(sorgular, /\.from\('sectors'\)/);
  assert.match(sorgular, /\.eq\('aktif', true\)/);
  assert.match(sorgular, /\.order\('sira', \{ ascending: true \}\)/);
});

test('social_profiles üzerinden sectors gömmesi FK ipucusuz geçmiyor', () => {
  /*
    KÖK NEDEN, canlıda ölçüldü: 20260926030000 ile gelen
    `community_members(profile_id, sector_id)` PostgREST için
    social_profiles ↔ sectors arasında ikinci bir yol açtı. İpucusuz
    `sectors ( ad )` HTTP 300 / PGRST201 döndürdü ve /cv "Portfolyon
    alınamadı" ekranına düştü; `sectors!social_profiles_sector_id_fkey ( ad )`
    200. Bu iddia ipucunun "gereksiz" diye silinmesini kaynak düzeyinde
    yakalıyor. `departments ( ad )` tek yollu (ölçüldü: 200), kapsam dışı.
  */
  assert.doesNotMatch(yorumsuz(sorgular), /sectors\s*\(/);
  assert.ok(
    (yorumsuz(sorgular).match(/sectors!social_profiles_sector_id_fkey\s*\(\s*ad\s*\)/g) ?? []).length >= 2,
    'PROFIL_KOLONLARI ve bağlantı listesi: iki gömme de ipuçlu olmalı',
  );
});

/*
  KURULUM RPC'SİNİN ÜÇ İDDİASI BURADAN KALKTI

  Üçü de `SosyalProfilKurulum` ekranını ve `sosyalProfilKur` sarmalayıcısını
  ölçüyordu: topluluğa katılma onay kutusunun kapalı başladığını, RPC
  gövdesinde alan kimliği olmadığını ve kurulum hata kodlarının ayrı
  cümlelere çevrildiğini. Ekran silindi, sarmalayıcı da silindi (hiçbir
  yerden çağrılmıyordu). Ölçülecek kod kalmadığı için iddialar da
  kalktı — duran bir iddia, olmayan bir akışın hâlâ ölçüldüğünü
  söylerdi. `sosyal_profil_kur` fonksiyonu VERİTABANINDA duruyor ve
  ölçümü veritabanı testlerinde.
*/

test('bölüm kataloğu kapalı liste: aktif olanlar sıraya göre', () => {
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function bolumleriGetir',
    'export interface SosyalProfil',
  );
  assert.ok(govde.length > 0, 'bölüm listesi fonksiyonu bulunamadı');
  assert.match(govde, /\.from\('departments'\)/);
  assert.match(govde, /\.eq\('aktif', true\)/);
  assert.match(govde, /\.order\('sira', \{ ascending: true \}\)/);
});

test('görünürlük yalnız yayinda_mi yazıyor ve kendi satırıyla sınırlı', () => {
  /*
    Kimlik OTURUMDAN geliyor. Gövdeye `username` ya da `sector_id`
    girseydi, görünürlük düğmesi kalıcı adresi ve görünürlük sınırını
    değiştirebilen ikinci bir yol olurdu.
  */
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function sosyalProfilGorunurluguAyarla',
    'export interface SosyalDuzenlemeGirdisi',
  );
  assert.ok(govde.length > 0, 'görünürlük fonksiyonu bulunamadı');
  assert.match(govde, /update\(\{ yayinda_mi: yayindaMi \}\)/);
  assert.match(govde, /\.eq\('profile_id', kullaniciId\)/);
  assert.doesNotMatch(govde, /username/);
  assert.doesNotMatch(govde, /sector_id/);
  /* Hata yutulmuyor: kısıt adı okunuyorsa ayrı cümle, gerisi genel yola. */
  assert.match(govde, /'23514'/);
  assert.match(govde, /hata\('Profil görünürlüğü değiştirilemedi', error\)/);
});

test('görünürlük çift yönlü: sabit true yazan ikinci bir yol yok', () => {
  /*
    Yayımla ve yayından kaldır aynı tek kolonu yazıyor. İki ayrı fonksiyon
    olsaydı biri değiştiğinde öteki sessizce geride kalırdı; sabit `true`
    ise yayından kaldırmayı imkânsız kılardı.
  */
  const temiz = yorumsuz(sorgular);
  assert.match(temiz, /sosyalProfilGorunurluguAyarla\(\n?\s*kullaniciId: string,\n?\s*yayindaMi: boolean,/);
  assert.doesNotMatch(temiz, /yayinda_mi: true/);
  assert.doesNotMatch(temiz, /sosyalProfilYayimla|sosyalProfilYayindanKaldir/);
});

test('23514 tek başına özel cümleye ayrılmıyor: kısıt adı okunuyor', () => {
  /*
    23514 yalnızca "bir CHECK ihlal edildi" demek; hangi kısıt olduğunu
    söylemez. Koda bakıp kesin cümle kurmak, kullanıcıya yanlış alanı
    düzelttirmek olurdu.
  */
  const temiz = yorumsuz(sorgular);
  const dallar = temiz.match(/error\.code === '23514'\)[\s\S]{0,120}?;/g) ?? [];
  assert.equal(
    dallar.length,
    3,
    'düzenleme, görünürlük ve talep açma: üç doğrudan yazma yolu da 23514 görüyor',
  );
  for (const dal of dallar) {
    assert.match(dal, /kisitHatasi\(error\)/);
    /* Kod tek başına cümle kurmuyor: cümle kısıt adına bakan yardımcıdan. */
    assert.doesNotMatch(dal, /new SosyalHata\(/);
  }
  assert.match(temiz, /kisitAdiVarMi\(error, 'yayin_icin_kimlik_sart'\)/);
  assert.match(temiz, /'Kullanıcı adı ve alan tamamlanmadan profil yayımlanamıyor\.'/);
  assert.match(temiz, /'Bilgilerini kontrol edip tekrar dene\.'/);
});

test('adı bilinmeyen CHECK kısıtları tahmin edilmiyor', () => {
  /*
    `username` ve `biyografi` kısıtları göçte İSİMSİZ; adlarını Postgres
    üretiyor. Tahmin edilmiş bir adla eşleşme kurmak, doğrulanmamış bir
    varsayıma göre kesin cümle kurmak olurdu.
  */
  assert.doesNotMatch(sorgular, /social_profiles_username_check|social_profiles_biyografi_check/);
  /* Kaldırılan iki tahmin cümlesi geri gelmiyor. */
  assert.doesNotMatch(yorumsuz(sorgular), /Kullanıcı adını ve biyografiyi kontrol et/);
  assert.doesNotMatch(yorumsuz(sorgular), /300 karakteri aşmamalı/);
});

test('düzenleme kullanıcı adına ve sektöre dokunmuyor', () => {
  const govde = sorgular.slice(
    sorgular.indexOf('export async function sosyalProfilGuncelle'),
    sorgular.indexOf('// ------------------------------------------------------------------ Sayaçlar'),
  );
  assert.ok(govde.length > 0, 'güncelleme fonksiyonu bulunamadı');
  assert.doesNotMatch(govde, /username/);
  assert.doesNotMatch(govde, /sector_id/);
});

test('sayaçlar RPC üzerinden ve sıfır satır sıfır sayı sayılmıyor', () => {
  assert.match(sorgular, /rpc\('sosyal_sayaclar', \{ hedef: profilId \}\)/);
  assert.match(sorgular, /if \(!satir\) return null;/);
  /* Fonksiyon RLS göçünde ve iki sütun döndürüyor: paylasim, baglanti. */
  assert.match(rls, /returns table \(paylasim integer, baglanti integer\)/);
});

test('hata yutulmuyor: boş liste ile hata ayrı', () => {
  assert.match(sorgular, /if \(error\) hata\(/);
  /* Hata durumunda boş dizi döndüren bir dal olmamalı. */
  assert.doesNotMatch(sorgular, /catch[\s\S]{0,80}return \[\];/);
});

test('arşiv ile yayındaki paylaşımlar aynı listede karışmıyor', () => {
  assert.match(sorgular, /secenek\.arsiv[\s\S]{0,80}not\('archived_at', 'is', null\)/);
  assert.match(sorgular, /is\('archived_at', null\)/);
});

/* ------------------------------------------------------------------ */
/*  DİŞLİ MENÜSÜ                                                       */
/* ------------------------------------------------------------------ */

test('menüde yalnız gerçekten çalışan satırlar var', () => {
  /*
    Paylaşma istemci tarafı, altyapı gerektirmiyor. Görünürlük tek kolonu
    yazan gerçek bir sorguya bağlı. Fotoğraf satırları da gerçek: biri
    yükleme ekranını açıyor, öteki `avatar_path`i null'a çekiyor —
    ikisinin de arka ucu 20260924040000 ile geldi.

    Düzenleme satırı KOŞULLU ve yalnız birleşik ekranda (`/cv`)
    veriliyor: orada profil sunumunun üst bloğu hiç çizilmiyor (kimlik
    alanları sol sütunda), yani ana düğmenin evi kalmıyor. Üst bloğu
    çizen çağıran eylemi VERMİYOR ve satır orada diziye hiç girmiyor —
    aynı işin iki girişi hâlâ yok.

    BEĞENDİKLERİM / KAYDEDİLENLER / ARŞİV ARTIK GERÇEK: beğen ve kaydet
    düğmeleri paylaşımın ayrıntı katmanında çalışıyor, arşivden geri
    yükleme de `archived_at = null` yazan gerçek bir sorgu
    (20260925010000 sahibin kendi arşivini okumasını açtı). Üçü de
    KOŞULLU: eylem verilmediğinde diziye hiç girmiyorlar ve eylem yalnız
    sahip dalında veriliyor.

    Sayı SEKİZ: düzenleme, iki fotoğraf satırı ve üç liste satırı
    koşullu; fotoğrafı olmayan bir ziyaretçide bu menü zaten hiç
    çizilmiyor.
  */
  assert.match(menu, /etiket: 'Profil bağlantısını paylaş'/);
  assert.match(menu, /etiket: gorunurlukEtiketi/);
  assert.match(menu, /'Profil fotoğrafını değiştir'/);
  assert.match(menu, /'Profil fotoğrafını kaldır'/);
  /* Satır KOŞULLU: eylem verilmediğinde diziye hiç girmiyor. */
  assert.match(menu, /\.\.\.\(onDuzenle\s*\n?\s*\? \[/);
  assert.match(menu, /etiket: 'Sosyal profili düzenle'/);
  /* Üst bloğu çizen sunum eylemi VERMİYOR: aynı işin iki girişi yok. */
  assert.doesNotMatch(gorunum, /onDuzenle=\{onDuzenle\}/);
  /* `Oge` arayüzündeki `etiket: string;` sayılmıyor: o bir satır değil, bir tür. */
  assert.equal((menu.match(/\n\s*etiket: (?!string)/g) ?? []).length, 8);
});

test('görünürlük öğesinin etiketi duruma göre değişiyor', () => {
  /*
    Açık profilde "Profili herkese aç" yazsaydı, satır kullanıcıya
    olmayan bir durum anlatırdı. Dört etiketin dördü de kaynakta ve
    dördü de GÖRÜNÜRLÜĞÜ anlatıyor; üyelik başka bir ekranın işi. Kod
    adı (`yayindaMi`) şemadaki `yayinda_mi` ile aynı kalıyor.
  */
  assert.match(menu, /'Profili gizle'/);
  assert.match(menu, /'Profili herkese aç'/);
  assert.match(menu, /'Gizleniyor…'/);
  assert.match(menu, /'Açılıyor…'/);
  assert.match(menu, /yayindaMi\s*\n?\s*\?/);
});

test('gönderim sırasında görünürlük öğesi gerçekten kilitli', () => {
  /*
    Kilit yalnız metin olsaydı çift tıklama ikinci bir istek atardı.
    `disabled` iki sunumda da uygulanıyor: açılır menü ve alttan panel
    aynı öğeyi farklı davranışla çizmemeli.
  */
  assert.match(menu, /pasif\?: boolean;/);
  assert.match(menu, /pasif: gorunurlukGonderiliyor/);
  assert.equal((menu.match(/disabled=\{oge\.pasif\}/g) ?? []).length, 2);
  /* Kilitli öğe odak sırasından kendiliğinden çıkıyor. */
  assert.match(menu, /button:not\(\[disabled\]\)/);
});

test('öne çıkanlar arayüzde hiç yok — tablosu da yok', () => {
  /* Şema bu tabloyu açıkça ertelemiş; boş bir alan da bir vaat olurdu. */
  assert.match(sema, /ÖNE ÇIKANLAR — BU AŞAMADA YOK/);
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /Öne çıkan/);
    assert.doesNotMatch(kaynak, /highlight/i);
  }
});

test('beğeni, kaydetme ve arşiv satırları KOŞULLU; gizlilik hâlâ yok', () => {
  /*
    Üç satırın da arka ucu artık tam: `post_likes` ve `post_saves`
    düğmeleri ayrıntı katmanında, arşiv geri yüklemesi de `archived_at`
    kolonunu yazıyor. Üçü de eylem VERİLDİĞİNDE diziye giriyor ve eylem
    yalnız sahip dalında veriliyor — `disabled` bırakılmış bir satır,
    hiçbir zaman çalışmayacak bir eylemin adını ekranda tutardı.

    "Gizlilik" hâlâ yok: ne ekranı ne kolonu var.
  */
  assert.match(menu, /\.\.\.\(onBegendiklerim\s*\n?\s*\?/);
  assert.match(menu, /\.\.\.\(onKaydedilenler\s*\n?\s*\?/);
  assert.match(menu, /\.\.\.\(onArsiv\s*\n?\s*\?/);
  assert.doesNotMatch(menu, /etiket: 'Gizlilik/);
});

test('yorum ve profil şikâyeti hiçbir yerde yok; engelleme yalnız onaylı menüde', () => {
  /*
    Bağlantı akışı C'de AÇILDI, o yüzden "Bağlantı kur" artık meşru bir
    satır. Profil şikâyeti hâlâ yok (mesaj şikâyeti `mesaj/` altında).

    ENGELLEME AÇILDI (8 Aralık 2026, kullanıcı kararı, 20270225010000):
    "Engelle" yalnız `EngelMenusu`nde ve onay adımıyla; başka bir sosyal
    bileşen kendi engel düğmesini çizmiyor.
  */
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    /* Mesaj düğmesinin metni erişime göre (8 Aralık 2026): "Mesaj gönder" / "Mesaj isteği gönder" meşru. */
    assert.doesNotMatch(kaynak, /Şikâyet|Şikayet et/);
    assert.doesNotMatch(kaynak, /etiket: 'Engelle'|>\s*Engelle\s*</);
  }
});

test('takip TEK YÖNLÜ: öğrenci profilinde "Takip et" yok, "takip" sayacı var', () => {
  /*
    Karar (18 Eylül 2026): takip yalnız ŞİRKET sayfasına (öğrenci→şirket,
    şirket→şirket). Öğrenci profili hedef olamıyor — sunucu
    `takip_edilebilir` ile reddediyor — ve düğme öğrenci bileşenlerinin
    hiçbirinde çizilmiyor. Bağlantı yine karşılıklı ve onaylı; takip
    onun yerine geçmiyor.
  */
  for (const kaynak of [...SOSYAL_BILESENLER_YORUMSUZ, yorumsuz(talepKuyrugu)]) {
    assert.doesNotMatch(kaynak, /Takip et\b|Takip ediliyor|TakipDugmesi/);
  }
  /*
    Sayı herkese açık: takip edilen şirket sayısı ziyaretçi görünümünde
    de çiziliyor; LİSTE değil.

    ETİKET KÜÇÜK HARF (kullanıcı kararı, 20 Eylül 2026: "tüm profil
    görüntüleri şirket gibi olsun"). Şirket profili ve `/cv` kartı zaten
    küçük harfle yazıyordu; büyük harfle başlayan tek ekran ziyaretçi
    profiliydi.
  */
  assert.match(gorunum, /<Sayac etiket="takip" deger=\{sayaclar\.takip\} \/>/);
  assert.doesNotMatch(gorunum, /takipEttiklerim|takip_ettiklerim/);
  /* Takip düğmesi şirket sayfasında ve bakanın kimliğini sayfa veriyor. */
  assert.match(sayfa, /bakanId=\{kullaniciId\}\s*onPaylasimlariYenile/);
  assert.match(durumRpc, /TAKİPÇİ \/ TAKİP EDİLEN YOK/);
});

test('menü klavyeyle kapanıyor ve odak tetikleyiciye dönüyor', () => {
  assert.match(menu, /olay\.key === 'Escape'/);
  assert.match(menu, /tetikRef\.current\?\.focus\(\)/);
  assert.match(menu, /aria-modal="true"/);
  assert.match(menu, /aria-haspopup="menu"/);
});

test('öğeye basınca da odak tetikleyiciye dönüyor, sayfanın başına değil', () => {
  /*
    `ogeyeBas` odağı hiçbir yere bağlamayan `setAcik(false)` çağırıyordu:
    yerel ölçümde menü öğesine tıklandıktan sonra document.activeElement
    BODY oluyordu. Klavye ve okuyucu kullanıcısı sayfanın başına düşüp
    eylemin role="status" bildirimini bulamıyordu. Escape yolu aynı hataya
    düşmüyordu çünkü o `kapat()` çağırıyor — fark tam olarak bu satırdı.
  */
  const govde = govdeAl(yorumsuz(menu), 'const ogeyeBas', 'const acilirMenu');
  assert.ok(govde.length > 0, 'ogeyeBas bulunamadı');
  assert.match(govde, /kapat\(\);/);
  assert.doesNotMatch(govde, /setAcik\(false\)/);
  /* Odak, eylemin tetiklediği yeniden çizimden sonra uygulanmalı. */
  assert.ok(govde.indexOf('kapat();') < govde.indexOf('oge.calistir();'));

  /* Odağı bir sonraki kareye bırakan kalıp yerinde duruyor. */
  assert.match(
    yorumsuz(menu),
    /const kapat = React\.useCallback\(\(\) => \{\s*setAcik\(false\);\s*window\.requestAnimationFrame\(\(\) => tetikRef\.current\?\.focus\(\)\);/,
  );

  /* Masaüstü menüsü ile alttan panel aynı yolu paylaşıyor: ikinci kod yolu yok. */
  assert.equal((menu.match(/onClick=\{\(\) => ogeyeBas\(oge\)\}/g) ?? []).length, 2);
});

test('masaüstü menüsü ile alttan panel aynı anda çizilmiyor', () => {
  /*
    İki kopya bırakmak, alttan açılan panelin odak tuzağını masaüstünde de
    kurmak ve odağı görünmeyen bir panele göndermek olurdu.
  */
  assert.match(menu, /matchMedia\('\(min-width: 1024px\)'\)/);
  assert.match(menu, /genisEkran \? acilirMenu : altPanel/);
});

test('dokunma hedefi ve odak halkası menüde kalıbı izliyor', () => {
  assert.match(menu, /min-h-11/);
  assert.match(menu, /h-11 w-11/);
  assert.match(menu, /ODAK_HALKASI/);
});

/* ------------------------------------------------------------------ */
/*  PROFİL GÖRÜNÜMÜ                                                    */
/* ------------------------------------------------------------------ */

test('sahibe özel her şey sahibiMi koşulunun içinde', () => {
  assert.match(gorunum, /\{sahibiMi && onPaylas && onGorunurluk && \(/);
  /*
    EYLEM SATIRI TEK KAPININ ARKASINA GEÇTİ (20 Eylül 2026)

    "Fotoğraf paylaş" ve "Profili düzenle" ayrı ayrı `{sahibiMi && …}`
    ile çiziliyordu. Öğrenci profili şirket profilinin kalıbına
    uyarlanınca (kullanıcı isteği) ikisi TEK ızgarayı paylaşmaya başladı
    ve `sahibiMi` kapısı tek tek düğmelerden ızgaranın kendisine taşındı.

    İddia bu yüzden dize değil KAPSAMA ölçüyor: iki koşul da kapının
    İÇİNDE mi. Kapı dışına taşınan bir düğme burada düşer — korunan
    şey aynı, ziyaretçinin DOM'una sahibe özel hiçbir şey girmemeli.
  */
  assert.match(
    gorunum,
    /\{sahibiMi && \(onDuzenle \|\| \(profil\.yayindaMi && profil\.sektorId && onPaylasimOlustur\)\) && \(/,
  );
  const eylemSatiri = govdeAl(
    gorunum,
    '{sahibiMi && (onDuzenle ||',
    '{/* Sahibe özel hata cümleleri',
  );
  assert.ok(eylemSatiri.length > 0, 'sahibin eylem satırı bulunamadı');
  assert.match(eylemSatiri, /\{onDuzenle && \(/);
  /*
    PAYLAŞ DÜĞMESİNİN KOŞULU DEĞİŞMEDİ: sunucudaki
    `sosyal_paylasim_baslat` taslağı yalnız `yayinda_mi` VE `sector_id
    is not null` iken açıyor; düğmeyi bundan daha geniş bir koşulla
    çizmek, her basışta reddedilen bir eylem sunmak olurdu.
  */
  assert.match(eylemSatiri, /\{profil\.yayindaMi && profil\.sektorId && onPaylasimOlustur && \(/);
  /* CSS ile gizleme yok: gizlenmiş düğme klavyeyle bulunur. */
  assert.doesNotMatch(gorunum, /hidden.*ProfilAyarMenusu/);
});

test('üç profil ekranı aynı kalıbı paylaşıyor: kap sınıfları birebir', () => {
  /*
    REFERANS DEĞİŞTİ — kullanıcı kararı 24 Eylül 2026: X web profili
    ("stajımvar web profili x in profille girince olan web arayuzune
    uyarla"). 20 Eylül kararı ("tüm profil görüntüleri şirket gibi
    olsun") AYNEN geçerli: üç ekran aynı kalıbı paylaşıyor. Değişen
    yalnız kalıbın referansı — şirket profili yerine X'in masaüstü profili:

      kapak bandı → avatar solda banda biniyor, sağda hap sırası (alt
      hiza) → ad + tik, @ad → biyografi → ikonlu meta satırı → satır içi
      sayaçlar. Her şey sola yaslı; ortalanmış `max-w-2xl` sütunu yok.

    İLKE AYNI: üç ekran tek tek doğru görünebilir ama zamanla ayrışırlar.
    Bu yüzden iddia "benzer mi" diye bakmıyor, DİZEYİ ölçüyor. Dizeler
    artık tek modülde (`ProfilKimlikKalibi`); test (1) dizelerin kendisini,
    (2) üç ekranın da onları o modülden içe aktarıp kullandığını, (3)
    hiçbirinin kendi kopyasını yazmadığını ölçüyor. Biri kendi hap
    dizesini yazarsa test düşer.
  */
  const sirket = oku('src/sirket/SirketProfilGorunumu.tsx');
  const cvKarti = darHali(oku('src/components/ProfilBasligi.tsx'));
  const kalip = oku('src/components/sosyal/ProfilKimlikKalibi.tsx');
  const ekranlar = { sirket, ziyaretci: gorunum, cv: cvKarti };

  /* 1. Kalıbın dizeleri. */
  assert.match(kalip, /export const KIMLIK_BANDI = 'px-4 pb-4 sm:px-6 sm:pb-5';/);
  assert.match(kalip, /export const AVATAR_SATIRI = 'flex items-end justify-between gap-3';/);
  assert.match(kalip, /export const HAP_SIRASI = 'flex min-w-0 flex-wrap items-center justify-end gap-1.5 pt-3';/);
  assert.match(kalip, /export const AVATAR_BINMESI = 'relative shrink-0 self-start -mt-10 sm:-mt-14 lg:-mt-18';/);
  assert.match(kalip, /export const META_SATIRI = 'mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600';/);
  assert.match(kalip, /export const SAYAC_SATIRI = 'mt-1 flex flex-wrap items-center gap-x-5';/);
  assert.match(kalip, /export const SAYAC_OGESI = 'inline-flex min-h-11 items-center gap-1 text-sm';/);
  /*
    23 Aralık 2026 (kullanıcı isteği): öğrencinin iki ekranı `lg` altında
    sıkı yerleşimde; ortak dizelerin ÜSTÜNE yalnız `max-lg:`/`max-sm:` ekliyor.
    Avatar 72 / 144; şirket 80/112/144'te kaldı.
  */
  assert.match(kalip, /export const OGRENCI_AVATAR_SATIRI = `\$\{AVATAR_SATIRI\} max-lg:contents`;/);
  assert.match(kalip, /export const OGRENCI_AVATAR_OLCUSU = 'h-18 w-18 [^']*lg:h-36 lg:w-36/);
  for (const ad of ['KIMLIK_BANDI', 'HAP_SIRASI', 'META_SATIRI', 'SAYAC_SATIRI']) {
    const dize = kalip.match(new RegExp(`export const OGRENCI_${ad} = \`\\$\\{${ad}\\} ([^\`]+)\`;`));
    assert.ok(dize, `OGRENCI_${ad} ortak dizeden türemeli`);
    for (const sinif of dize[1].split(' ')) assert.match(sinif, /^max-(lg|sm):/, `${ad}: geniş ekranı değiştiren ek ${sinif}`);
  }
  /* Haplar X'teki gibi `rounded-full`; dokunma hedefi 44 piksel. */
  for (const ad of ['HAP', 'HAP_BIRINCIL']) {
    const dize = kalip.match(new RegExp(`^export const ${ad} = \`([^\`]+)\`;$`, 'm'));
    assert.ok(dize, `${ad} sabiti bulunamadı`);
    assert.match(dize[1], /min-h-11/, `${ad} min-h-11 taşımalı`);
    assert.match(dize[1], /rounded-full/, `${ad} hap olmalı`);
    assert.match(dize[1], /ODAK_HALKASI/, `${ad} odak halkası taşımalı`);
  }
  assert.match(kalip, /export const IKON_HAP = `inline-flex h-11 w-11 [^`]*rounded-full/);
  /* Meta ikonu tek başına bilgi taşımıyor. */
  assert.match(kalip, /<Ikon aria-hidden className="h-4 w-4 shrink-0 text-gray-500" \/>\n\s*<span className="sr-only">\{etiket\}: <\/span>/);

  /* 2. Üç ekran da aynı modülü içe aktarıyor ve kapları kullanıyor. */
  for (const [ad, kaynak] of Object.entries(ekranlar)) {
    assert.match(kaynak, /from '[./]+(components\/)?sosyal\/ProfilKimlikKalibi';|from '\.\/ProfilKimlikKalibi';/, `${ad}: kalıp içe aktarılmıyor`);
    for (const kap of ['KIMLIK_BANDI', 'AVATAR_SATIRI', 'HAP_SIRASI', 'META_SATIRI', 'SAYAC_SATIRI']) {
      const beklenen = ad === 'sirket' ? kap : `OGRENCI_${kap}`;
      /* Ziyaretçide sayaç satırı bir değişkende: telefonda ortak başlığın sınıfı (29 Aralık 2026). */
      const kullaniliyor = kaynak.includes(`className={${beklenen}}`) || (ad === 'ziyaretci' && kap === 'SAYAC_SATIRI' && /const sayacSinifi = telefonda \? SAYAC_SATIRI : OGRENCI_SAYAC_SATIRI;/.test(kaynak));
      assert.ok(kullaniliyor, `${ad}: ${beklenen} kullanılmıyor`);
    }
    assert.match(kaynak, /className=\{HAP\}|className=\{`\$\{HAP\} /, `${ad}: çerçeveli hap yok`);
    /* Şirkette kapak/bant kimlik bandından ÖNCE; öğrencide kapak yok (29 Aralık 2026). */
    if (ad === 'sirket') {
      const bant = Math.max(kaynak.indexOf('<KapakFotografi'), kaynak.indexOf('${KAPAK_SINIFI}'));
      assert.ok(bant > 0 && bant < kaynak.indexOf('className={KIMLIK_BANDI}'), 'sirket: bant kimliğin üstünde değil');
    } else {
      assert.ok(!yorumsuz(kaynak).includes('KapakFotografi'), `${ad}: öğrenci kapağı çiziliyor`);
    }
    /* 3. Kendi kopyası yok: eski 48 piksellik blok düğme ve ortalı sütun kalktı. */
    assert.doesNotMatch(yorumsuz(kaynak), /^const (BIRINCIL|HAP|HAP_BIRINCIL|IKON_HAP) = /m, `${ad}: kalıbın dizesi yerelde yeniden yazılmış`);
    assert.doesNotMatch(yorumsuz(kaynak), /mx-auto flex max-w-2xl flex-col/, `${ad}: ortalanmış sütun geri gelmiş`);
    assert.doesNotMatch(yorumsuz(kaynak), /grid-cols-3 border-t border-gray-100 pt-3/, `${ad}: eski sayaç ızgarası geri gelmiş`);
    /* Daire ölçüsü: şirkette 80/112/144, öğrencide ortak sabit. */
    assert.ok(
      ad === 'sirket' ? /h-20 w-20[^"']*sm:h-28 sm:w-28[^"']*lg:h-36 lg:w-36/.test(kaynak) : /[{(]OGRENCI_AVATAR_OLCUSU[},]/.test(kaynak),
      `${ad}: daire ölçüsü ayrışmış`,
    );
    /* Avatar/logo banda beyaz ayraçla biniyor (öğrencide yalnız telefon başlığında). */
    assert.match(kaynak, /ring-4 ring-white/, `${ad}: beyaz halka yok`);
  }
  /*
    Binme payı yalnız şirkette: öğrenci kapağı kalktı (29 Aralık 2026),
    telefondaki marka bandının payı `ProfilTelefonBasligi`nde.
  */
  assert.ok(sirket.includes('className={AVATAR_BINMESI}'));

  /*
    ZİYARETÇİ EYLEMLERİ — X mobil kalıbı (kullanıcı ekran görüntüsü, 24
    Eylül 2026).

    ESKİ ŞART: ziyaretçinin tek eylemi (öğrencide bağlantı düğmesi,
    şirkette takip yuvası) avatar satırının hap sırasında.
    YENİ ŞART: avatar satırında ziyaretçiye yalnız yuvarlak "Profili
    paylaş" ikonu; bağlantı / takip hapı ve (verilirse) Mesaj sayaçların
    ALTINDAKİ tam genişlik eylem satırında (`ZIYARETCI_EYLEMLERI`), iki
    ekranda da aynı kap. `/cv` sahibin kendi ekranı — orada ziyaretçi
    eylemi YOK, bu yüzden bu iddia iki ekranda. Sahip dalları değişmedi.
  */
  const hapSirasi = (kaynak) =>
    kaynak.slice(kaynak.search(/<div className=\{(OGRENCI_)?HAP_SIRASI\}>/), kaynak.search(/className=\{(OGRENCI_)?META_SATIRI\}/));
  assert.match(hapSirasi(gorunum), /\{!sahibiMi && onPaylas && <PaylasIkonDugmesi onPaylas=\{onPaylas\} \/>\}/);
  assert.match(hapSirasi(sirket), /\{!sahip && onPaylas && <PaylasIkonDugmesi onPaylas=\{onPaylas\} \/>\}/);
  assert.doesNotMatch(hapSirasi(gorunum), /<BaglantiDugmesi/);
  assert.doesNotMatch(hapSirasi(sirket), /ziyaretciEylemi/);
  const eylemSatiri = (kaynak) => kaynak.slice(Math.max(kaynak.lastIndexOf('{sayacSatiri}'), kaynak.search(/className=\{(OGRENCI_)?SAYAC_SATIRI\}/)));
  assert.match(
    eylemSatiri(gorunum),
    /\{!sahibiMi && bakanId && \(\s*<div className=\{`flex items-start gap-2 [^`]*`\}>\s*<div className=\{`\$\{ZIYARETCI_EYLEMLERI\} min-w-0 flex-1`\}>\s*\{eylemHucreleri\}/,
  );
  assert.match(
    gorunum,
    /const eylemHucreleri = \(\s*<>\s*\{mesajBekliyor \? \([\s\S]*?animate-pulse[\s\S]*?\) : \(\s*onMesaj && mesaj\?\.etiket && <MesajHapi onMesaj=\{onMesaj\} etiket=\{mesaj\.etiket\} \/>\s*\)\}\s*\{bakanId && <BaglantiDugmesi/,
  );
  /* ENGELLE (20270225010000): öğrenci profilinde eylem satırının sağında "⋯". */
  assert.match(eylemSatiri(gorunum), /\{eylemHucreleri\}\s*<\/div>\s*<div className="mt-3 shrink-0">\s*\{engelMenusu\}/);
  assert.match(
    eylemSatiri(sirket),
    /\{!sahip && ziyaretciEylemi && \(\s*<div className=\{ZIYARETCI_EYLEMLERI\}>\s*\{onMesaj && <MesajHapi onMesaj=\{onMesaj\} \/>\}\s*\{ziyaretciEylemi\}/,
  );
  /*
    MESAJ — kullanıcı kararı 24 Eylül 2026: herkes yazabilir, şimdilik
    yalnız öğrenciler (20261107010000).

    ESKİ ŞART: "hiçbir çağıran onMesaj vermiyor" (arka uç yoktu, düğme
    çizilmiyordu). YENİ ŞART: yalnız öğrenci profilinin ziyaretçi dalı
    veriyor ve yalnız şu koşullarda — bakan oturumlu öğrenci (kendi sosyal
    satırı var, `sirketId` boş), hedef öğrenci, kendisi değil, adresi var.
    Şirket sayfası ve App vermiyor.
  */
  const sosyalSayfa = yorumsuz(oku('src/components/sosyal/SosyalProfilSayfasi.tsx'));
  assert.equal((sosyalSayfa.match(/onMesaj=/g) ?? []).length, 1, 'onMesaj tek yerde veriliyor');
  assert.match(
    sosyalSayfa,
    /onMesaj=\{\s*kullaniciId &&\s*profil &&\s*!profil\.sirketId &&\s*!ziyaretciProfili\.sirketId &&\s*ziyaretciProfili\.profilId !== kullaniciId &&\s*ziyaretciProfili\.kullaniciAdi\s*\? \(\) => onNavigate\(`\/mesajlar\/\$\{encodeURIComponent\(ziyaretciProfili\.kullaniciAdi as string\)\}`\)\s*: undefined\s*\}/,
  );
  /* Verildiği yer öğrenci görünümü, şirket dalı değil. */
  const mesajYeri = sosyalSayfa.indexOf('onMesaj=');
  assert.ok(sosyalSayfa.lastIndexOf('<SosyalProfilGorunumu', mesajYeri) > sosyalSayfa.lastIndexOf('<SirketSayfasi', mesajYeri));
  for (const dosya of ['src/sirket/SirketSayfasi.tsx', 'src/App.tsx']) {
    assert.doesNotMatch(yorumsuz(oku(dosya)), /onMesaj=/, `${dosya}: onMesaj verilmemeli`);
  }
  assert.match(kalip, /export const ZIYARETCI_EYLEMLERI = 'mt-3 flex flex-wrap gap-2';/);
  assert.match(kalip, /export const YARIM_HUCRE = 'min-w-0 grow basis-\[calc\(50%-0\.25rem\)\]';/);
  assert.match(kalip, /export const TAM_HUCRE = 'min-w-0 grow basis-full';/);

  /*
    ŞİRKETTE OLUP ÖĞRENCİDE OLMAYAN: "İlan paylaş" ve "aktif ilan"
    sayacı. Öğrencinin ilan açma yetkisi de rotası da yok; kalıbı
    uygularken bunların kopyalanmadığı burada kilitleniyor.
  */
  for (const [ad, kaynak] of [['ziyaretci', gorunum], ['cv', cvKarti]]) {
    assert.doesNotMatch(
      yorumsuz(kaynak),
      /İlan paylaş|ilanOlusturYolu|etiket="aktif ilan"/,
      `${ad}: şirkete özel eylem/sayaç kopyalanmış`,
    );
  }
});

test('dişli menüsünde topluluğa katılma/ayrılma eylemi YOK', () => {
  /*
    ÜYELİK DİŞLİDEN ÇIKTI

    Menüdeki tek görünürlük satırı bir zamanlar "Topluluğa katıl /
    Topluluktan ayrıl" yazıyordu ve `yayinda_mi` kolonunu yazıyordu.
    20260926030000 üyeliği `community_members`e taşıdı, 20260926040000 da
    kolonun anlamını yalnız profil görünürlüğüne indirdi. Etiket
    kalsaydı, profilini gizleyen kullanıcı topluluğundan çıktığını
    sanırdı — oysa üyeliğine hiç dokunulmuyor.

    Ölçüm YORUMSUZ kaynakta: bu dosyadaki gerekçe yorumları eski etiketi
    anmak zorunda ve doğru yazılmış bir gerekçe testi düşürmemeli.
  */
  const menuYorumsuz = yorumsuz(menu);
  assert.doesNotMatch(menuYorumsuz, /Topluluğa katıl|Topluluktan ayrıl/);
  /* Üyeliğin tek girişi kendi ekranı; menüde ona giden bir satır da yok. */
  assert.doesNotMatch(menuYorumsuz, /\/topluluklar/);
  /* Katıl/ayrıl çağrıları yalnız o ekranda. */
  assert.doesNotMatch(menu, /sosyalToplulugaKatil|sosyalTopluluktanAyril/);
  assert.match(topluluklar, /sosyalToplulugaKatil/);
  /* Ayrılmak Ayarlar → Topluluk ve kulüpler'de. */
  assert.match(oku('src/components/sosyal/KuluplerimSayfasi.tsx'), /sosyalTopluluktanAyril/);
});

test('kullanıcıya basılan metinde "yayımla" ve "yayından" kalmadı', () => {
  /*
    Şema ve kod adları (`yayinda_mi`, `yayimlamaDurumu`, `setYayimla`)
    ASCII yazılıyor ve DEĞİŞMİYOR; bu ölçüm yalnız Türkçe harfli ekran
    metnini arıyor. Yorumlar dışarıda: bir metnin neden değiştiğini
    anlatmak için eski metni anmak zorundalar.
  */
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /yayımla|Yayımla|yayından|Yayından|yayımlan/);
  }
  /* Kod adları duruyor: şema adı ile ekran metni ayrı tutuluyor. */
  assert.match(gorunum, /yayimlamaDurumu/);
  assert.match(gorunum, /profil\.yayindaMi/);
  assert.match(sorgular, /sosyalProfilGorunurluguAyarla/);
  assert.match(sorgular, /yayinda_mi: yayindaMi/);
});

test('öğrenci hesabında resmî bölüm katalogdan, eğitim notu ikincil satır', () => {
  /*
    Kullanıcı `bolum_etiketi` alanına başka bir bölüm yazarak sistem
    bölümünü taklit edememeli. Bu yüzden resmî satır HER ZAMAN
    `departments` ilişkisinden geliyor; kullanıcının yazdığı metin ayrı
    bir etiketle ("Eğitim notu") ve daha zayıf ağırlıkta çiziliyor.
  */
  assert.match(sorgular, /departments \( ad \)/);
  assert.match(sorgular, /bolumAdi: satir\.departments\?\.ad \?\? null/);
  assert.match(gorunum, /ogrenciKimligiGorunur && profil\.bolumAdi && /);
  assert.match(gorunum, /Eğitim notu/);
  /* Etiket yalnız DOLUYKEN çiziliyor: boş satır bir bilgi taşımaz. */
  assert.match(gorunum, /ogrenciKimligiGorunur && profil\.bolumEtiketi && \(/);
  /* Bu alanın etiketinde "Bölüm" kelimesi geçmiyor — düzenleme ekranında da. */
  assert.match(duzenleme, /etiket="Eğitim notu"/);
  assert.doesNotMatch(duzenleme, /etiket="Bölüm"/);
});

test('görünürlük değişimi başarısızsa yerel profil durumu değişmiyor', () => {
  const govde = govdeAl(sayfa, 'const gorunurlukDegistir = async', 'const paylas =');
  assert.ok(govde.length > 0, 'görünürlük eylemi bulunamadı');
  assert.match(govde, /await sosyalProfilGorunurluguAyarla\(kullaniciId, yeniDeger\)/);
  assert.match(govde, /setGorunurlukDurumu\('hata'\)/);
  /* setProfil yalnız try içinde: catch dalı profile dokunmuyor. */
  assert.equal((govde.match(/setProfil\(/g) ?? []).length, 1);
  assert.ok(govde.indexOf('setProfil(') < govde.indexOf('} catch'));
  /* İyimser güncelleme yok: yazma await'ten SONRA. */
  assert.ok(govde.indexOf('await sosyalProfilGorunurluguAyarla') < govde.indexOf('setProfil('));
  assert.match(govde, /yayindaMi: yeniDeger/);
  /* Çift tıklama ikinci istek atmıyor. */
  assert.match(govde, /gorunurlukDurumu === 'gonderiliyor'\) return;/);
});

test('görünürlük bildirimleri yalnız başarıdan sonra yazılıyor', () => {
  /*
    Bildirim await'ten önce yazılsaydı, sunucu reddettiğinde ekranda
    "Profilin yayımlandı." kalırdı — yalan bir başarı. Kanal da yeni
    değil: bağlantı kopyalamanın kullandığı `bildirim` durumu.
  */
  const govde = govdeAl(sayfa, 'const gorunurlukDegistir = async', 'const paylas =');
  /*
    CÜMLELER ÜYELİĞİ DEĞİL GÖRÜNÜRLÜĞÜ ANLATIYOR

    "Alan topluluğuna katıldın." yazıyordu ve o cümle bugün yanlış:
    `yayinda_mi` 20260926040000'den beri yalnız profilin herkese açık
    olup olmadığını tutuyor, üyelik `community_members` tablosunda.
    Kullanıcı profilini gizlerken topluluğundan çıktığını sanmamalı.
  */
  assert.match(govde, /'Profilin artık giriş yapmış herkese açık\.'/);
  assert.match(govde, /'Profilin artık yalnızca sana görünüyor\.'/);
  assert.equal((govde.match(/setBildirim\(/g) ?? []).length, 2);
  assert.ok(govde.indexOf('await sosyalProfilGorunurluguAyarla') < govde.indexOf('setBildirim('));
  assert.ok(govde.indexOf('setBildirim(') < govde.indexOf('} catch'));
  /* Kopyalamadaki kalıpla aynı: kısa süre sonra temizleniyor. */
  assert.match(govde, /window\.setTimeout\(\(\) => setBildirim\(null\), 2500\)/);
  /*
    İkinci bir bildirim mekanizması kurulmadı.

    Ölçüm `useState<string | null>(null)` sayısından BİLDİRİM DURUMUNUN
    KENDİSİNE daraldı: dosyada artık aynı tipte ikinci bir durum var
    ("Sosyal profilin hazırlanamadı" kutusunun kendi hata cümlesi) ve o
    bir bildirim kanalı değil — kutunun içinde, kendi denemesinin
    sonucunu yazıyor. Tip sayısına bakan eski ölçüm, alakasız bir durumu
    ikinci bir bildirim sanardı. İddia gevşemedi: bildirim durumu hâlâ
    tek yerde tanımlı ve `setBildirim` hâlâ tek kanal.
  */
  assert.equal(
    (sayfa.match(/const \[bildirim, setBildirim\] = React\.useState<string \| null>\(null\);/g) ?? [])
      .length,
    1,
  );
});

test('bildirim kibar canlı bölgeden okunuyor', () => {
  /*
    `role="status"` zaten kibar bir canlı bölge; ikinci bir aria-live yok.
    Aynı kalıp gömülü portfolyo dalında da geçerli: orada `SosyalProfilGorunumu`
    çizilmediği için bildirimi sayfanın kendisi basıyor.
  */
  assert.match(gorunum, /const bildirimSatiri = bildirim && \(\n\s*<p role="status"/);
  /* Telefon başlığı ve geniş başlık: aynı satır, aynı anda yalnız biri çiziliyor. */
  assert.equal((gorunum.match(/\{bildirimSatiri\}/g) ?? []).length, 2);
  assert.match(sayfa, /\{bildirim && \(\n\s*<p role="status"/);
  assert.doesNotMatch(gorunum, /aria-live/);
  assert.doesNotMatch(sayfa, /aria-live/);
});

test('görünürlük hatası sessiz kalmıyor ve tek cümleye indi', () => {
  /*
    Eskiden iki dal vardı: katılma hatasını uyarı kutusu, ayrılma
    hatasını bu satır anlatıyordu. Kutu kalkınca (üyelik artık burada
    değil) iki yön de tek yerden bildiriliyor. Cümle olmasaydı
    başarısız bir görünürlük değişimi hiçbir iz bırakmaz, kullanıcı
    olmamış bir işi olmuş sanırdı.

    Metin de dürüst: eski ayarın DURDUĞUNU söylüyor.
  */
  assert.match(gorunum, /\{sahibiMi && yayimlamaDurumu === 'hata' && \(/);
  assert.match(gorunum, /Profilinin görünürlüğü değiştirilemedi; eski ayarın duruyor/);
  assert.match(sayfa, /Profilinin görünürlüğü değiştirilemedi; eski ayarın duruyor/);
});

test('üç sayaç var (paylaşım, bağlantı, takip); "Bağlantıda" yok; ayraç yok', () => {
  /*
    Etiketler küçük harf: üç profil ekranı aynı yazımı paylaşıyor
    (kullanıcı kararı, 20 Eylül 2026). Şirket "paylaşım · aktif ilan ·
    takipçi", `/cv` ve burası "paylaşım · bağlantı · takip".
  */
  assert.match(gorunum, /etiket="paylaşım"/);
  assert.match(gorunum, /etiket="bağlantı"/);
  assert.match(gorunum, /etiket="takip"/);
  assert.doesNotMatch(yorumsuz(gorunum), /Bağlantıda/);
  /*
    SATIR İÇİ SAYAÇ (X kalıbı, kullanıcı kararı 24 Eylül 2026): eskiden
    şirket kalıbındaki `grid grid-cols-3 border-t border-gray-100 pt-3`
    ızgarasıydı (üç eşit hücre, üstte ince çizgi). X'te sayaçlar tek
    satırda, satır içi ("6 paylaşım  3 bağlantı", sayı kalın) ve ayırıcı
    çizgi yok; ızgara ve çizgi kalktı.

    ÖLÇÜLEN ŞEY AYNI: üç durum (yükleniyor / hazır / alınamadı) AYNI
    satır kabını taşıyor, yani satır yüklenirken ya da hata alınca
    zıplamıyor; sayaçlar arasında dikey çizgi yok.
  */
  assert.match(gorunum, /const sayacSinifi = telefonda \? SAYAC_SATIRI : OGRENCI_SAYAC_SATIRI;/);
  assert.match(gorunum, /<dl className=\{sayacSinifi\}>/);
  assert.match(gorunum, /<div aria-busy="true" className=\{sayacSinifi\}>/);
  assert.match(gorunum, /className=\{`\$\{sayacSinifi\} \$\{SAYAC_ETIKETI\} min-h-11 text-sm`\}>Sayaçlar şu anda alınamadı\./);
  assert.doesNotMatch(yorumsuz(gorunum), /border-t border-gray-100 pt-3/);
  assert.doesNotMatch(gorunum, /divide-x/);
  /* Şema da aynı gerekçeyi yazıyor. */
  assert.match(sema, /"Bağlantıda" sayacı kaldırıldı/);
});

test('sayaç gelmediğinde sıfır uydurulmuyor', () => {
  assert.match(gorunum, /Sayaçlar şu anda alınamadı/);
  assert.match(gorunum, /sayacDurumu === 'hazir' && sayaclar &&/);
});

test('üst blokta tek ana eylem: Profili düzenle', () => {
  assert.match(gorunum, /Profili düzenle/);
  /* Arşiv görünümü üründen kalktı; "Arşivi gör" düğmesi de kalktı. */
  assert.doesNotMatch(yorumsuz(gorunum), /Arşivi gör/);
  assert.doesNotMatch(yorumsuz(sayfa), /Arşivi gör/);
});

test('arşiv arayüze geri geldi; yayındaki liste hâlâ süzülüyor', () => {
  /*
    Arşiv ekranı D'de KALDIRILMIŞTI çünkü geri çıkarma yolu yoktu:
    sunucu sahibine bile kendi arşiv satırını vermiyordu, yani o ekranda
    yapılabilecek tek şey bakmaktı. 20260925010000 SELECT'i sahibine
    açtı, `archived_at` kolonu zaten yazılabilirdi; "Profilde yeniden
    göster" artık gerçek bir eylem.

    Yayındaki listenin süzgeci OLDUĞU GİBİ duruyor: iki liste tek
    ızgarada karışmıyor.
  */
  assert.match(sorgular, /secenek\.arsiv/);
  assert.match(sorgular, /is\('archived_at', null\)/);
  assert.match(sorgular, /export async function paylasimiGeriYukle/);
  /* Kalıcı silme hâlâ yok: ne RPC'si ne düğmesi. */
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /Kalıcı olarak sil|Paylaşımı sil/);
  }
});

test('kullanıcıya görünen metinde "Sektör" geçmiyor', () => {
  /*
    Şema adları (sector_id, sectors) ve kod içindeki değişken adları
    duruyor; değişen yalnız ekrana basılan sözcük. Ölçüm yorumsuz kaynak
    üzerinde: yorumlar şema kavramının adını anmakta serbest.
  */
  for (const kaynak of [gorunum, sorgular, duzenleme]) {
    assert.doesNotMatch(yorumsuz(kaynak), /Sektör/);
  }
  assert.match(sorgular, /Alan listesi alınamadı/);
  /* Düzenlemedeki kilitli kart da "alan" diyor, "sektör" değil. */
  assert.match(duzenleme, /Bölüm ve alan değiştirilemiyor/);
  /* 8 Aralık 2026: öğe mesleki alanı (45 alan) gösteriyor; eski 24 ilan alanı adı yazılmıyor, boşsa çizilmiyor. */
  assert.match(gorunum, /ogrenciKimligiGorunur && meslekiAlanAdi && \(/);
  assert.doesNotMatch(gorunum, /\{profil\.sektorAdi\} alanı/);
});

test('sekme, bölüm başlığı ve öne çıkanlar şeridi yok', () => {
  const temiz = yorumsuz(gorunum);
  for (const yasak of ['Projeler', 'Üretim Süreçleri', 'CV ve Yetenekler', 'Gönderiler']) {
    assert.doesNotMatch(temiz, new RegExp(yasak));
  }
});

test('ikon tek başına bilgi taşımıyor', () => {
  /*
    İkon adları sabit listeye yazılmıyor: liste, kaldırılan bir ikondan
    sonra sessizce boşalıp testi anlamsızlaştırırdı. İçe aktarılan her
    lucide ikonu gerçekten kullanılıyor mu ve aria-hidden mı, oradan
    ölçülüyor.
  */
  const ithal = gorunum.match(/import \{([^}]+)\} from 'lucide-react';/);
  assert.ok(ithal, 'görünümde lucide içe aktarması bulunamadı');
  const adlar = ithal[1].split(',').map((ad) => ad.trim().replace(/^\w+ as /, '')).filter(Boolean);
  assert.ok(adlar.length >= 1, 'en az bir ikon bekleniyordu');
  /*
    META SATIRI İKONLARI PROP OLARAK GİDİYOR (X kalıbı, 24 Eylül 2026):
    `<MetaOgesi ikon={MapPin} …>`. Çizimi `MetaOgesi` yapıyor ve orada
    `aria-hidden` + `sr-only` etiket var. Doğrudan çizilen ikon yine
    burada `aria-hidden` arıyor.
  */
  assert.match(oku('src/components/sosyal/ProfilKimlikKalibi.tsx'), /<Ikon aria-hidden /);
  for (const ad of adlar) {
    const kullanim = gorunum.match(new RegExp(`<${ad}\\b[^>]*>`, 'g')) ?? [];
    const propOlarak = gorunum.includes(`<MetaOgesi ikon={${ad}}`);
    assert.ok(kullanim.length > 0 || propOlarak, `${ad} içe aktarılmış ama çizilmiyor`);
    for (const ikon of kullanim) assert.match(ikon, /aria-hidden/);
  }
});

test('kullanıcının yazdığı uzun metin kırpılmadan sarıyor', () => {
  /*
    Biyografiye boşluksuz uzun bir dize girildiğinde paragraf 390px
    yerleşiminde ölçüldü: clientWidth 336px, scrollWidth 722px. Sayfa
    kaymıyordu (body overflow-x: clip) ama metnin yarısından fazlası
    GÖRÜNMEZ şekilde kesiliyordu; kullanıcı kendi biyografisine
    ulaşamıyordu. Aynı koruma bölüm/sınıf ve şehir satırlarında da var:
    üçünün de içeriğini kullanıcı yazıyor.
  */
  /*
    X kalıbında (24 Eylül 2026) sınıf ve şehir meta satırının öğeleri:
    değer `MetaOgesi`nin `min-w-0 break-words` kutusunda sarıyor.
    Biyografinin sınıfları ortak `BIYOGRAFI` sabitinde.
  */
  const kalip = oku('src/components/sosyal/ProfilKimlikKalibi.tsx');
  assert.match(gorunum, /ogrenciKimligiGorunur && profil\.sinifEtiketi && \(\s*<MetaOgesi/);
  assert.match(gorunum, /\{profil\.sehir && \(\s*<MetaOgesi ikon=\{MapPin\} etiket="Şehir">\s*\{profil\.sehir\}/);
  assert.match(kalip, /<span className="min-w-0 break-words">\{children\}<\/span>/);
  assert.match(kalip, /whitespace-pre-line break-words/);
  assert.match(gorunum, /<p className=\{BIYOGRAFI\}>\{profil\.biyografi\}<\/p>/);

  /*
    Kart açıklamasında `line-clamp-3` satır SAYISINI sınırlıyor, satır
    İÇİ bölmeyi sağlamıyor. Kart ızgara çocuğu olduğu için varsayılan
    `min-width: auto` kendi sütununu aşmasına izin veriyordu; sarma
    sınıfının yanında `min-w-0` da gerekiyor.
  */
  assert.match(izgara, /break-words line-clamp-3/);
  assert.ok(
    izgara.includes('flex h-full min-w-0 flex-col gap-1.5'),
    'kart kabı min-w-0 taşımıyor',
  );

  /*
    `break-all` normal Türkçe metni de rastgele böler: sınıf hiçbirinde
    yok. Ölçüm yorumsuz kaynakta, çünkü gerekçe yorumları bu sınıfın
    NEDEN seçilmediğini yazmak için adını anmak zorunda.
  */
  assert.doesNotMatch(yorumsuz(gorunum), /break-all/);
  assert.doesNotMatch(yorumsuz(izgara), /break-all/);
});

test('kısa ve tek satırlık alanlar hâlâ truncate ile kesiliyor', () => {
  /*
    Regresyon koruması: sarma düzeltmesi tek satırda kalması gereken
    alanlara yayılmamalı. Kullanıcı adı, başlık ve alan rozeti ölçümde
    zaten doğruydu — üç nokta ile kesiliyorlar, taşırmıyorlar.
  */
  /*
    17 Eylül 2026: ad büyük başlık oldu ve SARIYOR (break-words) — uzun ad
    kırpılınca kimin profili olduğu okunmuyordu. Kullanıcı adı ve rozet
    hâlâ tek satır ve truncate.
  */
  assert.match(gorunum, /<h1 className=\{OGRENCI_AD\}>/);
  assert.match(oku('src/components/sosyal/ProfilKimlikKalibi.tsx'), /export const OGRENCI_AD = '[^']*break-words/);
  assert.match(
    gorunum,
    /<p className="mt-0\.5 min-w-0 max-w-full truncate text-sm text-gray-600 lg:text-base">@\{profil\.kullaniciAdi\}<\/p>/,
  );
  /*
    ALAN ROZETİ KALKTI (X kalıbı, 24 Eylül 2026): mavi kapsül yerine meta
    satırının bir öğesi. Kısa bir katalog adı ve meta satırı SARIYOR —
    X'te de öğeler kesilmiyor, alt satıra iniyor. Kullanıcı adı hâlâ tek
    satır ve truncate.
  */
  assert.match(gorunum, /<MetaOgesi ikon=\{Briefcase\} etiket="Mesleki alan">\s*\{meslekiAlanAdi\}/);
});

/* ------------------------------------------------------------------ */
/*  IZGARA                                                             */
/* ------------------------------------------------------------------ */

test('ayrıntılı ızgara kutulu ekranların ölçüsünde, sade ızgara üç sütun 1 px', () => {
  /*
    AYRINTILI_IZGARA rehber ızgarasından KOPTU (bilerek).

    İkisi aynı kalıbı paylaşıyordu. Rehber ızgarası telefonda ekranın
    iki kenarına yaslandı ve hücre arası 1 piksele indi; ayrıntılı
    ızgara ise Arşiv, Beğendiklerim ve Kaydedilenler ekranlarında
    KUTULU kartlar taşıyor — orada hücrenin altında tarih ve
    "Profilde yeniden göster" gibi eylem satırları var, yani kart
    gerçekten bir kutu ve boşlukla ayrılması gerekiyor.

    Kalıp burada kendi değeriyle sabitleniyor: iki ızgara artık ayrı
    ama ikisi de kendi yerinde kilitli.
  */
  assert.ok(
    izgara.includes("export const AYRINTILI_IZGARA = 'grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3';"),
    'ayrıntılı ızgara değişmiş',
  );
  /*
    Sade ızgara fotoğraf duvarı: her genişlikte üç sütun, hücreler
    arasında yalnız 1 px; hücrede köşe yuvarlaması ve çerçeve yok.
    2 pikseldi — site genelinde yüzey ayırıcısı 1 piksel ve ızgaranın
    tek başına farklı kalması aynı ekranda iki kalınlık demekti.
  */
  assert.ok(izgara.includes("export const PAYLASIM_IZGARASI = 'grid grid-cols-3 gap-px';"));
  assert.match(izgara, /const KAPAK_KABI = 'relative aspect-\[3\/4\] w-full overflow-hidden bg-gray-100';/);
  assert.match(
    izgara,
    /const AYRINTILI_KAPAK_KABI = 'relative aspect-square w-full overflow-hidden rounded-xl bg-gray-100';/,
  );
  assert.match(izgara, /<div className=\{galeri \? GALERI_KAPAK_KABI : sade \? KAPAK_KABI : AYRINTILI_KAPAK_KABI\}>/);
  /*
    'kare' dalı kalktı (28 Eylül 2026): şirket sayfası artık aynı
    'galeri' kipini kullanıyor, zincir üç dala indi.
  */
  assert.match(
    izgara,
    /const izgaraSinifi = galeri\s*\? GALERI_IZGARASI\s*: sade\s*\? PAYLASIM_IZGARASI\s*: AYRINTILI_IZGARA;/,
  );
  /*
    GALERİ (17 Eylül 2026): yalnız /cv sahibin ızgarası. Telefonda iki,
    geniş ekranda üç eşit sütun; 12–20 px aralık, yuvarlatılmış kare karo.
  */
  /*
    17 Eylül 2026: Instagram gibi telefonda 3, geniş ekranda 4 sütun; 3:4,
    yuvarlamasız, 1–2 px aralık.

    24 EYLÜL 2026 (kullanıcı kararı: X sayfa düzeni, sol menü yok): eski
    şart "geniş ekranda `lg:grid-cols-4`" idi — ızgara sayfanın tamamına
    yayılıyordu. Profil artık en çok 600 piksellik bir sütunda; yeni şart
    her genişlikte 3 sütun (4 sütunda karo 150 pikselin altına inerdi).
    Karo oranı, köşe ve aralık aynı.
  */
  assert.ok(izgara.includes("export const GALERI_IZGARASI = 'grid grid-cols-3 gap-px sm:gap-0.5';"));
  assert.match(izgara, /const GALERI_KAPAK_KABI = 'relative aspect-\[3\/4\] w-full overflow-hidden bg-gray-100';/);
});

test('kart kabı depodaki ölçüde', () => {
  assert.match(izgara, /rounded-2xl border border-gray-200 bg-white p-2\.5 sm:p-3\.5/);
});

test('ızgarada dört durumun dördü de çiziliyor', () => {
  assert.match(izgara, /durum === 'yukleniyor'/);
  assert.match(izgara, /durum === 'hata'/);
  assert.match(izgara, /paylasimlar\.length === 0/);
  /* Hata ile boş ayrı cümle. */
  assert.match(izgara, /Paylaşımlar alınamadı/);
  assert.match(izgara, /Henüz hiç gönderi yok/);
});

test('boş ızgarada olmayan bir özelliğin düğmesi yok', () => {
  assert.doesNotMatch(yorumsuz(izgara), /Paylaşım ekle|Fotoğraf yükle|İlk paylaşımını/);
});

test('boş ızgara tek tarafsız cümle; hata dalı ayrı duruyor', () => {
  /*
    Eski hâlinde ziyaretçi "Görebileceğin bir paylaşım yok." okuyordu;
    "görebileceğin" sözcüğü RLS'in kestiği satırların VARLIĞINI ima
    ediyordu. Görünürlük bir güvenlik sınırı: boş ızgara kitlesi dar bir
    paylaşım olup olmadığını hiçbir sözcükle haber vermemeli. Sahip ve
    ziyaretçi aynı cümleyi alıyor; ayrım sahibe özel EYLEMLERDE kalıyor.
  */
  const temiz = yorumsuz(izgara);
  assert.match(temiz, /bosMetni \?\? 'Henüz hiç gönderi yok'/);
  assert.doesNotMatch(temiz, /Görebileceğin bir paylaşım yok|sahibiMi \? '/);
  assert.doesNotMatch(temiz, /kapalı olabilir|sana kapalı|gizlenmiş/);
  /* Simge tek başına bilgi taşımıyor: aria-hidden ve yanında metin. */
  assert.match(temiz, /<Camera/);
  assert.match(temiz, /aria-hidden="true"[\s\S]{0,200}<Camera/);
  /*
    `[]` başarı, `throw` hata: boş cümle yalnız length === 0 dalında,
    hata dalı ("Paylaşımlar alınamadı") ve sayfanın profil hatası
    ("Portfolyon alınamadı") ayrı ve ham Supabase metni basmıyor.
  */
  assert.match(temiz, /durum === 'hata'[\s\S]*Paylaşımlar alınamadı[\s\S]*paylasimlar\.length === 0[\s\S]*Henüz hiç gönderi yok/);
  assert.match(yorumsuz(sayfa), /profilDurumu === 'hata'[\s\S]{0,1500}Portfolyon alınamadı/);
  assert.doesNotMatch(yorumsuz(sayfa), /error\.message|\.code\}/);
  /* Çağıran taraf yetki durumunu hâlâ geçiriyor (ayrıntı katmanı için). */
  assert.match(gorunum, /sahibiMi=\{sahibiMi\}/);
});

/* ------------------------------------------------------------------ */
/*  ROTA VE YETKİ                                                      */
/* ------------------------------------------------------------------ */

test('rotalar App içinde tek dala bağlanmış', () => {
  assert.match(app, /temizYol === '\/profil' \|\| temizYol\.startsWith\('\/profil\/'\)/);
  assert.match(app, /<SosyalProfilSayfasi/);
  assert.match(app, /oturumHazir=\{sessionReady\}/);
  assert.match(app, /kullaniciId=\{session\?\.userId \?\? null\}/);
});

test('bozuk adres uygulamayı düşürmüyor', () => {
  /* decodeURIComponent('%zz') fırlatıyor; tek hatalı adres beyaz ekran yapardı. */
  assert.match(app, /decodeURIComponent\(hamAd\)/);
  assert.match(app, /rotaKullaniciAdi = hamAd;/);
});

test('var/yok ayrımı tek güvenli ekranın arkasında', () => {
  assert.match(sayfa, /Bu profil şu anda görüntülenemiyor/);
  /* "Böyle bir kullanıcı yok" adres çubuğunu sözlüğe çevirirdi. */
  assert.doesNotMatch(yorumsuz(sayfa), /kullanıcı bulunamadı|böyle bir kullanıcı|profil bulunamadı/i);
});

test('sahiplik oturum kimliği ile satırın sahibinden doğrulanıyor', () => {
  assert.match(sayfa, /profil\.profilId === kullaniciId/);
  assert.match(sayfa, /rotaAdi === profil\.kullaniciAdi/);
});

test('oturum okunmadan yetkisiz kararı verilmiyor', () => {
  assert.match(sayfa, /if \(!oturumHazir\)/);
  assert.match(sayfa, /if \(!kullaniciId\)/);
  assert.match(sayfa, /Sosyal profil için giriş gerekiyor/);
});

test('sosyal profil satırı yoksa kurulum değil, dürüst hata çiziliyor', () => {
  /*
    KURULUM EKRANI ARTIK ÇİZİLMİYOR.

    20260926050000 sosyal profili ve kullanıcı adını kayıt sırasında
    SUNUCUDA açıyor; kurulum formunun sorduğu sorunun bir karşılığı
    kalmadı. Satırın gelmemesi bir kullanıcı kararı değil, bir ARIZA —
    arızaya form göstermek, kullanıcıyı sistemin kendi işini elle
    yapmaya çağırmak olurdu.

    Dosya da SİLİNDİ: hiçbir yerden çizilmeyen bir ekranı ağaçta
    bırakmak, olmayan bir akışın hâlâ varmış gibi durması olurdu.
    Ölçülen şey iki yoldaki KULLANIMI ve kullanımın hiç olmaması.
  */
  assert.match(sayfa, /if \(!profilTamMi\)/);
  assert.doesNotMatch(sayfa, /<SosyalProfilKurulum/);
  /* Yorumsuz gövde: gerekçe yorumunda adı ANMAK bir çağrı değil. */
  assert.doesNotMatch(
    yorumsuz(sayfa),
    /SosyalProfilKurulum|sosyal_profil_kur|sosyalProfilKur/,
  );
  assert.match(sayfa, /Sosyal profilin hazırlanamadı/);
  assert.match(sayfa, /<SosyalProfilHazirDegil[\s\S]{0,200}?setProfilDeneme/);
});

test('"Yeniden dene" sunucudan tamamlamayı istiyor, yalnız okumayı tekrarlamıyor', () => {
  /*
    DÜĞME BİR ZAMANLAR HİÇBİR ZAMAN ÇALIŞMIYORDU

    `profilDeneme` yalnız `kendiSosyalProfiliGetir`i tekrarlıyordu; satır
    gerçekten hiç açılmadıysa aynı okumayı yüz kez yapmak da satır
    üretmiyordu. 20260926090000 argümansız, idempotent ve topluluğa
    katmayan bir kapı verdi.

    ÖLÇÜLEN ÜÇ ŞEY:
      1. RPC sarmalayıcısı çağrılıyor ve okuma ONDAN SONRA tazeleniyor.
      2. Çift tıklama kilitli: gönderim sırasında düğme devre dışı.
      3. Hata dalında sebep UYDURULMUYOR — cümle `SosyalHata`dan geliyor,
         ham veritabanı metni ekrana çıkmıyor.
  */
  const govde = govdeAl(yorumsuz(sayfa), 'const dene = async', 'return (');
  assert.ok(govde.length > 0, 'tamamlama gövdesi bulunamadı');
  assert.match(govde, /await sosyalProfilimiTamamla\(\);/);
  assert.ok(
    govde.indexOf('await sosyalProfilimiTamamla()') < govde.indexOf('onTamamlandi()'),
    'okuma tazelemesi RPC çağrısından önce olmamalı',
  );
  /* Tazeleme YALNIZ try içinde: başarısız denemede ekran yeniden okumuyor. */
  assert.ok(govde.indexOf('onTamamlandi()') < govde.indexOf('} catch'));
  assert.match(govde, /if \(durum === 'gonderiliyor'\) return;/);
  assert.match(sayfa, /disabled=\{durum === 'gonderiliyor'\}/);
  assert.match(govde, /sorun instanceof SosyalHata/);

  /* Sarmalayıcı RPC'nin gerçek adını ve argümansız imzasını kullanıyor. */
  const sarmalayici = govdeAl(
    yorumsuz(sorgular),
    'export async function sosyalProfilimiTamamla',
    'function tamamlamaHatasi',
  );
  assert.match(sarmalayici, /db\.rpc\('sosyal_profilimi_tamamla', \{\}\)/);
  assert.match(tamamlamaRpc, /create or replace function public\.sosyal_profilimi_tamamla\(\)/);
  /* Üç `detail` kodunun üçü de şemada var ve üçünün Türkçe karşılığı yazılı. */
  for (const kod of ['oturum-yok', 'ogrenci-degil', 'profil-hazirlanamadi']) {
    assert.ok(tamamlamaRpc.includes(`'${kod}'`), `${kod} şemada yok`);
    assert.ok(yorumsuz(sorgular).includes(`'${kod}'`), `${kod} eşlemesi yok`);
  }
  /* Genel dalda ham hata metni taşınmıyor: `error.message` hiç okunmuyor. */
  const cevirici = govdeAl(
    yorumsuz(sorgular),
    'function tamamlamaHatasi',
    'export async function sosyalProfilGorunurluguAyarla',
  );
  assert.ok(cevirici.length > 0, 'çevirici bulunamadı');
  assert.doesNotMatch(cevirici, /error\?\.message|error\.message/);
});

test('profil tamsa /profil sahibin tek ekranına yönlendiriyor', () => {
  /*
    Sahibin kanonik adresi artık `/profil/<ad>` DEĞİL, birleşik ekran:
    solda profil/CV kartı, sağda sosyal portfolyo. İki ayrı sahip ekranı
    olsaydı hangisinde ne yapılabileceği adres çubuğundan tahmin edilirdi.

    `/profil/<başkasının adı>` yönlendirilmiyor: koşul `sahibiMi`ye
    bakıyor, yalnız `profilTamMi`ye değil.
  */
  assert.match(sayfa, /const BIRLESIK_EKRAN = '\/cv';/);
  assert.match(sayfa, /if \(rotaAdi !== null && !sahibiMi\) return;/);
  assert.match(sayfa, /onNavigate\(BIRLESIK_EKRAN, \{ degistir: true \}\)/);
  /* Hedef adres gerçekten çiziliyor: `/cv` birleşik ekranı döndürüyor. */
  assert.match(app, /temizYol === '\/cv' \|\| temizYol === '\/cv\/yazdir'/);
  assert.match(app, /ogrenciProfilEkrani\(\)/);
});

test('kanonik yönlendirme geri tuşunu kilitlemiyor', () => {
  /*
    `/profil` geçmişe PUSH edilseydi, `/profil/<ad>` sayfasından geri
    tuşuna basan kullanıcı `/profil`e döner ve oradan anında yeniden
    ileri yönlendirilirdi — yani geri tuşu hiç çalışmazdı. Aynı şey
    kurulum ekranı için de geçerli: kurulum bittikten sonra ona geri
    dönmenin bir karşılığı yok.
  */
  assert.match(app, /const navigate = \(to: string, secenek\?: \{ degistir\?: boolean \}\) =>/);
  assert.match(app, /if \(secenek\?\.degistir\) window\.history\.replaceState\(\{\}, '', to\);/);
  /* Kurulum sonrası ve kanonik yönlendirme: ikisi de `degistir` ile. */
  /*
    Sayı İKİDEN BİRE indi: ikincisi kurulum ekranının "bitti" dalıydı ve
    o ekran artık çizilmiyor. Kalan tek çağrı kanonik yönlendirme.
  */
  assert.equal(
    (sayfa.match(/onNavigate\(BIRLESIK_EKRAN, \{ degistir: true \}\)/g) ?? []).length,
    1,
  );
});

test('yükleme, boş, hata ve yetkisiz durumları sayfada ayrı ayrı var', () => {
  assert.match(sayfa, /profilDurumu === 'yukleniyor'/);
  assert.match(sayfa, /profilDurumu === 'hata'/);
  assert.match(sayfa, /Profil bilgileri alınamadı/);
  assert.match(sayfa, /<GuvenliEkran/);
});

/* ------------------------------------------------------------------ */
/*  BÖLÜM SEÇİMİ VE TALEP                                              */
/* ------------------------------------------------------------------ */

/*
  "Kurulumda alan seçici yok" İDDİASI KALKTI: ölçtüğü ekran silindi.
  Alanın kullanıcı tarafından seçilemediğini artık düzenleme ekranının
  kilitli bölüm/alan kartı gösteriyor ve onun kendi iddiası var.
*/

test('bölüm seçimi kapalı liste, gruplu ve aranabilir', () => {
  assert.match(bolumSecimi, /type="radio"/);
  assert.match(bolumSecimi, /name="sosyal-bolum"/);
  /* Grup başlıkları depodaki tek kaynaktan; ikinci bir sözlük yok. */
  assert.match(bolumSecimi, /BOLUM_GRUPLARI/);
  assert.match(bolumSecimi, /from '\.\.\/\.\.\/data\/bolumler'/);
  /* Basit metin süzgeci; yeni bağımlılık yok. */
  assert.match(bolumSecimi, /type="search"/);
  assert.match(bolumSecimi, /Bölüm ara/);
  /* Serbest metin ya da "Diğer" seçeneği yok: liste bir görünürlük sınırı. */
  assert.doesNotMatch(yorumsuz(bolumSecimi), /Diğer<|value="diger"/);
  /* Aramayla eşleşme yoksa uydurma satır yok, dürüst cümle var. */
  assert.match(bolumSecimi, /Aramanla eşleşen bölüm yok/);
});

test('bölüm seçimi dokunma hedefi ve odak halkası kalıbı izliyor', () => {
  assert.match(bolumSecimi, /min-h-11/);
  assert.match(bolumSecimi, /focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600/);
  assert.match(bolumSecimi, /ODAK_HALKASI/);
});

test('bölüm/alan talebinin girişi yalnız eksik durumda ve yalnız sahip dalında', () => {
  /*
    TALEP GİRİŞİ BİR SÜRE HİÇ YOKTU

    `BolumTalebi` yalnız kurulum formundan açılıyordu; form silinince
    ekran ulaşılamaz kaldı. Yeni giriş eksikliğin YAZILI OLDUĞU yerde:
    düzenlemedeki kilitli bölüm/alan kartı.

    ÖLÇÜLEN ÜÇ ŞEY:
      1. Satır KOŞULLU: `talepKipi` null iken hiçbir şey çizilmiyor,
         yani bölümü ve alanı bağlanmış kullanıcı bu satırı görmüyor.
      2. İki durum iki ayrı kip: katalogda bölüm yok / bölüm var ama
         alan eşlemesi yok. Tek cümle ikisini de yanlış anlatırdı.
      3. Ekran SAHİP DALININ İÇİNDE: `if (!sahibiMi) return
         <GuvenliEkran/>` satırından sonra çiziliyor, ziyaretçide DOM'a
         hiç girmiyor.
  */
  assert.match(duzenleme, /talepKipi: TalepKipi \| null;/);
  assert.match(duzenleme, /\{talepKipi && \(/);
  assert.match(duzenleme, /talepKipi === 'bolum-yok'/);
  /* Kip sayfada tek yerde türetiliyor; ikinci bir koşul kopyası yok. */
  assert.match(sayfa, /const talepKipi: TalepKipi \| null = !profil/);
  assert.match(sayfa, /\? 'alan-tanimsiz'\n\s*: 'bolum-yok';/);
  assert.equal((sayfa.match(/<BolumTalebi\b/g) ?? []).length, 1);

  /*
    SAHİPLİK SIRASI: talep dalı güvenli ekrandan SONRA geliyor.
    Yorumsuz kaynakta ölçülüyor ki gerekçe yorumları sonucu değiştirmesin.
  */
  const temiz = yorumsuz(sayfa);
  assert.ok(
    temiz.indexOf('if (!sahibiMi) return') < temiz.indexOf("gorunum === 'talep'"),
    'talep ekranı sahiplik kontrolünden önce çiziliyor',
  );

  /* YAKIN BİR BÖLÜM ÖNERİLMİYOR: katalogda olmayan bölüme öneri yok. */
  assert.doesNotMatch(yorumsuz(duzenleme), /benzer bölüm|en yakın bölüm|şunu mu demek/i);
  assert.doesNotMatch(yorumsuz(bolumTalebi), /benzer bölüm|en yakın bölüm|şunu mu demek/i);
});

test('tek profil fotoğrafı: kamera düğmesi ve ikinci yükleme yolu yok', () => {
  /*
    İKİ FOTOĞRAF VARDI, BİRİ KALDI

    Sol sütundaki kamera düğmesi `student_profiles.avatar_url`e,
    düzenlemedeki sosyal blok `social_profiles.avatar_path`e yazıyordu.
    İkisi birbirinden habersizdi: aynı kullanıcı iki ekranda iki farklı
    fotoğrafla görünebiliyordu.

    ÖLÇÜLEN DÖRT ŞEY:
      1. `uploadAvatar` bu ekrandan hiç çağrılmıyor ve dosya seçici yok.
      2. `ProfilBasligi`de kamera rozeti ve fotoğraf seçme eylemi yok.
      3. Karar tek yerde: `profilFotografi` yardımcısı.
      4. VERİ SİLİNMEDİ: eski adres yedek olarak okunmaya devam ediyor.
  */
  const temizOgrenci = yorumsuz(ogrenciProfili);
  assert.doesNotMatch(temizOgrenci, /uploadAvatar/);
  assert.doesNotMatch(temizOgrenci, /type="file"/);

  const temizBaslik = yorumsuz(profilBasligi);
  assert.doesNotMatch(temizBaslik, /Camera|onFotografSec|avatarYukleniyor/);
  /* Fotoğrafı artık tek bileşen çiziyor ve kaynağı tek yardımcı seçiyor. */
  assert.match(profilBasligi, /<ProfilFotografi/);
  assert.match(profilBasligi, /yedekAdres=\{avatarUrl\}/);
  assert.match(fotograf, /from '\.\.\/\.\.\/lib\/profil-fotografi'/);
  assert.match(fotograf, /profilFotografi\(yol, yedekAdres\)/);

  /*
    Yedek dalı GERÇEKTEN VAR: `avatar_path`i olmayan eski kullanıcı
    fotoğrafsız kalmıyor. Yardımcı önce yolu, sonra adresi deniyor.
  */
  assert.match(fotografKaynagi, /if \(dolu\(avatarYolu\)\) return \{ tur: 'yol', yol: avatarYolu \};/);
  assert.match(
    fotografKaynagi,
    /if \(dolu\(ogrenciAvatarUrl\)\) return \{ tur: 'adres', adres: ogrenciAvatarUrl \};/,
  );
  /* Bilinmeyen ile boş ayrı: yüklenmemiş satır "fotoğraf yok" sayılmıyor. */
  assert.match(fotografKaynagi, /avatarYolu === undefined \? \{ tur: 'bilinmiyor' \}/);
});

/*
  ÜÇ İDDİA DAHA KALKTI — HEPSİ KURULUM EKRANINI ÖLÇÜYORDU

  "Bölümün geri alınamadığı kaydetmeden önce söyleniyor", "kurulumda
  liste için yükleme/boş/hata ayrı" ve "kaydetme başarısızsa profile
  geçilmiyor". Üçü de `SosyalProfilKurulum` formunun cümlelerini ve
  gönderim dalını ölçüyordu; form silindi. Gevşetilmediler, konuları
  kalmadı.
*/

test('düzenlemede bölüm ve alan düzenlenebilir kutu değil', () => {
  /*
    KULLANICI ADI ARTIK BU CÜMLENİN DIŞINDA

    "Kullanıcı adı, bölüm ve alan değiştirilemiyor" yazıyordu. 20260926020000
    adı değiştirilebilir yaptı (eski ad kalıcı olarak rezerve ediliyor) ve
    işin kendi bileşeni var. Cümle olduğu gibi kalsaydı, çalışan bir
    eylemi yokmuş gibi gösterirdi.

    Bölüm ve alan hâlâ kilitli: istemcinin o kolonlarda update yetkisi
    yok (20260923030000) ve düzeltme yönetim tarafında.
  */
  assert.match(duzenleme, /Bölüm ve alan değiştirilemiyor/);
  assert.match(duzenleme, /<KullaniciAdiDegistirme/);
  assert.doesNotMatch(duzenleme, /disabled\s*\n?\s*value=\{profil\.bolumAdi/);
});

/* ------------------------------------------------------------------ */
/*  SAHTE ÖZELLİK VE SAHTE VERİ                                        */
/* ------------------------------------------------------------------ */

test('hiçbir yerde "yakında" vaadi yok', () => {
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /Yakında|yakında|Çok yakında|Hazırlanıyor/);
  }
});

test('örnek kullanıcı ya da uydurma sayı yok', () => {
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /lorem|Lorem|örnek kullanıcı|demoProfil|MOCK|mockData/);
  }
  /* Sayaçlar yalnız RPC'den geliyor; bileşende sabit sayı yok. */
  assert.doesNotMatch(gorunum, /paylasim: \d+|baglanti: \d+/);
});

test('tarih tek kaynaktan biçimleniyor', () => {
  assert.match(izgara, /from '\.\.\/\.\.\/lib\/tarih\.mjs'/);
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /toLocaleDateString/);
  }
});

test('renk ve odak kalıbı depodaki tek kaynaktan', () => {
  for (const kaynak of [
    gorunum,
    menu,
    sayfa,
    duzenleme,
    alanlar,
    bolumSecimi,
    bolumTalebi,
    baglantiDugmesi,
    baglantilar,
  ]) {
    assert.match(kaynak, /renk-token/);
  }
  /* Yeni bir palet getirilmiyor: mevcut mavi/gri/kehribar ölçeği. */
  for (const kaynak of SOSYAL_BILESENLER_YORUMSUZ) {
    assert.doesNotMatch(kaynak, /bg-(purple|fuchsia|lime|cyan|indigo|teal)-/);
  }
});

/* ------------------------------------------------------------------ */
/*  BÖLÜM TALEBİ — İKİ AYRI DÜRÜST EKRAN                               */
/* ------------------------------------------------------------------ */

test('iki durumun cümleleri ayrı: bölüm yok / alan tanımlı değil', () => {
  /*
    İkisi farklı sorun ve farklı çözüm istiyor: birincisinde katalogda
    bölüm açılması, ikincisinde var olan bölüme alan eşlenmesi gerekiyor.
    Tek cümleye indirmek, yöneticiye de kullanıcıya da yanlış işi
    anlattırırdı.
  */
  assert.match(bolumTalebi, /kip === 'bolum-yok'/);
  assert.match(bolumTalebi, /Bölümün listede yok/);
  assert.match(bolumTalebi, /Bölümün için alan grubu henüz tanımlı değil/);
  /* Serbest metin YALNIZ "bölümüm listede yok" durumunda soruluyor. */
  assert.match(bolumTalebi, /kimlik="bolum-talebi-ad"/);
  assert.match(bolumTalebi, /kimlik="bolum-talebi-universite"/);
});

test('talep gönderildikten sonra sahte onay yok', () => {
  const temiz = yorumsuz(bolumTalebi);
  assert.match(temiz, /Talebin sırada/);
  /* Talep açmak erişim VERMİYOR; metin de erişim iddia etmiyor. */
  assert.doesNotMatch(temiz, /erişimin açıldı|topluluğa alındın|katıldın/);
  assert.doesNotMatch(temiz, /Yakında|yakında|kısa süre içinde|en kısa sürede/);
});

test('hiçbir yerde "doğrulanmış öğrenci" iması yok', () => {
  /*
    Bölüm bilgisi bu sürümde BEYAN. Doğrulama altyapısı (okul e-postası,
    öğrenci belgesi) hiç yok; ima eden tek kelime bile karşılığı olmayan
    bir güven satardı.
  */
  for (const kaynak of [...SOSYAL_BILESENLER_YORUMSUZ, yorumsuz(talepKuyrugu)]) {
    assert.doesNotMatch(kaynak, /doğrulan|Doğrulan|onaylı öğrenci/);
  }
});

test('talep yazma yolu kendi satırıyla sınırlı', () => {
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function bolumTalebiAc',
    'export async function bolumTalebimiGetir',
  );
  assert.ok(govde.length > 0, 'talep açma fonksiyonu bulunamadı');
  assert.match(govde, /\.from\('department_requests'\)/);
  assert.match(govde, /user_id: kullaniciId/);
  /* Aynı anda tek açık talep: tekil indeks 23505 ile dönüyor. */
  assert.match(govde, /'23505'/);
  assert.match(govde, /Zaten bekleyen bir talebin var\./);
});

/* ------------------------------------------------------------------ */
/*  ZİYARETÇİ GÖRÜNÜMÜ                                                 */
/* ------------------------------------------------------------------ */

test('sahibe özel her şey sahibiMi koşulunun içinde, bağlantı düğmesi dışında', () => {
  /*
    Sahibe özel eylemlerin HEPSİ `sahibiMi` koşulunun içinde açılıyor.
    CSS ile gizleme yok — gizlenmiş bir düğme klavyeyle bulunur.
  */
  assert.match(gorunum, /\{sahibiMi && onPaylas && onGorunurluk && \(/);
  /*
    "Yayında değilse uyarı kutusu" dalı KALKTI (üyelik artık bu kolonda
    değil); yerinde paylaşımın iki sunucu önkoşulu duruyor. Görünürlük
    hatası da tek dala indi.

    20 Eylül 2026: iki sahip eylemi tek ızgaraya girdi (şirket kalıbı),
    `sahibiMi` kapısı ızgaranın kendisinde. Gerekçesi ve kapsama
    ölçümü "sahibe özel her şey sahibiMi koşulunun içinde" testinde.
  */
  assert.match(
    gorunum,
    /\{sahibiMi && \(onDuzenle \|\| \(profil\.yayindaMi && profil\.sektorId && onPaylasimOlustur\)\) && \(/,
  );
  assert.match(gorunum, /\{sahibiMi && yayimlamaDurumu === 'hata' && \(/);
  /*
    Bağlantı düğmesi bunun TERSİ dalda: kendi profilinde çizilmiyor.
    Düğme artık hizayı veren bir kabın içinde (şirketteki ziyaretçi
    eylemiyle aynı kap), bu yüzden iddia iki satırda: kapı `!sahibiMi`
    ve kapının içindeki tek şey bağlantı düğmesi.
  */
  assert.match(gorunum, /\{!sahibiMi && bakanId && \(/);
  const ziyaretciDali = govdeAl(gorunum, '{!sahibiMi && bakanId && (', '{sahibiMi &&');
  assert.match(ziyaretciDali, /\{eylemHucreleri\}/);
  assert.match(gorunum, /\{bakanId && <BaglantiDugmesi bakanId=\{bakanId\} hedefId=\{profil\.profilId\} bekle=\{mesajBekliyor\} \/>\}/);
});

test('görünmeyen, olmayan ve farklı alandaki profil aynı güvenli ekranı veriyor', () => {
  /*
    Üç durumun ayrı cümleleri olsaydı adres çubuğu bir kullanıcı adı
    sözlüğüne dönerdi: "bu ad var ama kapalı" ile "böyle bir ad yok"
    farkı tek başına bir sızıntı.
  */
  assert.match(sayfa, /Bu profil şu anda görüntülenemiyor/);
  assert.equal((sayfa.match(/Bu profil şu anda görüntülenemiyor/g) ?? []).length, 1);
  assert.doesNotMatch(yorumsuz(sayfa), /kullanıcı bulunamadı|böyle bir kullanıcı|profil bulunamadı/i);
  /* Kimlik çevrimi sıfır satır dönerse aynı ekran çiziliyor. */
  assert.match(sayfa, /ziyaretciDurumu === 'yok'/);
});

test('ziyaretçi yolu dört durumu da çiziyor', () => {
  assert.match(sayfa, /ziyaretciDurumu === 'yukleniyor'/);
  assert.match(sayfa, /ziyaretciDurumu === 'hata'/);
  assert.match(sayfa, /ziyaretciDurumu === 'hazir'/);
  assert.match(sayfa, /ziyaretciDurumu === 'yok'/);
});

/* ------------------------------------------------------------------ */
/*  BAĞLANTI DÜĞMESİ                                                   */
/* ------------------------------------------------------------------ */

test('sıfır satırda bağlantı düğmesi DOM içine hiç girmiyor', () => {
  /*
    `baglanti_durumu` görünmeyen hedef için SIFIR SATIR dönüyor. Gizlenmiş
    bir düğme "bu profil var" sinyali olurdu; bu yüzden bileşen hiçbir şey
    çizmiyor.
  */
  assert.match(durumRpc, /GÖRÜNMEYEN HEDEF İÇİN SIFIR SATIR/);
  assert.match(sorgular, /rpc\('baglanti_durumu', \{ hedef: hedefId \}\)/);
  assert.match(baglantiDugmesi, /if \(!bilgi\) return null;/);
  /* Sıfır satır 0 SAYILMIYOR: veri katmanı null dönüyor. */
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function baglantiDurumu',
    'export async function baglantiKur',
  );
  assert.match(govde, /if \(!satir\) return null;/);
});

test('yedi durumun her birinin kendi metni var', () => {
  /*
    DURUM HAPIN KENDİSİ — kullanıcı kararı 24 Eylül 2026: durum hapın
    kendisi, eylem görünür menüde.

    ESKİ ŞART: "Sana istek gönderdi", "Bağlantınız var", "Bu isteği
    reddettin" ayrı satırda düz METİN, düğme değil; "⋯" onların altında
    ayrı satırda. Kullanıcı canlıdan telefon görüntüsü gönderdi: metinli
    dallar hap sırasını iki satıra (84 piksel) çıkarıyor ve /cv'deki tek
    satırlık hap sırasıyla ayrışıyordu.

    YENİ ŞART: her durum tek satır hap. "Bağlantıdasın" ve "İstek
    gönderildi" haplarının kendisi menü tetiği; eylem (kaldır / geri çek)
    menüde yazılı ve onaylı — gizli eylem yok. Hapın göstermediği bilgi
    (isteği kimin gönderdiği, kendi reddin) grubun erişilebilir adında.
    Ölçüm YORUMSUZ kaynakta: yorumlar eski metinleri gerekçe için anıyor.
  */
  const kod = yorumsuz(baglantiDugmesi);
  const metinler = [
    'Bağlantı kur',
    'İstek gönderildi',
    'İsteği geri çek',
    'Kabul et',
    'Reddet',
    'Bağlantıdasın',
    'aria-label="Sana bağlantı isteği gönderdi"',
    'aria-label="Bu isteği reddettin"',
    'Yeniden gönderilebilir',
  ];
  for (const metin of metinler) {
    assert.ok(kod.includes(metin), `bağlantı durumu metni eksik: ${metin}`);
  }
  /* Durum yazısı ayrı satırda yok: eski düz metin paragrafları kalktı. */
  assert.doesNotMatch(kod, /<p className="text-sm font-semibold text-gray-700">/);
  assert.doesNotMatch(kod, /Bağlantınız var|>Sana istek gönderdi</);
  /*
    "Bağlantıyı kaldır" düğmede değil, menüde ve onaylı (kullanıcı isteği,
    17 Eylül 2026): kaldırmak kolay bir dokunuş olmasın. Menünün tetiği
    profil başlığında "Bağlantıdasın" hapı, listede "⋯".
  */
  assert.match(baglantiDugmesi, /<BaglantiKaldirMenusu/);
  assert.match(kod, /<BaglantiKaldirMenusu[\s\S]{0,400}tetik=\{\{[\s\S]{0,200}Bağlantıdasın/);
  assert.match(kod, /<OnayliEylemMenusu[\s\S]{0,400}İstek gönderildi[\s\S]{0,300}etiket: 'İsteği geri çek'/);
  const menu = readFileSync(new URL('../src/components/sosyal/BaglantiKaldirMenusu.tsx', import.meta.url), 'utf8');
  assert.ok(menu.includes('Bağlantıyı kaldır'));
  assert.match(menu, /role="alertdialog"/, 'onay adımı yok');
  /* Tetik görünür bir düğme ve menüyü duyuruyor. */
  assert.match(menu, /aria-haspopup="menu"\s*aria-expanded=\{menuAcik\}/);
  /* Odak: Escape ve Vazgeç tetiğe dönüyor. */
  assert.match(menu, /requestAnimationFrame\(\(\) => tetikRef\.current\?\.focus\(\)\)/);
  assert.match(menu, /if \(e\.key === 'Escape'\) kapatVeTetigeDon\(\);/);
  /* Yedinci durum (engel) bir metin değil: satırın hiç çizilmemesi. */
  assert.match(baglantiDugmesi, /if \(!bilgi\) return null;/);
});

test('yeniden deneme anı tarih olarak yazılıyor', () => {
  assert.match(baglantiDugmesi, /from '\.\.\/\.\.\/lib\/tarih\.mjs'/);
  assert.match(baglantiDugmesi, /tarihMetni\(bilgi\.yenidenDenemeAni\)/);
});

test('bağlantı eylemleri kilitli ve iyimser güncelleme yok', () => {
  /*
    Kilit yalnız metin olsaydı çift tıklama ikinci bir istek atardı.
    Yerel durum ancak sunucu kabul ettikten SONRA yazılıyor: tersi,
    başarısız bir istekte "istek gönderildi" yalanı olurdu.
  */
  assert.match(baglantiDugmesi, /if \(islemde\) return;/);
  assert.match(baglantiDugmesi, /disabled=\{islemde\}/);
  const govde = govdeAl(yorumsuz(baglantiDugmesi), 'const eylemiCalistir', 'const govde =');
  assert.ok(govde.length > 0, 'eylem gövdesi bulunamadı');
  assert.ok(govde.indexOf('await eylem();') < govde.indexOf('setBilgi('));
  assert.match(govde, /setHataMesaji\(/);
});

/* ------------------------------------------------------------------ */
/*  /baglantilar SAYFASI                                               */
/* ------------------------------------------------------------------ */

test('tek başlık, tek liste: istek bölümleri kalktı', () => {
  /*
    Sayfada dört başlık vardı: "Bağlantılar" (h1), altında aynı adlı
    bölüm başlığı, sonra "Gelen istekler" ve "Gönderilen istekler".
    İkisi aynı kelimeyle, hepsi aynı ekranda.

    Gelen istek bildirim zilinin altında yanıtlanıyor; gönderilen
    isteğin durumu kişinin profilinde duruyor (BaglantiDugmesi:
    "İstek gönderildi" / "İsteği geri çek"). Bu sayfa artık tek bir
    şeyi gösteriyor: kurulmuş bağlantılar.
  */
  assert.match(baglantilar, /Bağlantılar\s*<\/h1>/);
  assert.doesNotMatch(baglantilar, /baslik="Gelen istekler"/);
  assert.doesNotMatch(baglantilar, /baslik="Gönderilen istekler"/);
  assert.doesNotMatch(baglantilar, /Bağlantı karşılıklı: iki taraf[\s\S]{0,40}<\/p>\s*<\/header>/);
  /* Gönderilen isteğin iki eylemi profildeki düğmede duruyor. */
  const dugme = oku('src/components/sosyal/BaglantiDugmesi.tsx');
  assert.match(dugme, /İstek gönderildi/);
  assert.match(dugme, /İsteği geri çek/);
  /* Ayrı rota ya da sekme adresi yok: tek adres. */
  assert.doesNotMatch(yorumsuz(baglantilar), /\/baglantilar\//);
});

test('kişi araması sayfanın içinde, üst çubuktakiyle aynı bileşen', () => {
  /*
    Bağlantılar sayfasının asıl işi "kimi bulayım". Kutu telefonda bir
    simgenin arkasında değil, açıkta. Sonuç listesi üst çubuktakiyle
    AYNI bileşen: iki yerde iki farklı arama davranışı olmasın.
  */
  assert.match(baglantilar, /<KullaniciAramaSonuclari/);
  assert.match(baglantilar, /placeholder="Kullanıcı adıyla ara"/);
});

test('boş durum iki çıkış yolu veriyor, çıkmaz sokak değil', () => {
  assert.match(baglantilar, /İlk bağlantını kur/);
  assert.match(baglantilar, /Öğrencileri keşfet/);
  /* Keşif arama kutusuna odaklanıyor: görünürlük kuralı sunucuda kalıyor. */
  assert.match(baglantilar, /aramaKutusu\.current\?\.focus\(\)/);
});

test('dört durum ayrı çiziliyor', () => {
  assert.match(baglantilar, /durum === 'yukleniyor'/);
  assert.match(baglantilar, /durum === 'hata'/);
  assert.match(baglantilar, /satirlar\.length === 0/);
  assert.match(baglantilar, /Bağlantılar alınamadı/);
});

test('karşı tarafın profili gelmiyorsa ad uydurulmuyor', () => {
  assert.match(baglantilar, /profil şu anda görüntülenemiyor/);
  assert.match(sorgular, /profil: profiller\.get\(kisiId\) \?\? null/);
});

test('yorum, mesaj ve bildirim merkezi bu sayfaya eklenmedi', () => {
  const temiz = yorumsuz(baglantilar);
  assert.doesNotMatch(temiz, /Yorum|Mesaj|Bildirim merkezi/);
});

test('bağlantı sayacı sayfaya götürüyor, bilinmiyorsa hiç çizilmiyor', () => {
  /*
    Sayı `sosyal_sayaclar`dan geliyor ve sıfır satır "sana verilmiyor"
    demek. Bilinmeyen sayı için ne rakam ne bağlantı çiziliyor.
    Bağlantı gerçek `<a href>`: orta tuş ve "yeni sekmede aç" çalışıyor.
  */
  assert.match(gorunum, /sayacDurumu === 'hazir' && sayaclar &&/);
  assert.match(gorunum, /href="\/baglantilar"/);
  assert.match(app, /temizYol === '\/baglantilar'/);
  assert.match(app, /<BaglantilarSayfasi/);
});

test('bağlantı sayısı yalnız sahibinde bağlantı, ziyaretçide düz metin', () => {
  /*
    `/baglantilar` BAKAN KİŞİNİN kendi bağlantı yönetim ekranı. Ziyaretçi
    sayacına bağlantı verilseydi kullanıcı karşısındakinin listesini
    göreceğini sanırdı; başkasının listesini gösteren hiçbir şey de yok.
  */
  const sayac = govdeAl(gorunum, 'const BaglantiSayaci', 'export const SosyalProfilGorunumu');
  assert.ok(sayac.length > 0, 'bağlantı sayacı bulunamadı');
  /* Etiket küçük harf (20 Eylül 2026); DAL değişmedi, yalnız yazım. */
  assert.match(sayac, /if \(!sahibiMi\) return <Sayac etiket="bağlantı" deger=\{deger\} \/>;/);

  /* Ziyaretçi dalı ERKEN DÖNÜYOR: `<a>` yalnız o dönüşten sonra kuruluyor. */
  const erkenDonusOncesi = sayac.slice(0, sayac.indexOf('if (!sahibiMi)'));
  assert.doesNotMatch(erkenDonusOncesi, /<a\b/);
  /* Tek bir `/baglantilar` bağlantısı var; ikinci bir yol açılmadı. */
  assert.equal(gorunum.split('href="/baglantilar"').length - 1, 1);
});

/* ------------------------------------------------------------------ */
/*  YÖNETİM — TALEP KUYRUĞU                                            */
/* ------------------------------------------------------------------ */

test('kabul iki KAPALI listeden seçim istiyor', () => {
  assert.match(talepKuyrugu, /bolumleriGetir/);
  assert.match(talepKuyrugu, /sektorleriGetir/);
  assert.match(talepKuyrugu, /<select/);
  /* Seçim yapılmadan kabul gönderilemiyor. */
  assert.match(talepKuyrugu, /Bölüm ve alan seçilmeden kabul edilemiyor\./);
});

test('yönetim notu her iki kararda da zorunlu', () => {
  /*
    Kutunun etiketi "Gerekçe" iken kimin okuyacağını söylemiyordu ve
    yönetici oraya kullanıcıya seslenen bir cümle yazabilirdi; o cümle
    denetim tablosunda kalır, kimseye ulaşmazdı. Etiket de hata cümlesi
    de artık notun nereye gittiğini söylüyor.
  */
  assert.match(talepKuyrugu, /Yönetim notu zorunlu/);
  assert.match(kararRpc, /gerekce-zorunlu/);
  assert.match(sorgular, /p_gerekce: girdi\.gerekce/);
});

test('kullanıcının serbest metni bir girdi kutusuna kopyalanmıyor', () => {
  /*
    Serbest metin forma önceden doldurulsaydı yönetici "zaten yazılmış"
    diye onaylardı; oysa `departments.ad` her zaman yöneticinin açık
    girdisi olmalı. Metin yalnız okunur gösteriliyor.
  */
  assert.doesNotMatch(talepKuyrugu, /value=\{talep\./);
  assert.doesNotMatch(talepKuyrugu, /defaultValue=\{talep\./);
  assert.match(talepKuyrugu, /\{talep\.yazilanBolum\}/);
  /* Karar RPC'si serbest metin parametresi almıyor. */
  const govde = govdeAl(
    yorumsuz(sorgular),
    'export async function bolumTalebiniKararaBagla',
    'function kararHatasi',
  );
  assert.ok(govde.length > 0, 'karar fonksiyonu bulunamadı');
  assert.doesNotMatch(govde, /requested_department|yazilanBolum/);
});

test('kuyrukta dört durum çizilir, boş kuyruk dürüst', () => {
  assert.match(talepKuyrugu, /durum === 'yukleniyor'/);
  assert.match(talepKuyrugu, /durum === 'hata'/);
  assert.match(talepKuyrugu, /talepler\.length === 0/);
  assert.match(talepKuyrugu, /Bekleyen bölüm talebi yok\./);
  assert.match(talepKuyrugu, /Talepler alınamadı/);
});

test('yönetim rotası mevcut kapıyı kullanıyor, yeni panel kurulmuyor', () => {
  assert.match(app, /temizYol === '\/yonetim\/bolum-talepleri'/);
  assert.match(app, /<BolumTalepleri/);
  /* Yetki kapısı depodaki mevcut bileşen. */
  assert.match(app, /temizYol === '\/yonetim\/bolum-talepleri'[\s\S]{0,400}?<AdminRouteGate/);
});

test('tarih kuyrukta da tek kaynaktan biçimleniyor', () => {
  assert.match(talepKuyrugu, /from '\.\.\/\.\.\/lib\/tarih\.mjs'/);
  assert.doesNotMatch(yorumsuz(talepKuyrugu), /toLocaleDateString/);
});

/* ------------------------------------------------------------------ */
/*  KARAR AÇIKLAMASI — İKİ AYRI KANAL                                  */
/* ------------------------------------------------------------------ */

test('karar iki ayrı metin istiyor: iç not ve kullanıcı açıklaması', () => {
  /*
    Tek alan olsaydı yönetici iç notu yazarken onu kullanıcının
    okuyacağını unutabilirdi. İki alan, iki ayrı yazma anı demek.
  */
  assert.match(sorgular, /p_gerekce: girdi\.gerekce/);
  assert.match(sorgular, /p_karar_aciklamasi: girdi\.kararAciklamasi/);
  assert.match(kararAciklamasiRpc, /aciklama-zorunlu/);
  /* Sunucunun iki kodu arayüzde iki AYRI cümleye eşleniyor. */
  const cumleler = govdeAl(yorumsuz(sorgular), 'const cumleler', '};');
  assert.match(cumleler, /'gerekce-zorunlu':/);
  assert.match(cumleler, /'aciklama-zorunlu':/);
});

test('karar formunda iki alan var ve etiketler kimin okuyacağını söylüyor', () => {
  assert.match(talepKuyrugu, /Yönetim notu \(kullanıcıya gösterilmez\)/);
  assert.match(talepKuyrugu, /Kullanıcıya gösterilecek açıklama/);
  /* İkisi de boşken karar gönderilemiyor. */
  assert.match(talepKuyrugu, /gerekceHatasi/);
  assert.match(talepKuyrugu, /kullaniciAciklamasiHatasi/);
  assert.match(talepKuyrugu, /kararAciklamasi: /);
  /* Kullanıcının serbest metni hâlâ hiçbir girdiye kopyalanmıyor. */
  assert.doesNotMatch(talepKuyrugu, /value=\{talep\./);
});

test('kullanıcı kendi satırındaki açıklamayı okuyor, yönetimin iç notunu değil', () => {
  assert.match(sorgular, /kararAciklamasi: data\.karar_aciklamasi \?\? null/);
  /* Denetim tablosu kullanıcıya kapalı; hiçbir sorgu ona bakmıyor. */
  assert.doesNotMatch(yorumsuz(sorgular), /bolum_talep_denetim/);
  /* İç notun adı kullanıcı ekranında hiç geçmiyor. */
  assert.doesNotMatch(yorumsuz(bolumTalebi), /gerekçe|gerekce|denetim/i);
});

test('karar açıklaması yoksa sebep hiç anılmıyor', () => {
  /*
    Eski satırlarda `karar_aciklamasi` NULL ve göç uydurma cümle yazmıyor.
    "Sebep belirtilmedi" demek de uydurma sayılır: yokluğu anlatan bir
    cümle, sebebin bir yerde durduğunu ima eder. Yalnız durum yazılıyor.
  */
  assert.match(bolumTalebi, /mevcut\.kararAciklamasi &&/);
  assert.doesNotMatch(
    yorumsuz(bolumTalebi),
    /sebep belirtilmedi|açıklama girilmedi|sebebi bilinmiyor/i,
  );
});

/* ------------------------------------------------------------------ */
/*  YÖNETİM PANELİ — KUYRUĞA GİRİŞ                                     */
/* ------------------------------------------------------------------ */

test('panelde "Bölüm talepleri" girişi var ve mevcut navigasyon kalıbını izliyor', () => {
  assert.match(panel, /Bölüm talepleri/);
  assert.match(panel, /onNavigate\('\/yonetim\/bolum-talepleri'\)/);
  /* Yeni bir navigasyon sistemi kurulmadı: öteki girişlerle aynı kalıp. */
  assert.match(panel, /onNavigate\('\/yonetim\/talepler'\)/);
  /*
    Kuyrukta kaç talep beklediği panelin özetinde YOK; olmayan bir sayıyı
    rozet diye basmak uydurma veri olurdu.
  */
  assert.doesNotMatch(yorumsuz(panel), /Bölüm talepleri[\s\S]{0,120}bekleyen/);
});

test('kuyruk girişi yönetici olmayan dalda DOM’a hiç girmiyor', () => {
  /*
    Görünürlük burada bir güvenlik sınırı: bağlantıyı CSS ile gizlemek
    yetmezdi. Panelin kendisi App içinde `isAdmin` koşulunun İÇİNDE
    çiziliyor; öteki dalda tek bir paragraf var, bağlantı hiç kurulmuyor.
  */
  const yoneticiDali = govdeAl(app, '{isAdmin ? (', 'Bu sayfa yalniz');
  assert.ok(yoneticiDali.includes('<AdminDashboard'), 'panel yönetici dalının içinde değil');
  assert.equal(
    app.split('<AdminDashboard ').length - 1,
    1,
    'panel ikinci bir yerde daha çiziliyor',
  );
  /* Rotanın kendisi de sunucu tarafı kapının arkasında. */
  assert.match(app, /temizYol === '\/yonetim\/bolum-talepleri'[\s\S]{0,400}?<AdminRouteGate/);
});

/* ------------------------------------------------------------------ */
/*  BİRLEŞİK EKRAN — SOLDA PROFİL/CV, SAĞDA SOSYAL PORTFOLYO           */
/* ------------------------------------------------------------------ */

test('/cv birleşik ekranı, /cv/yazdir yazdırılabilir CV', () => {
  /*
    İki adres AYRILDI çünkü iki farklı iş: biri profili yönetmek, öteki
    bir belgeyi almak. Tek adreste dursalardı yazdırma görünümü profili
    düzenleyen kullanıcının altından ekranı çeker, ya da tersine belge
    adresi paylaşılamazdı. Sunucu tarafı da ikisini de tanıyor; tanımasa
    doğrudan açılan `/cv/yazdir` 404 dönerdi.
  */
  assert.match(app, /if \(temizYol === '\/cv' \|\| temizYol === '\/cv\/yazdir'\) \{/);
  /* 17 Eylül 2026: CV sayfası profil fotoğrafının yolunu da alıyor. */
  assert.match(app, /if \(temizYol === '\/cv\/yazdir'\) \{\s*return \(\s*<CvPage\s+student=\{student\}\s+onBack=\{\(\) => navigate\('\/cv'\)\}/);
  assert.match(app, /return icerikSayfasi\([\s\S]{0,400}<main className=\{anaAlanSinifi\}>\{ogrenciProfilEkrani\(\)\}<\/main>,[\s\S]{0,80}'bg-white sm:bg-\[#F9FAFB\]',/);
  assert.match(orta, /'\/cv',/);
  assert.match(orta, /'\/cv\/yazdir',/);

  /*
    Birleşik ekran: ana görünüm tek sütun (kart + portfolyo); düzenleme
    kendi tek sütunlu ekranında (ProfilDuzenleme, 6 Ekim 2026).
  */
  assert.match(ogrenciProfili, /lg:col-span-12/);
  assert.match(ogrenciProfili, /<ProfilDuzenleme\b/);
  assert.match(ogrenciProfili, /\{sosyalPortfolyo\}/);
  assert.match(app, /sosyalPortfolyo=\{\n\s*<SosyalProfilSayfasi\n\s*gomulu/);
});

test('mobilde gönderi alanı kimlik kartının altında; masaüstü iskeleti aynı', () => {
  /*
    Mobil sıra kart → gönderiler → hesap eylemleri. Kariyer hedefi ve
    testler kartları ana görünümden KALKTI; aradaki iki `order` da
    onlarla gitti. Kartlar kopyalanmıyor: iki sütun sarmalayıcısı `lg`
    altında `contents`, kartlar `order-*` ile diziliyor; masaüstünde
    sarmalayıcılar `lg:block` ve `lg:order-none` ile DOM sırası. Sınıf
    dizeleri tek tek: sol yapışık kutu ve sağ `min-w-0` masaüstünde
    değişmedi, gönderi ızgarası sabiti de.
  */
  /* `gap-0 sm:gap-6`: telefonda kimlik bloğuyla ızgara arasında gri bant kalmıyor. */
  assert.match(ogrenciProfili, /grid grid-cols-1 gap-0 sm:gap-6 lg:grid-cols-12 items-start/);
  /*
    17 Eylül 2026: ANA GÖRÜNÜM tek sütun (kart üstte tam genişlik, galeri
    altında); DÜZENLEME iki sütun olarak kaldı. Dizeler iki dalda da literal.
  */
  /* 6 Ekim 2026: düzenleme ayrı ekran; ana görünümün iki sarmalayıcısı sabit dize. */
  assert.match(ogrenciProfili, /className="contents lg:block lg:col-span-12"/);
  assert.match(ogrenciProfili, /className="contents lg:block lg:col-span-12 min-w-0 lg:space-y-3"/);
  /* Mobil sıra: kart (order yok = 0) → gönderi 1 → hesap 2. */
  const kart = ogrenciProfili.indexOf('<ProfilBasligi');
  /* `-mx-4 sm:mx-0`: ızgara telefonda ekranın iki kenarına yaslı. */
  const gonderi = ogrenciProfili.indexOf('<div className="order-1 -mx-4 min-w-0 sm:mx-0 lg:order-none">');
  /* Hesap eylemleri kartın içinde (hesapEylemleri, 17 Eylül 2026): sıra kart → gönderi. */
  for (const [ad, i] of Object.entries({ kart, gonderi })) {
    assert.ok(i > 0, `${ad} bulunamadı`);
  }
  assert.ok(kart < gonderi, 'DOM masaüstü sırasında');
  /* Üçüncü ve sonraki `order` yok: kaldırılan kartların sınıfı geri gelmiyor. */
  assert.doesNotMatch(yorumsuz(ogrenciProfili), /order-[3-9]/);
  /* Ortada tek örnek: `space-y-3` mobilde ızgara `gap`iyle çakışmıyor. */
  assert.doesNotMatch(ogrenciProfili, /className="lg:col-span-4 lg:sticky lg:top-4 space-y-3"/);
  assert.ok(
    izgara.includes("export const PAYLASIM_IZGARASI = 'grid grid-cols-3 gap-px';"),
  );
});

test('CV eylemi yazdırılabilir belgeye gidiyor, birleşik ekrana değil', () => {
  /*
    `/cv` artık birleşik ekranın kendisi. "CV'yi görüntüle" oraya
    götürseydi düğme kullanıcıyı bulunduğu sayfaya geri koyardı — hiçbir
    şey yapmayan bir eylem.
  */
  assert.match(app, /onOpenCv=\{\(\) => navigate\('\/cv\/yazdir'\)\}/);
  /*
    Üçüncü çağrı `/agim`den geliyor: akıştaki "paylaşım oluştur" eylemi
    de birleşik ekrana götürüyor. Oluşturma ekranı orada; akışa ikinci
    bir kopyasını koymak aynı formu iki yerde tutmak olurdu.
  */
  /*
    Dördüncü çağrı CV oluşturma akışının "Proje ve dil eklemek için profilini
    aç" eylemi (17 Eylül 2026): kısa formda olmayan alanlar birleşik ekranda.
  */
  /*
    Beşinci çağrı "Başvur" kararının `profil-yok` dalı (4 Ekim 2026):
    oturumu açık ama öğrenci profili satırı olmayan kişi yeniden kayda
    değil, `/cv`deki "Öğrenci profilini oluştur" adımına gidiyor
    (lib/basvuru-devam.mjs, tests/basvuru-uc-durum.test.mjs).
  */
  /* Altıncı çağrı Aktivite ve Kaydedilenler'in "Profilime dön" bağlantısı (29 Aralık 2026). */
  assert.equal((app.match(/navigate\('\/cv'\)/g) ?? []).length, 6);
});

test('Başvurularım sağ sütundan kalktı ama yolu duruyor', () => {
  /*
    Bölüm profilin sağ sütunundan kaldırıldı; yerini sosyal portfolyo
    aldı. Başvuru takibi SİLİNMEDİ: kendi sekmesine döndü. Bir süre
    'applications' sekmesi 'profile'a çevriliyordu ve o çeviri kalsaydı
    hesap menüsündeki satır kullanıcıyı başvuru diye bir şey olmayan bir
    ekrana düşürürdü.
  */
  assert.doesNotMatch(ogrenciProfili, /basvuruListesi/);
  assert.doesNotMatch(ogrenciProfili, /baslik="Başvurularım"/);
  assert.doesNotMatch(ogrenciProfili, /id="basvuru"/);

  assert.match(app, /const istenenTab = activeTab;/);
  /* 14 Ekim 2026: ana kabuk içeriği `icerikSekmesi`ne bakıyor (/staj-ilanlari'da hep ilanlar). */
  assert.match(app, /const icerikSekmesi = stajIlanlariAdresi \? 'internships' : safeTab;/);
  assert.match(app, /\{icerikSekmesi === 'applications' && basvuruTakibi\}/);
  assert.match(app, /const basvuruTakibi = activeStudent \? \(/);
  assert.match(hesapSayfasi, /data-testid="account-sheet-applications"/);
  assert.match(hesapSayfasi, /onClick=\{onOpenApplications\}/);

  /* Sayaçlar da o ekrana götürüyor: sayının gittiği yerde aynı sayı var. */
  assert.match(ogrenciProfili, /onBasvurulariAc\?: \(altSekme\?: 'all' \| 'interviews'\) => void;/);
  assert.match(ogrenciProfili, /onBasvurulara=\{onBasvurulariAc \? \(\) => onBasvurulariAc\('all'\) : undefined\}/);
  assert.match(app, /setActiveTab\('applications'\);\n\s*setActiveSubTab\(altSekme \?\? 'all'\);/);
});

test('ziyaretçi dalı portfolyo satırını ve CV alanını DOM’a hiç sokmuyor', () => {
  /*
    Dişli menüsü, "Paylaş" düğmesi ve sahibin kendi listeleri artık sağ
    sütunda değil, sol sütundaki kimlik kartında çiziliyor. Veri ve
    eylemler yine bu sayfadan çıkıyor: `onPortfolyoSatiri` nesnesi bir
    effect'te kuruluyor ve o effect `sahibiMi` kapısını kendi içinde
    çekiyor — sahibi olmayan (ya da satırı gelmeyen) durumda dışarı
    `null` gidiyor, kart ne sayı ne eylem çiziyor. Gizlenmiş bir menü
    klavyeyle bulunur, çizilmeyen menü bulunmaz.

    Effect'in kapısı çizim dalındaki `if (!sahibiMi) return
    <GuvenliEkran/>` satırıyla AYNI değişkeni okuyor; ikinci bir
    sahiplik hesabı yok. Ziyaretçi dalı çizimde çok daha yukarıda dönüyor.

    CV kartı, profil tamamlanma oranı ve düzenleme alanları
    `StudentProfileView` içinde ve o bileşen sosyal ağaçta hiç geçmiyor:
    ziyaretçi görünümü `SosyalProfilGorunumu` ile çiziliyor.
  */
  const ziyaretciDali = sayfa.indexOf('if (ziyaretciYolu) {');
  const sahipDali = sayfa.indexOf('if (!sahibiMi) {\n    return <GuvenliEkran');
  assert.ok(ziyaretciDali > 0 && sahipDali > 0);
  assert.ok(ziyaretciDali < sahipDali, 'ziyaretçi dalı sahip dalından önce dönmeli');

  /* Satır nesnesi yalnız sahip kapısının arkasından çıkıyor; kapı dışına `null`. */
  assert.match(
    sayfa,
    /if \(!sahibiMi\) \{\n\s*onPortfolyoSatiri\(null\);\n\s*return;\n\s*\}\n\s*onPortfolyoSatiri\(\{/,
  );
  /* Sağ sütunda üst satır artık çizilmiyor. */
  assert.doesNotMatch(sayfa, /<PortfolyoUstSatiri/);

  /* Ziyaretçiye açıkça `sahibiMi={false}` geçiyor; varsayılana bırakılmıyor. */
  assert.match(sayfa, /<SosyalProfilGorunumu\n\s*profil=\{ziyaretciProfili\}\n\s*sahibiMi=\{false\}/);

  /*
    Sosyal ağaçta CV/profil düzenleme bileşenlerinin adı bile geçmiyor —
    satır "yukarı" verilirken de: prop ve geri çağrı adlarında kartın adı
    yok, kart sosyal dosyayı bilir, tersi olmaz.
  */
  for (const kaynak of [sayfa, gorunum]) {
    assert.doesNotMatch(kaynak, /StudentProfileView|CvAlani|CvPage|ProfilBasligi/);
  }
});

test('ziyaretçi görünümü iki sütun, ızgara sahibin ekranıyla aynı ölçüde', () => {
  /*
    Ziyaretçi görünümü TEK SÜTUNDU: kimlik kartı tam genişlikte duruyor,
    ızgara onun altından başlıyordu. Geniş ekranda kartın sağı boş
    kalıyor, kullanıcı fotoğrafları görmek için önce biyografiyi geçmek
    zorunda kalıyordu.

    İskelet birleşik ekrandakiyle (`/cv`) BİREBİR aynı olmalı: iki farklı
    profil yerleşimi olsaydı aynı kişi kendi ekranıyla başkasının ekranı
    arasında geçerken düzen kayardı. Bu yüzden iddia sınıf dizesini TEK
    TEK karşılaştırıyor, "iki sütun var mı" diye bakmıyor.
  */
  /*
    Telefonda sütunlar arası boşluk `gap-4`ten `gap-0`a indi: o boşluk
    kimlik bloğuyla ızgara arasında gri bir bant bırakıyordu ve profil
    tek bir beyaz yüzey olmalı. Geniş ekranda `sm:gap-6` duruyor.

    Testin AMACI değişmedi: iki ekranın iskeleti hâlâ dize dize aynı
    olmak zorunda.
  */
  /*
    17 Eylül 2026: iki sütun iki ekrandan da kalktı. Ziyaretçi görünümü de
    sahibin /cv ekranı gibi: üstte yatay kart, altında galeri. Düzenleme
    ekranı iki sütunlu iskeleti kullanmaya devam ediyor.
  */
  assert.match(ogrenciProfili, /grid grid-cols-1 gap-0 sm:gap-6 lg:grid-cols-12 items-start/);
  assert.doesNotMatch(gorunum, /lg:col-span-4 lg:sticky/);
  assert.match(gorunum, /<div className="space-y-0 sm:space-y-6">/);

  /*
    Izgara sabiti DEĞİŞMEDİ ve iki ekran da `gorunum="sade"` istiyor: iki
    kip olsaydı aynı paylaşım iki adreste iki farklı boyda görünürdü.
  */
  assert.ok(
    izgara.includes(
      "export const PAYLASIM_IZGARASI = 'grid grid-cols-3 gap-px';",
    ),
    'ızgara sabiti değişmemeli',
  );
  /* İki ekran yine aynı ızgarayı istiyor: `galeri` (Instagram gibi 3/4 sütun). */
  assert.match(gorunum, /<PaylasimIzgarasi[\s\S]{0,400}?gorunum="galeri"/);
  assert.match(sayfa, /<PaylasimIzgarasi[\s\S]{0,400}?gorunum="galeri"/);

  /* Sol sütun yalnız herkese açık alanlar: sahibin üst satırı burada yok. */
  assert.doesNotMatch(gorunum, /PortfolyoUstSatiri/);
});

test('şeritte iki sayaç; kişisel listeler kilitli satırda, sağ sütun doğrudan ızgarayla başlıyor', () => {
  /*
    ŞERİT İKİ SAYACA İNDİ (onaylanan tasarım, 15 Eylül 2026)

    "kaydedilen" ve "başvuru" paylaşım/bağlantıyla aynı dört hücreli
    şeritteydi. Ama bunlar profilin büyüklüğünü anlatan sayılar değil:
    kişinin KENDİ listeleri, yalnız ona görünüyorlar. Aynı şeritte
    dururken herkese açık bir profil bilgisi gibi okunuyorlardı.

    İkisi artık CV/düzenle düğmelerinin altında, KİLİT simgeli kendi
    satırında ve her biri kendi listesini açıyor — sayı kaybolmadı.

    "MÜLAKAT" ŞERİTTE YOK: beş hücre 390 piksele sığmıyordu (kullanıcı
    ekran görüntüsü). Sayı veri olarak duruyor — prop'lar silinmedi.

    Veri yolu TEK: kart sosyal veri çekmiyor, panel `onPortfolyoSatiri`
    ile yukarı veriyor (App → profil ekranı → kart). Bağlantı sayacı
    yine gerçek `<a href="/baglantilar">`.
  */
  /*
    17 Eylül 2026: kartın kendi büyük sayacı (`Sayac`).
    18 Eylül 2026: üçüncü hücre "takip" (takip edilen şirket sayısı,
    `sosyal_sayaclar.takip`); dikey ayraç kalktı — üç hücrede iki çizgi
    şeridi parçalıyordu, şirket sayfasının sayaç şeridiyle aynı kural.
  */
  /*
    19 Eylül 2026: şerit telefonda fotoğrafın YANINA taşındı (1. satır,
    2. sütun) ve yatay çizgileri kalktı.

    20 EYLÜL 2026: o yerleşim tamamen kalktı. Kullanıcı bütün profil
    görüntülerinin şirket kalıbında olmasını istedi; şerit tam
    genişliğe, kimlik bandının altına indi ve ayırıcısı şirketteki
    `border-t border-gray-100 pt-3` oldu. İddianın ÖLÇTÜĞÜ ŞEY AYNI:
    şeritte hangi üç sayaç var, aralarında ayraç var mı, kişisel
    listeler (kaydedilen / başvuru) şeride sızmış mı.

    24 EYLÜL 2026 (X kalıbı): şerit tek satır, satır içi sayaç oldu
    (`SAYAC_SATIRI`); ızgara ve üstteki çizgi kalktı. Ölçülen şey yine
    aynı; yalnız şeridin başlangıç işareti yeni kabın dizesi.
  */
  assert.match(govdeAl(profilBasligi, '<div className={OGRENCI_SAYAC_SATIRI}', '</div>'), /\{sayacIcerigi\}/);
  /* 29 Aralık 2026: telefon başlığı aynı üç sayacı çiziyor; içerik tek yerde. */
  const serit = govdeAl(profilBasligi, 'const sayacIcerigi = (', '\n  );');
  for (const etiket of ['paylaşım', 'bağlantı', 'takip']) {
    assert.match(serit, new RegExp(`<Sayac[^>]*etiket="${etiket}"`), `${etiket} sayacı şeritte`);
  }
  assert.match(serit, /deger=\{satir\.sayaclar\.takip\}\s*etiket="takip"/);
  assert.doesNotMatch(serit, /divide-x/, 'sayaçlar arasında dikey çizgi yok');
  for (const etiket of ['kaydedilen', 'başvuru']) {
    assert.doesNotMatch(
      serit,
      new RegExp(`etiket="${etiket}"`),
      `${etiket} sayaç şeridinden kalktı`,
    );
  }
  assert.doesNotMatch(serit, /mülakat|grid-cols-4|grid-cols-5/, 'şerit üç hücre');
  assert.match(profilBasligi, /mulakatSayisi: number;/, 'sayı veri olarak duruyor');

  /*
    Kişisel listeler "Ayarlar ve hareketler" (☰) menüsünde (17 Eylül 2026):
    gerçek sayı ve kendi ekranına giden eylem.
  */
  assert.match(profilBasligi, /etiket: 'Kaydedilen ilanlar',[\s\S]{0,120}sag: kaydedilenSayisi,\s*onClick: menudenGit\(onKaydedilenlere\)/);
  assert.match(profilBasligi, /etiket: 'Başvurular',[\s\S]{0,120}sag: basvuruSayisi,\s*onClick: menudenGit\(onBasvurulara\)/);

  assert.match(serit, /href="\/baglantilar"/);
  /* "takip" de 19 Eylül 2026'dan beri gerçek bir adres (bkz. takip-arayuzu). */
  assert.match(serit, /href="\/takip"/);
  assert.match(sayacOgesi, /<a\n\s*href=\{href\}/);
  /*
    Sağ sütunda satır yok: ne içe aktarma ne bileşen çağrısı ne panel
    iskeletinde sayaç çubuğu. (Ad yorumda geçiyor: neyin nereye gittiği
    orada yazılı.)
  */
  assert.doesNotMatch(sayfa, /<PortfolyoUstSatiri|from '\.\/PortfolyoUstSatiri'/);
  const panelIskeleti = govdeAl(sayfa, "kip === 'panel' ? (", ') : (');
  assert.doesNotMatch(panelIskeleti, /h-5 w-24/);
  assert.match(panelIskeleti, /<PaylasimIzgarasi paylasimlar=\{\[\]\} durum="yukleniyor" gorunum="galeri" \/>/);
  /* Tek yol: panel → App state → profil ekranı → kart. */
  assert.match(app, /onPortfolyoSatiri=\{setSosyalPortfolyoSatiri\}/);
  assert.match(app, /sosyalPortfolyoSatiri=\{sosyalPortfolyoSatiri\}/);
  assert.match(
    ogrenciProfili,
    /portfolyo=\{sosyalPortfolyo \? \{ satir: sosyalPortfolyoSatiri \} : undefined\}/,
  );
  assert.doesNotMatch(profilBasligi, /sosyalSayaclariGetir|kendiSosyalProfiliGetir|supabase/);
  /* Dişli menüsü karta olduğu gibi geçiyor; satırları burada seçilmiyor. */
  /*
    `@ad` satırı da aynı nesneden: panel `kullaniciAdi`yi satıra koyuyor,
    kart yalnız değer varsa (`satir?.kullaniciAdi &&`) çiziyor — null'da
    satır yok, yer tutucu yok; adresi `profilYolu` üretiyor.
  */
  assert.ok(
    /kullaniciAdi: profil\?\.kullaniciAdi \?\? null,/.test(sayfa) &&
      /\{satir\?\.kullaniciAdi && \(\n\s*<a\n\s*href=\{profilYolu\(satir\.kullaniciAdi\)\}/.test(
        profilBasligi,
      ) &&
      /<span className="select-none">@<\/span>\n\s*\{satir\.kullaniciAdi\}/.test(profilBasligi),
    'kullanıcı adı tek yoldan (panel satırı) karta iniyor ve null iken çizilmiyor',
  );
});

test('sosyal satır yokken kartta Paylaş ve dişli çizilmiyor, sayı uydurulmuyor', () => {
  /*
    Üç hâl, üç ayrı çizim: satır henüz okunmadıysa iki hücre iskelet;
    satır gelmediyse ya da sayaç RPC'si boş/hatalı döndüyse hücrelerde
    kısa durum cümlesi ve eylem alanında ne "Paylaş" ne dişli; satır
    varsa sayılar. Hiçbir dalda 0 ya da tire yazılmıyor — "sunucu
    vermedi" ile "gerçekten sıfır" aynı şey değil.

    GENİŞ "PAYLAŞ" DÜĞMESİ KARTTAN KALKTI

    Paylaşım girişi o gün sayfanın sol üstüne, Ağım'daki simgenin
    aynısına (`FotografPaylasGirisi`, Header'dan) taşındı. İki giriş
    birden bırakmak aynı işi yapan iki düğme demekti: biri kartın
    altında geniş ve metinli, öteki tepede simge — kullanıcı hangisinin
    ne yaptığını denemeden bilemezdi. (25 Eylül 2026: üst çubuktaki
    simge de kullanıcı isteğiyle kalktı; `/cv`de giriş "Paylaşımlar"
    başlığının yanındaki düğme — `sosyal-paylasim-arayuzu` sınıyor.)

    Dişli yerinde kaldı: kart ayarlarının yeri burası ve o eylemin
    paylaşımla ilgisi yok. Satır tek öğeyle kaldığı için `justify-end`
    yeterli; kaldırılan düğmenin yerinde boşluk durmuyor.
  */
  /* Satırda solda hesap eylemleri, sağda dişli (17 Eylül 2026). */
  /* Dişli karttan kalktı; satırları ☰ menüsünde aynı listeden (profilAyarOgeleri). */
  assert.match(profilBasligi, /const sosyalOgeler = satir \? profilAyarOgeleri\(satir\.menu\) : \[\];/);
  assert.doesNotMatch(profilBasligi, /\{satir\.onPaylasimOlustur && \(/);
  assert.doesNotMatch(profilBasligi, />\s*Paylaş\s*</);
  assert.doesNotMatch(profilBasligi, /<ProfilAyarMenusu /, 'dişli karttan kalktı; satırlar ☰ menüsünde');
  assert.match(profilBasligi, /sosyalHucre === 'hazir' && satir\?\.sayaclar && \(/);
  assert.match(profilBasligi, /Paylaşım, bağlantı ve takip sayısı alınamadı/);
  assert.doesNotMatch(profilBasligi, /deger=\{0\}|etiket="paylaşım" deger=\{0\}|\?\? 0/);
  assert.match(profilBasligi, /<SayacIskeleti \/>\n\s*<SayacIskeleti \/>/);
  /* Paneldeki kapı: yüklenirken `undefined`, sahibi değilse `null`, eylem koşullu. */
  assert.match(sayfa, /if \(profilDurumu === 'yukleniyor'\) \{\n\s*onPortfolyoSatiri\(undefined\);/);
  assert.match(
    sayfa,
    /onPaylasimOlustur: yayindaMi && alaniVarMi \? sabitEylemler\.paylasimOlustur : undefined,/,
  );
  /* Satır gelmediğinde sağ sütundaki dürüst hata kutusu duruyor. */
  assert.match(sayfa, /if \(gomulu\) \{[\s\S]{0,200}?<SosyalProfilHazirDegil/);
});

test('alt çubuktaki Profil birleşik ekranın kendi adresine gidiyor', () => {
  /*
    Düğme `setActiveTab('profile')` yapıyordu: aynı birleşik ekran `/`
    adresinde çiziliyor, yani aynı ekranın iki adresi vardı. Artık üst
    çubuktaki hesap bağlantısıyla AYNI prop'u çağırıyor — ikinci bir yol
    açılmadı.
  */
  const altCubukProfil = ustCubuk.indexOf('aria-label="Profilim"');
  assert.ok(altCubukProfil > 0, 'alt çubuktaki Profil düğmesi bulunmalı');
  const dugme = ustCubuk.slice(altCubukProfil, altCubukProfil + 1400);
  assert.ok(
    dugme.includes('if (onOpenProfilVeCv) {') && dugme.includes('onOpenProfilVeCv();'),
    'alt çubuk üst çubuktaki hesap bağlantısıyla aynı prop’u çağırmalı',
  );
  /* Prop verilmezse eski sekme davranışı yedekte kalıyor. */
  assert.ok(dugme.includes("setActiveTab('profile');"), 'yedek davranış korunmalı');
  assert.match(app, /onOpenProfilVeCv=\{\(\) => navigate\('\/cv'\)\}/);

  /*
    Seçili vurgusu ADRESE de bakıyor: /cv'ye götüren düğme, gittiği yerde
    sönük kalmamalı.
  */
  assert.ok(
    ustCubuk.includes(String.raw`const cvEkranindaMi = /^\/cv(\/|$)/.test(bulunulanYol);`),
    'adres /cv iken Profil seçili görünmeli',
  );
  assert.ok(ustCubuk.includes('const profildeMi = cvEkranindaMi ||'));
});

/* ------------------------------------------------------------------ */
/*  G AŞAMASI — ÜÇ KAVRAM AYRIŞTI                                      */
/* ------------------------------------------------------------------ */

test('/cv ana görünümünde "Profil bilgileri" listesi ve kurulum girişi yok', () => {
  /*
    ANA GÖRÜNÜM SADE: solda kim olduğun, sağda portfolyon.

    Doldurulacak alanların listesi bir GEZİNME aracı ve yeri düzenleme
    ekranı. Ana görünümde dururken sol sütunun yarısını kaplıyor,
    kullanıcıya her açılışta "burada eksiklerin var" diyordu — oysa aynı
    eksikler kimlik kartındaki rozetlerde zaten yazılı.

    "Sosyal profil oluştur" girişi de yok: 20260926050000 profili kayıtla
    birlikte SUNUCUDA açıyor. Arkasında kullanıcının vereceği bir bilgi
    olmayan bir karar sormak, olmayan bir adımı varmış gibi göstermek
    olurdu. Satır gelmediğinde çizilen şey bir kurulum çağrısı değil,
    dürüst bir hata kutusu.
  */
  assert.doesNotMatch(profilBasligi, /<Bolumler /);
  assert.doesNotMatch(ogrenciProfili, /oneCikanlar=\{oneCikanlar\}\n\s*secili=/);
  /* Kimlik kartı hâlâ ana görünümde ve tek çağrısı orada. */
  assert.equal((ogrenciProfili.match(/<ProfilBasligi\b/g) ?? []).length, 1);
  /* Kurulum ekranının tek çağrısı `/profil` dalında; gömülü kip hata yazıyor. */
  assert.doesNotMatch(ogrenciProfili, /SosyalProfilKurulum|Sosyal profil oluştur/);
  assert.match(sayfa, /if \(gomulu\) \{[\s\S]{0,200}?<SosyalProfilHazirDegil/);
});

test('kaldırılan bölümler silinmedi: düzenleme ekranının içindeler', () => {
  /*
    6 Ekim 2026 ("Profilini düzenle"): bölümler ProfilDuzenleme'de, her
    biri bir kez. Eski bölümler birleşti ama hiçbiri düşmedi: okul ve
    iletişim → Temel bilgiler + Eğitim; programlar, beceriler, diller →
    Yetenekler ve diller; projeler → Projeler ve bağlantılar; tercihler,
    testler ve sosyal profil "Diğer ayarlar"da.
  */
  /*
    11 Ekim 2026 (kullanıcının mobil tasarımı): kartlar Temel bilgiler,
    Yetenekler ve ilgi alanları, Projeler, Sertifikalar, CV ve "Diğer
    ayarlar"daki tercih, testler, sosyal profil. Temel bilgilerin beş alt
    bölümü (kişisel, bağlantılar, deneyim, eğitim, diller) kendi panelinde.
  */
  /* 22 Aralık 2026 (üç sütunlu tasarım): açılır kartlar kalktı, on iki bölüm eşit. */
  for (const kimlik of ['kisisel', 'egitim', 'deneyim', 'dil', 'yetenek', 'proje', 'sertifika', 'cv', 'baglanti', 'tercih', 'rozet', 'sosyal']) {
    assert.equal(
      (duzenlemeEkrani.match(new RegExp(`case '${kimlik}':`, 'g')) ?? []).length,
      1,
      `${kimlik} bölümü tam olarak bir kez çizilmeli`,
    );
  }
  /* Eski bölüm listesi bileşeni geri gelmedi. */
  assert.doesNotMatch(ogrenciProfili, /ProfilBolumListesi/);
  assert.doesNotMatch(duzenlemeEkrani, /ProfilBolumListesi/);
  /* Portfolyo yalnız ana görünümde. */
  assert.match(
    ogrenciProfili,
    /\{sosyalPortfolyo && \(\n\s*<div className="order-1 -mx-4 min-w-0 sm:mx-0 lg:order-none">\n\s*\{sosyalPortfolyo\}/,
  );
  /*
    Düzenlemeye giden kullanıcı kapısı tek (`bolumeGit`); ikinci
    `setDuzenleme(true)` geri/ileri tuşunun `#duzenle` kaydına dönüşü.
  */
  assert.equal((ogrenciProfili.match(/setDuzenleme\(true\)/g) ?? []).length, 2);
  assert.match(ogrenciProfili, /if \(window\.location\.hash === '#duzenle'\) \{\s*setDuzenleme\(true\);/);
});

test('tek düzenleme ekranı, iki ayrı bölüm, iki ayrı kayıt', () => {
  /*
    Sosyal alanlar dişliden açılan AYRI bir ekrandaydı; öğrenci alanları
    ise `/cv` düzenleme dalında. Tek bir profili düzenlemek için iki
    ekran ve iki giriş vardı. Ekran birleşti.

    KAYIT BİRLEŞMEDİ VE BİRLEŞMİŞ GİBİ GÖSTERİLMİYOR: öğrenci alanları
    `student_profiles`e, sosyal alanlar `social_profiles`a yazıyor.
    Tek bir "Kaydet" düğmesi tek bir sonuç iddia ederdi ve yarısı
    başarılı bir gönderimde o iddia yanlış olurdu. Bölümün kendi düğmesi,
    kendi durumu (bekliyor / gönderiliyor / kaydedildi / hata) ve kendi
    hata satırı var; ortak tek bir hata şeridi yok.

    Dişli menüsündeki giriş de kalktı: aynı işin iki kapısı olmasın.
  */
  /*
    6 Ekim 2026: sosyal alanlar kendi "Sosyal profil" satırında, fotoğraf
    üstteki kartta — her bölümün altında tekrarlanmıyor.
  */
  assert.match(duzenlemeEkrani, /b !== 'sosyal' \|\| Boolean\(sosyalProfilDuzenleme\)/);
  assert.match(duzenlemeEkrani, /baslik: 'Sosyal Profil'/);
  assert.match(ogrenciProfili, /sosyalProfilDuzenleme=\{sosyalProfilDuzenleme\}/);
  assert.match(app, /duzenlemeParcasi="fotograf"/);
  assert.match(app, /duzenlemeParcasi="sosyal"/);
  assert.match(duzenleme, /Sosyal profilin/);
  assert.match(duzenleme, /'bekliyor' \| 'gonderiliyor' \| 'kaydedildi' \| 'hata'/);
  assert.match(duzenleme, /Sosyal profili kaydet/);
  /* Hata satırı bölümün kendi formunun içinde; ekran düzeyinde şerit yok. */
  assert.match(duzenleme, /\{kayitHatasi && <KayitHatasi mesaj=\{kayitHatasi\} \/>\}/);
  assert.doesNotMatch(ogrenciProfili, /KayitHatasi|SosyalHata/);
  assert.doesNotMatch(duzenlemeEkrani, /KayitHatasi|SosyalHata/);
  /*
    Dişli artık düzenlemeye ve fotoğrafa götürmüyor: karta giden satırın
    `menu` alanı `Pick` ile yalnız portfolyo satırlarını taşıyor.
  */
  const menuTipi = govdeAl(sayfa, 'menu: Pick<', '>;');
  assert.doesNotMatch(menuTipi, /onDuzenle|onFotograf/);
  assert.match(menuTipi, /'onGorunurluk'/);
  /* Sosyal panelin tek çağrısı App'te ve düzenleme kipinde. */
  assert.match(app, /gomuluKip="duzenleme"/);
});

test('kariyer hedefi ve yetkinlik testleri kartları ana görünümde YOK; testlere giriş kartın içinde', () => {
  /*
    İki kart kimlik kartının altında duruyordu ve ana görünüm üç kutuya
    bölünüyordu. Karar: sayfa = profil kartı + ızgara + hesap eylemleri.
    Hedef düzenleme ekranındaki "Ne arıyorsun?" bölümünde ("Aradığın
    pozisyon", `targetRoles`) zaten dolduruluyor; kartın durum satırı
    `bolumeGit('tercih')` ile oraya gidiyor. Testler kartı ise testlere
    giden TEK yoldu (hesap menüsü yok); kalkınca giriş kimlik kartına
    tek satır olarak indi ve aynı `bolumeGit('rozet')` eylemine bağlı.
    Sayı uydurulmuyor: `earnedBadges` uzunluğu.
  */
  const temiz = yorumsuz(ogrenciProfili);
  assert.doesNotMatch(temiz, /Kariyer hedefin/);
  assert.doesNotMatch(temiz, /Yetkinlik testleri/);
  /* Veri ve yol duruyor: hedef alanı düzenleme ekranının `tercih` bölümünde, giriş de oraya. */
  /* 11 Ekim 2026: tercihler taslakta; alanlar TercihAyarlari'nda. */
  const tercihTemiz = yorumsuz(oku('src/components/profil/TercihAyarlari.tsx'));
  assert.match(oku('src/lib/profil-taslagi.mjs'), /hedefler: \[\.\.\.\(s\.targetRoles \?\? \[\]\)\],/);
  assert.match(temiz, /onEtiketDuzenle=\{\(\) => bolumeGit\('tercih'\)\}/);
  assert.match(tercihTemiz, /Aradığın pozisyon/);
  assert.match(duzenlemeEkrani, /<TercihAyarlari t=\{t\} degistir=\{degistir\} \/>/);
  assert.equal((duzenlemeEkrani.match(/case 'rozet':/g) ?? []).length, 1);
  /* Karta giden iki prop: gerçek sayı ve mevcut eylem. */
  assert.match(temiz, /rozetSayisi=\{rozetler\.length\}/);
  assert.match(temiz, /onTestlere=\{\(\) => bolumeGit\('rozet'\)\}/);
  /* Testlere giriş ☰ menüsünde (17 Eylül 2026); sayı uydurulmuyor. */
  const kartTemiz = yorumsuz(profilBasligi);
  assert.match(kartTemiz, /etiket: 'Yetkinlik testleri',[\s\S]{0,160}sag: rozetSayisi > 0 \? `\$\{rozetSayisi\} rozet` : undefined,\s*onClick: menudenGit\(onTestlere\)/);
});

test('arama en az üç harf istiyor ve profile_id kullanmıyor', () => {
  /*
    Üç harf altında istek ATILMIYOR: sunucu zaten sıfır satır dönüyor ve
    o sıfır "sonuç yok" değil "henüz arama yok" demek. Sayı tek yerden
    (`ARAMA_EN_AZ_HARF`) geliyor; iki yerde yazılsaydı biri değiştiğinde
    arayüz ya boşuna istek atar ya da sunucunun bulacağı sonucu hiç
    sormazdı.

    Kimlik hiç taşınmıyor: RPC `profile_id` döndürmüyor ve gezinme
    kullanıcı adıyla yapılıyor. Kimlik listesi, ileride yazılacak her
    sorguya hazır bir hedef listesi olurdu.
  */
  assert.match(arama, /ARAMA_EN_AZ_HARF/);
  assert.doesNotMatch(yorumsuz(arama), /profilId|profile_id/);
  assert.doesNotMatch(yorumsuz(sorgular), /profilId: String\(satir\.profile_id\)/);
  /*
    Yorumsuz kaynak: gerekçe yazısı sınırın nerede olduğunu anlatmak için
    `sahibiMi` adını anmak zorunda; bayrak olarak ALINMIYOR.
  */
  assert.doesNotMatch(yorumsuz(arama), /sahibiMi/);
});

test('kişi arama kutusu: üst çubukta ve rehberde, /cv içinde yok', () => {
  /*
    Kişi araması üst çubuktan (`hidden lg:block`) ve rehber sayfasının
    kendi kutusundan. /cv içindeki mobil kutu bilinçli olarak
    kaldırıldı; telefonda üst çubukta kutu olmadığı için mobil kişi
    arama yolu rehber kutusu. Sayfa `KullaniciArama` diye bir şey
    çizmiyor ve içe aktarmıyor. Sonuç mantığı tek parçada
    (`KullaniciAramaSonuclari`); rehber onu yalnız oturum açıkken ve
    terim varken, gömülü kipte çiziyor — üç harf sınırı parçanın içinde.
  */
  const rehberMerkezi = oku('src/components/RehberMerkezi.tsx');
  assert.doesNotMatch(sayfa, /KullaniciArama/);
  assert.ok(ustCubuk.includes('<div className="hidden lg:block flex-1 min-w-0 max-w-xl mx-4">'));
  assert.match(arama, /export const KullaniciAramaSonuclari/);
  assert.doesNotMatch(arama, /export const KullaniciArama\b/);
  assert.match(ustCubuk, /<KullaniciAramaSonuclari\s*sorgu=\{kisiSorgusu\}/);
  assert.match(
    rehberMerkezi,
    /\{ogrenci && terim \? \(\s*<React\.Suspense fallback=\{null\}>\s*<KullaniciAramaSonuclari sorgu=\{arama\} onNavigate=\{onNavigate\} gomuluBaslik="Kişiler" \/>\s*<\/React\.Suspense>/,
  );
  /*
    Rehber merkezi ön render ediliyor (scripts/onrender.mjs, Node'da
    statik derleme). `KullaniciArama` → `queries/sosyal` → `supabase`
    zinciri modül yüklenirken `import.meta.env` okuyor; statik import
    edilirse ön render "merkez listeleri çizilemedi" ile düşüyor (74f5eef'te
    ölçüldü). Parça bu yüzden yalnız `React.lazy` + dinamik `import()` ile
    geliyor; statik `import { KullaniciAramaSonuclari }` satırı yasak.
  */
  assert.doesNotMatch(rehberMerkezi, /^import .*['"]\.\/sosyal\/KullaniciArama['"]/m);
  assert.match(
    yorumsuz(rehberMerkezi),
    /React\.lazy\(\(\) =>\s*import\('\.\/sosyal\/KullaniciArama'\)\.then\(\(m\) => \(\{ default: m\.KullaniciAramaSonuclari \}\)\)/,
  );
  /* Geciktirme ve `sosyalKullaniciAra` çağrısı tek yerde: Header'da ve rehberde yok (rehber yorumu adı anıyor, kodu değil). */
  for (const kaynak of [ustCubuk, yorumsuz(rehberMerkezi)]) {
    assert.doesNotMatch(kaynak, /sosyalKullaniciAra|GECIKME_MS/);
  }
  assert.equal((arama.match(/sosyalKullaniciAra\(/g) ?? []).length, 1);
});

test('üye sayısı NULL iken hiçbir sayı çizilmiyor', () => {
  /*
    `uye_sayisi` yalnız ÜYE OLUNAN toplulukta dolu; ötekilerde `null` ve
    NULL "sıfır" değil "sana verilmiyor" demek. 0 basmak, ölçülmemiş bir
    sayı uydurmak olurdu. Veri katmanı da `Number(null)`ı sıfıra
    çevirmiyor.
  */
  /* 28 Aralık 2026 (kullanıcı kararı): sayı üyeye de yazılmıyor. */
  assert.doesNotMatch(yorumsuz(topluluklar), /\{topluluk\.uyeSayisi\}/);
  assert.match(sorgular, /satir\.uye_sayisi === null \|\| satir\.uye_sayisi === undefined\n?\s*\? null/);
  /* Üye olmayana boş liste + "içerik yok" DEĞİL, sebep yazılıyor. */
  assert.match(
    readFileSync(new URL('../src/components/sosyal/KulupSayfasi.tsx', import.meta.url), 'utf8'),
    /Paylaşımlar kulüp üyelerine özel/,
  );
  assert.doesNotMatch(yorumsuz(topluluklar), /henüz içerik yok/i);
});

test('kitle seçimi yok: profil paylaşımı tek kitleyle gidiyor', () => {
  /* 28 Aralık 2026, kullanıcı kararı; ayrıntı kulup-ve-profil-paylasimi.test.mjs. */
  assert.doesNotMatch(yorumsuz(olustur), /baglantilarim|alan-toplulugum|name="paylasim-kitlesi"/);
  /* Üyelik hatası yutulmuyor, Türkçe cümleye çevriliyor. */
  assert.match(sorgular, /'kulup-uyeligi-yok':/);
});

test('/topluluklar rotası App içinde tek dala bağlı', () => {
  /*
    Liste ve detay AYNI bileşende: ikisi de `sosyal_topluluklar`
    okumasından besleniyor ve katılma eylemi ikisinde de aynı satırı
    değiştiriyor. İki bileşen olsaydı aynı üyelik iki yerden yazılırdı.
  */
  assert.match(
    app,
    /if \(temizYol === '\/topluluklar' \|\| temizYol\.startsWith\('\/topluluklar\/'\)\) \{/,
  );
  assert.equal((app.match(/<TopluluklarSayfasi\b/g) ?? []).length, 1);
  assert.match(app, /slug=\{hamSlug\}/);
});

test('meta satırı iki öğrenci ekranında aynı sırada: okul → bölüm → sınıf → alan → şehir → katılma', () => {
  /*
    Kullanıcı bildirimi (24 Eylül 2026): /cv'de okul / bölüm · sınıf /
    katılma sırası, başkasının profilinde okul / alan + bölüm aynı satırda
    / katılma — aynı bilgiler iki ekranda farklı sırada okunuyordu.
    Ziyaretçide bölüm ile sınıf AYRI öğe (kullanıcı metni resmî bölümü
    taklit etmesin), ama sıra aynı. Alan öğesi /cv'de yok.
  */
  const sira = (kaynak, etiketler) =>
    etiketler.map((etiket) => {
      const yer = kaynak.indexOf(`etiket="${etiket}"`);
      assert.ok(yer > 0, `${etiket} öğesi yok`);
      return yer;
    });
  /* 8 Aralık 2026: "Alan" öğesi "Mesleki alan" (45 alan) oldu; sıra aynı. */
  const ziyaretci = sira(gorunum, ['Okul', 'Bölüm', 'Sınıf', 'Mesleki alan', 'Şehir', 'Katılma']);
  assert.deepEqual([...ziyaretci].sort((a, b) => a - b), ziyaretci, 'ziyaretçi meta sırası');
  const cv = sira(profilBasligi, ['Okul', 'Bölüm', 'Konum', 'Katılma']);
  assert.deepEqual([...cv].sort((a, b) => a - b), cv, '/cv meta sırası');
});
