import { duzMetin } from './seo/metin.mjs';
import { sehirBaglantisi } from './seo/sehir-sayfalari.mjs';

/**
 * ANA SAYFA: FIRSAT ŞERİDİ VE BÖLÜM BAĞLANTILARI (14 Ekim 2026)
 *
 * Ön render (scripts/onrender.mjs) ve uygulama (OpportunitiesHomeSection,
 * AnaSayfaBolumleri) bu modülü ortak kullanıyor: JavaScript'siz ilk HTML ile
 * JavaScript sonrası ana sayfa aynı bağlantıları taşıyor.
 */

/* ---------------------------------------------------------- fırsat şeridi */

/**
 * Fırsat sayfası "ince" mi — ön render'ın noindex koşulu TEK KAYNAK burada.
 *
 * scripts/onrender.mjs: `const firsatInce = firsatInceMi(f);` →
 * `dizinDisi: firsatInce`. Ana sayfa şeridi de bunu çağırıyor; iki yer
 * ayrışamıyor.
 *
 * 24 Kasım 2026: "boş değil" yetmiyordu. AdSense ikinci kez "düşük
 * değerli içerik" dedi; KYK kredi sayfası açıklamalıydı ama görünür
 * metni 59 kelimeydi. Açıklama ve koşullar birlikte FIRSAT_INCE_ESIGI
 * kelimenin altındaysa sayfa ince.
 */
export const FIRSAT_INCE_ESIGI = 120;

export function firsatInceMi(f) {
  const metin = `${duzMetin(f?.description) || ''} ${duzMetin(f?.eligibility) || ''}`;
  return metin.split(/\s+/).filter(Boolean).length < FIRSAT_INCE_ESIGI;
}

/** Şeritte en çok kaç fırsat. */
export const SERIT_ADEDI = 8;

/**
 * Ana sayfa şeridinin fırsatları.
 *
 * ÖLÇÜLEN SORUN: şerit "yayında, süresi geçmemiş, son başvuruya göre ilk 8"
 * seçiyordu ve 8 bağlantının 8'i de noindex sayfaya gidiyordu (açıklaması
 * ve koşulları boş, kalıp metinli fırsatlar). Ana sayfanın en görünür
 * bağlantıları dizin dışı sayfalara akıyordu.
 *
 * Artık yalnız DİZİNE AÇIK fırsatlar: yayında, adresi olan, süresi
 * geçmemiş (Türkiye takvim günü), ince olmayan. Sıra aynı: son başvurusu en
 * yakın önce, tarihsizler sonda; eşitlikte adres (slug). Eşitlik kuralı
 * ölçülerek eklendi: dizine açık 11 fırsatın 11'i tarihsizdi ve ilk HTML
 * derleme sorgusunun, uygulama veritabanının belirsiz NULL sırasını
 * kullanıyordu — iki taraf 11'in farklı 8'ini gösteriyordu. Yeterli fırsat yoksa şerit kısalıyor ya da
 * hiç çizilmiyor — noindex sayfayla doldurulmuyor, kural gevşetilmiyor.
 *
 * @param {Array<object>} firsatlar  `slug, status, application_deadline, description, eligibility` (snake_case)
 *   ya da uygulamanın `Opportunity` biçimi (`applicationDeadline`)
 * @param {string} bugun  Türkiye takvim günü, YYYY-AA-GG
 */
export function seritFirsatlari(firsatlar, bugun, adet = SERIT_ADEDI) {
  const gunu = (f) => String(f?.application_deadline ?? f?.applicationDeadline ?? '').slice(0, 10);
  const sira = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(gunu(f)) ? gunu(f) : '9999-12-31');
  return (Array.isArray(firsatlar) ? firsatlar : [])
    .filter((f) => f && f.slug && (f.status === undefined || f.status === 'published'))
    .filter((f) => !/^\d{4}-\d{2}-\d{2}$/.test(gunu(f)) || gunu(f) >= bugun)
    .filter((f) => !firsatInceMi(f))
    .sort((a, b) => sira(a).localeCompare(sira(b)) || String(a.slug).localeCompare(String(b.slug)))
    .slice(0, Math.max(0, adet));
}

/* -------------------------------------------------------- bölüm bağlantıları */

/**
 * Ana sayfadan bölüm sayfalarına giden bağlantılar.
 *
 * Ana sayfa yalnız /bolumler'e bağlanıyordu; "yazılım stajı", "mühendislik
 * stajı" aramalarının karşılığı olan bölüm sayfalarına JavaScript'siz bir
 * yol yoktu. Seçim: staj aramasında en sık geçen ve ilan alanı olan
 * bölümler. Adres yeni değil — hepsi var olan, dizine açık /bolum/ sayfası
 * (testte dist'e karşı denetleniyor).
 */
export const ANASAYFA_BOLUMLERI = [
  ['yazilim-muhendisligi', 'Yazılım Mühendisliği'],
  ['bilgisayar-muhendisligi', 'Bilgisayar Mühendisliği'],
  ['bilgisayar-programciligi', 'Bilgisayar Programcılığı'],
  ['elektrik-elektronik-muhendisligi', 'Elektrik-Elektronik Mühendisliği'],
  ['makine-muhendisligi', 'Makine Mühendisliği'],
  ['endustri-muhendisligi', 'Endüstri Mühendisliği'],
  ['insaat-muhendisligi', 'İnşaat Mühendisliği'],
  ['isletme', 'İşletme'],
  ['iktisat', 'İktisat'],
  ['grafik-tasarim', 'Grafik Tasarım'],
];

