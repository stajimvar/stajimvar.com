/**
 * BELGE SAYFALARI İLE UYGULAMA BÖLÜMLERİNİN AYRIMI.
 *
 * Sitede iki farklı şey var ve ikisi aynı önbellek kuralını kaldırmıyor:
 *
 *   BELGE — herkese aynı gelen, kişiye göre değişmeyen sayfalar:
 *   anasayfa, ilan sayfaları, bölüm rehberleri, öğrenci rehberi. Bunların
 *   HTML'i ziyaretçiden bağımsız; kenardan saniyeler boyunca aynı cevap
 *   verilebilir ve verilmeli — ilk açılışta en pahalı bekleme burası.
 *
 *   UYGULAMA — oturuma bağlı ekranlar: profil, işveren tarafı, yönetim,
 *   CV, kaydedilenler. HTML kabuğu teknik olarak aynı olsa bile bu
 *   adresler kişiye ait bir bağlamda açılıyor; kenarda tutulan bir cevap
 *   yarın yanlış kişiye gidebilir. Bunlar önbelleğe HİÇ girmiyor.
 *
 * Ayrım burada tek bir yerde tanımlı ve `functions/_middleware.ts` ile
 * `tests/onbellek-politikasi.test.mjs` aynı listeyi okuyor: iki ayrı
 * kopya tutulsaydı biri değiştiğinde öteki sessizce eskirdi.
 */

/** Kişiye bağlı bölümler. Alt adresleri de kapsıyor. */
export const UYGULAMA_BOLUMLERI = [
  '/profil',
  '/isveren',
  '/yonetim',
  '/cv',
  '/baglantilar',
  /*
    /takip: oturum sahibinin takip ettiklerinin listesi. Kabuk HTML'i
    herkeste aynı olsa da /baglantilar ile aynı sınıfta — kişiye bağlı
    bir bölüm kenarda tutulmuyor.
  */
  '/takip',
  /*
    /kampusum: bakan öğrencinin okuluna göre kampüs paneli. Kabuk aynı
    olsa da kişiye bağlı bir bölüm; /takip ile aynı sınıfta.
  */
  '/kampusum',
  /* Sosyal akış: içeriği kişinin bağlantılarına göre değişiyor. */
  '/agim',
  '/bana-uygun',
  '/kaydedilen-firsatlar',
  '/sifre-yenile',
];

/**
 * Herkese açık belge bölümleri. Alt adresleri de kapsıyor.
 *
 * `/staj-ilanlari/istanbul` (14 Ekim 2026): şehir sayfası kenarda canlı
 * veriden çiziliyor; her istekte bütün ilanları okumamak için 60 sn
 * tutuluyor (kapanan ilan en geç bayatlık penceresi sonunda düşüyor).
 * `/staj-ilanlari` ve arşiv sayfaları BİLEREK dışarıda — onların davranışı
 * değişmedi.
 */
/* 23 Kasım 2026: öteki şehir sayfaları da aynı kenar çiziminden geçiyor. */
export const BELGE_BOLUMLERI = [
  '/ilan', '/bolum', '/rehber',
  '/staj-ilanlari/istanbul', '/staj-ilanlari/ankara', '/staj-ilanlari/izmir', '/staj-ilanlari/kocaeli', '/staj-ilanlari/bursa',
  '/staj-ilanlari/yaz-staji',
  /* 26 Aralık 2026: konu sayfaları da aynı kenar çiziminden geçiyor. */
  '/staj-ilanlari/ucretli-staj', '/staj-ilanlari/uzaktan-staj', '/staj-ilanlari/uzun-donem-staj', '/staj-ilanlari/banka-finans-staji',
];

const kirp = (yol) => yol.replace(/\/+$/, '') || '/';

const bolumdeMi = (yol, bolumler) => {
  const temiz = kirp(yol);
  return bolumler.some((b) => temiz === b || temiz.startsWith(`${b}/`));
};

export function uygulamaBolumuMu(yol) {
  return bolumdeMi(yol, UYGULAMA_BOLUMLERI);
}

/**
 * Bu adres herkese açık bir belge sayfası mı?
 *
 * Uygulama bölümleri önce eleniyor: `/isveren` ön render edilmiş bir
 * sayfa olsa da uygulama tarafına ait ve önbelleğe girmemeli.
 */
export function belgeSayfasiMi(yol) {
  if (uygulamaBolumuMu(yol)) return false;
  return kirp(yol) === '/' || bolumdeMi(yol, BELGE_BOLUMLERI);
}

/**
 * Oturum çerezi taşıyan istek önbelleğe hiç girmiyor.
 *
 * Belge sayfalarının HTML'i kişiye göre değişmiyor; yine de giriş yapmış
 * bir ziyaretçinin cevabını kenarda tutmuyoruz. Sebebi kurallı olmak
 * değil, hata payı: ileride kabuğa kişiye özel tek bir satır eklendiğinde
 * bu kapı zaten kapalı olsun. Supabase oturumunu `sb-...` çerezlerinde
 * tutuyor.
 */
export function oturumCereziVarMi(cerezBasligi) {
  if (!cerezBasligi) return false;
  return /(^|;\s*)sb-[^=]*=/.test(cerezBasligi);
}

/**
 * Belge sayfaları için önbellek başlığı.
 *
 * `max-age=0` — tarayıcı her seferinde soruyor; kullanıcı bayat sayfa
 * görmüyor. `s-maxage=60` — paylaşılan önbellek bir dakika boyunca aynı
 * cevabı veriyor. `stale-while-revalidate=300` — bir dakika dolduktan
 * sonraki ilk istek beklemeden bayat kopyayı alıyor, tazeleme arkada
 * yapılıyor.
 *
 * Üst sınır 60 saniye: yeni yayımlanan bir ilan en çok bir dakika gecikmeyle
 * görünür oluyor.
 *
 * DİKKAT — BU BAŞLIK TEK BAŞINA HİÇBİR ŞEY YAPMIYOR.
 * Ölçüldü (12 Eylül 2026, canlı):
 *   GET https://stajimvar.com/            → cf-cache-status: DYNAMIC
 *   GET https://stajimvar.com/bolum/...   → cf-cache-status: DYNAMIC
 *   GET https://stajimvar.com/assets/*.js → cf-cache-status: MISS (yani
 *                                            önbelleğe giriyor)
 * Cloudflare varsayılan davranışında HTML'i önbelleğe ALMIYOR; `s-maxage`
 * yazmak bunu değiştirmiyor. Bu yüzden önbellek ara katmanda Cache API
 * ile AÇIKÇA yapılıyor (bkz. `functions/_middleware.ts`). Başlık yine de
 * yazılıyor: tarayıcı ve varsa aradaki başka önbellekler için doğru
 * sözleşme bu.
 */
export const BELGE_ONBELLEGI = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

/** Kenar önbelleğinde bir kopyanın kaç saniye TAZE sayılacağı. */
export const BELGE_TAZELIK_SN = 60;

/**
 * Tazelik bittikten sonra kopyanın kaç saniye daha SUNULABİLECEĞİ.
 *
 * `stale-while-revalidate=300` ile aynı sayı: bu pencerede ziyaretçi
 * beklemeden bayat kopyayı alıyor, tazeleme arkada yapılıyor.
 */
export const BELGE_BAYAT_SN = 300;

/**
 * İLAN SAYFASINDA BAYAT PENCERE 1 SAAT (23 Aralık 2026)
 *
 * Tek bir ilana dakikada bir ziyaret gelmiyor; 5 dakikalık pencerede hemen
 * her doğrudan açılış veritabanını bekliyordu. Bayat kopya ANINDA gidiyor,
 * tazeleme arkada; kapanan ilanın kopyası o tazelemede siliniyor ve açılan
 * sayfa ilanı canlı veriden yeniden okuyup "bulunamadı"ya geçiyor.
 *
 * YALNIZ DERLEME KİMLİĞİ BİLİNİYORSA: bir saatlik kopya, arada yayın
 * çıktıysa artık olmayan /assets adlarını taşırdı. Kimlik anahtarda
 * (`onbellekAnahtariAdresi`), yani yeni yayın eski kopyayı hiç görmüyor.
 */
export const ILAN_BAYAT_SN = 3600;

/**
 * Cache API'ye YAZILAN kopyanın başlığı — ziyaretçiye giden değil.
 *
 * Ölçüldü (canlı, 23 Aralık 2026): kopya `s-maxage=60` ile yazılınca 80
 * saniye sonraki istek `HIT-BAYAT` değil `MISS` oluyordu. Cloudflare süreyi
 * uyguluyor (yerel wrangler uygulamıyordu, bkz. `kopyaKarari`), yani bayat
 * pencere hiçbir belge sayfasında çalışmıyordu. Saklama süresi pencerenin tamamı;
 * taze/bayat kararı yine yazılma damgasından. Bütün belge sayfaları
 * kullanıyor; yalnız derleme kimliği anahtara girebiliyorsa.
 */
export function saklamaBasligi(bayatSn) {
  return `public, max-age=0, s-maxage=${BELGE_TAZELIK_SN + bayatSn}`;
}

/**
 * Bir kopyanın yaşına göre ne yapılacağı.
 *
 * NEDEN ELLE HESAPLANIYOR
 * -----------------------
 * Ölçüldü (wrangler pages dev, 12 Eylül 2026): `cache.put` ile yazılan
 * kopya `s-maxage=60` başlığına rağmen 75 saniye sonra hâlâ `HIT`
 * dönüyordu — Cache API'nin yerel gerçeklemesi süreyi uygulamıyor.
 * Cloudflare kenarında davranış farklı olabilir; "ortama göre değişen
 * tazelik" ise ne test edilebilir ne de güvenilir.
 *
 * Bu yüzden yaş kopyanın içine yazılan zaman damgasından hesaplanıyor ve
 * karar burada veriliyor. Böylece yerelde ölçtüğümüz davranış canlıda da
 * aynı.
 */