/* ------------------------------------------------- şehir sayfası bağlantısı */

/**
 * ANA SAYFADAN ŞEHİR SAYFASINA (15 Ekim 2026)
 *
 * /staj-ilanlari/istanbul yalnız 3 iç bağlantı alıyordu. Ana sayfada
 * "Tüm staj ilanları →" bağlantısının yanında duruyor; ön render ve uygulama
 * (AnaSayfaIlanBaglantilari) bağlantıyı buradan alıyor. Adres ve metin şehir
 * sayfası modülünden (SEHIR_SAYFALARI); listede yoksa bağlantı yok.
 */
export function anaSayfaSehirBaglantisi() {
  return sehirBaglantisi('istanbul');
}

/**
 * Ana sayfanın ilk HTML'inde görünen kart sayısı ve bağlantı satırının yeri.
 * Ön render ilk bu kadar kartı yazıp satırı hemen ardına koyuyor; uygulama
 * satırı aynı sıradaki kartın ardına koyuyor (MatchedInternshipsView,
 * `ilkKartlarSonrasi`). İki yer aynı sayıyı buradan okuyor.
 */
export const ANASAYFA_ILK_KART = 6;

/**
 * UYGULAMADA YENİ EKLENENLER LİSTESİ (16 Aralık 2026)
 *
 * Ön render ilk HTML'de 6 kart yazmaya devam ediyor (ana sayfa
 * /staj-ilanlari'nin alt kümesi olmasın diye). Uygulama açıldığında ise
 * liste şirket sınırından SONRA en az bu kadar kart gösteriyor; eksikse
 * sonraki sayfalar isteniyor. Ölçüldü: 24'lük ilk sayfada 17 Bosch ilanı
 * varken şirket sınırı 9 kart bırakıyordu.
 * "Daha fazla ilan göster" her basışta ANASAYFA_LISTE_ADIMI kart açıyor.
 *
 * 18 İLAN, TEK LİSTE (16 Aralık 2026, kullanıcı kararı): yeni eklenenler
 * tüm ilan listesiyle birleşti, şirket sınırı yok, sıra hep yeniden
 * eskiye (katalog sırası). Sayfada 18 ilan; giriş yapan öğrencide üstteki
 * 6 "Senin için" ilanıyla birlikte 24.
 */
export const ANASAYFA_LISTE_KART = 18;
export const ANASAYFA_LISTE_ADIMI = 18;

/* ------------------------------------------------- tanıtım metni */

/**
 * ANA SAYFA TANITIMI (16 Aralık 2026)
 *
 * Ana sayfanın ilk HTML'inde ilan kartları dışında okunacak özgün metin
 * yok denecek kadar azdı. Kısa bir "nasıl çalışır" bölümü: ön render ve
 * uygulama (AnaSayfaTanitim) aynı metni buradan alıyor, iki yerde aynı
 * içerik görünsün diye. Her iddia sitenin bugünkü işleyişine dayanıyor
 * (ilan bildirme formu, süresi geçen ilanların listelerden çıkması,
 * işveren ilanlarının ücretsiz olması); işleyiş değişirse metin de değişir.
 */
export const ANASAYFA_TANITIM = {
  baslik: 'StajımVar nasıl çalışır?',
  paragraflar: [
    "StajımVar, Türkiye'deki üniversite öğrencileri ve yeni mezunlar için staj ilanlarını tek yerde toplayan ücretsiz bir platform. İlanların çoğunu şirketlerin kendi kariyer sayfalarından buluyoruz; her ilanın altında asıl kaynağın bağlantısı duruyor, böylece başvuruyu doğrudan şirkete yapıyorsun. Bazı şirketler ilanını bize gönderiyor; o ilanlarda da başvuru şirkete yapılıyor, biz başvuru almıyoruz.",
    'Son başvuru tarihi geçen ilanları listelerden çıkarıyoruz. Bir ilanda yanlışlık görürsen ilan sayfasından bize bildirebilirsin.',
    "Staj aramak ilan bulmaktan ibaret değil. Bu yüzden zorunlu staj formundan staj sigortasına, CV'den mülakata kadar öğrencilerin en çok takıldığı konuları rehber yazılarımızda adım adım anlatıyoruz. İlk kez başvuracaksan şuradan başla:",
  ],
  baglantilar: [
    ['/rehber/staj-nasil-bulunur', 'Staj nasıl bulunur'],
    ['/rehber/zorunlu-staj-rehberi', 'Zorunlu staj rehberi'],
    ['/rehber/staj-cv-nasil-yazilir', "Deneyimin yokken staj CV'si"],
    ['/rehber/staj-mulakati', 'Staj mülakatına hazırlık'],
    ['/rehber/sahte-staj-ilanlari', 'Sahte staj ilanları nasıl anlaşılır'],
    ['/rehber', 'Tüm rehberler'],
  ],
  isveren: {
    metin: 'Stajyer aramak isteyen şirketler ilanını bize ücretsiz gönderebilir; ayrıntılar',
    yol: '/stajyer-nasil-alinir',
    baglanti: 'işveren rehberinde',
  },
};