export function kopyaKarari(yasSn, bayatSn = BELGE_BAYAT_SN) {
  if (!Number.isFinite(yasSn) || yasSn < 0) return 'yok';
  if (yasSn <= BELGE_TAZELIK_SN) return 'taze';
  if (yasSn <= BELGE_TAZELIK_SN + bayatSn) return 'bayat';
  return 'yok';
}

/**
 * Kenar önbelleği anahtarı: yalnız ADRES YOLU.
 *
 * Sorgu dizesi kasten dışarıda. Ön render her yol için TEK bir dosya
 * yazıyor; `?utm_source=...`, `?ulke=DE` ya da `?fbclid=...` aynı HTML'i
 * döndürüyor. Sorguyu anahtara katmak her pazarlama bağlantısı için ayrı
 * bir kopya üretir ve önbelleği neredeyse hiç isabet etmez hâle getirirdi.
 *
 * Ülke seçimi istemcide okunuyor (src/components/useGlobalListingPreferences.ts),
 * HTML'i değiştirmiyor.
 *
 * `derleme` verilirse anahtara giriyor: her yayın kendi kopyalarını tutuyor.
 *
 * @param {string} url
 * @param {string | null} [derleme]
 */
export function onbellekAnahtariAdresi(url, derleme = null) {
  const u = new URL(url);
  return `${u.origin}${u.pathname}${derleme ? `?derleme=${encodeURIComponent(derleme)}` : ''}`;
}

/**
 * KURTARMA İSTEĞİ ÖNBELLEKTEN OKUNMUYOR (17 Ekim 2026)
 *
 * index.html'deki varlık kurtarması, eksik bir JS/CSS dosyasında sayfayı
 * `?sv=<zaman>` ile BİR KEZ yeniliyor: amaç güncel varlık adlarını taşıyan
 * taze HTML'i almak. Anahtar sorgu dizesini attığı için bu istek aynı bayat
 * kopyaya düşüyordu (canlıda ölçüldü: `x-onbellek: HIT`) ve kurtarma hiçbir
 * şey onarmadan bitiyordu.
 *
 * Anahtar DEĞİŞMİYOR. Yalnız okuma atlanıyor; taze cevap yine aynı anahtara
 * yazılıyor, yani kurtarma isteği bayat kopyayı herkes için de tazeliyor.
 */
export const KURTARMA_PARAMETRESI = 'sv';

export function kurtarmaIstegiMi(url) {
  return new URL(url).searchParams.has(KURTARMA_PARAMETRESI);
}

/**
 * Bu istek kenar önbelleğinden okunabilir/yazılabilir mi?
 *
 * Üç koşul: GET olacak, herkese açık bir belge sayfası olacak ve oturum
 * çerezi TAŞIMAYACAK. Çerezli istek önbelleğe hiç bakmıyor — ne okuyor ne
 * yazıyor.
 */
export function kenardaTutulabilirMi({ yontem, yol, cerez }) {
  if (yontem !== 'GET') return false;
  if (oturumCereziVarMi(cerez)) return false;
  return belgeSayfasiMi(yol);
}

/** Uygulama bölümleri ve oturumlu istekler için. */
export const OZEL_ONBELLEK = 'private, no-store';

/**
 * Bu cevaba önbellek başlığı yazılmalı mı, yazılacaksa hangisi?
 *
 * `null` dönerse cevaba dokunulmuyor: HTML olmayan her şey (API yanıtları,
 * JSON, varlıklar) kendi başlıklarıyla geçiyor.
 */
export function onbellekBasligi({ yol, contentType, cerez }) {
  if (!contentType || !contentType.includes('text/html')) return null;
  if (oturumCereziVarMi(cerez)) return OZEL_ONBELLEK;
  if (uygulamaBolumuMu(yol)) return OZEL_ONBELLEK;
  if (belgeSayfasiMi(yol)) return BELGE_ONBELLEGI;
  return null;
}

/*
  `Vary: Cookie` YAZILMIYOR — bir tur yazıldı, ölçülüp geri alındı.

  Gerekçesi "ileride kabuğa kişiye özel bir satır eklenirse kapı zaten
  kapalı olsun" idi. Ama belge sayfalarının HTML'i çereze göre ZERRE
  değişmiyor: kişiselleştirmenin tamamı istemcide, oturum okunduktan
  sonra yapılıyor. Vary başlığı bu durumda hiçbir şeyi korumuyor, buna
  karşılık çerez değerini önbellek anahtarına katıyor: `cerez_rizasi`,
  `_ga`, `fbp` gibi her farklı çerez birleşimi ayrı bir kopya üretir ve
  isabet oranını sıfıra yaklaştırırdı.

  Oturum güvenliği Vary'den değil, kapının kendisinden geliyor:
  `kenardaTutulabilirMi` oturum çerezli isteği önbelleğe hiç sokmuyor —
  ne okutuyor ne yazdırıyor. Kabuğa kişiye özel bir satır eklenirse
  doğru adım Vary eklemek değil, o adresi UYGULAMA_BOLUMLERI'ne almak.
*/
