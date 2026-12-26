import { ilanIli } from '../ilan-ili.mjs';

/**
 * ŞEHİR SAYFALARI — LİSTE, ADRES VE İLANDAN BAĞLANTI (15 Ekim 2026)
 *
 * Şehir sayfası (sehir-ilanlari.mjs) ve ilan sayfası (ilan-sayfasi.mjs) aynı
 * listeyi ve aynı il kararını kullanıyor. Bu modül yalnız lib/ilan-ili'ye
 * bağlı: sehir-ilanlari.mjs ilan-sayfasi.mjs'i içe aktardığı için ilan
 * sayfası bağlantıyı oradan alsaydı iki modül birbirini içe aktarırdı.
 *
 * Liste bilerek kapalı: yeni bir şehir ancak buraya yazılarak açılır.
 *
 * ANKARA, İZMİR, KOCAELİ, BURSA (23 Kasım 2026, kullanıcı kararı):
 * "ankara staj ilanları" gibi aramalar için. Ölçüldü: o gün açık ilan
 * Ankara 5, Kocaeli 5, İzmir 3, Bursa 1 — hepsi eşiğin (SEHIR_ESIGI, 10)
 * altında. Eşik altı sayfa noindex alıyor ve haritaya girmiyor; ilan
 * sayısı eşiğe ulaşınca kendiliğinden dizine açılıyor. Yani ince sayfa
 * dizine girmiyor ama adres hazır bekliyor.
 */
export const SEHIR_SAYFALARI = Object.freeze({
  istanbul: Object.freeze({ il: 'İstanbul', bulunma: "İstanbul'daki" }),
  ankara: Object.freeze({ il: 'Ankara', bulunma: "Ankara'daki" }),
  izmir: Object.freeze({ il: 'İzmir', bulunma: "İzmir'deki" }),
  kocaeli: Object.freeze({ il: 'Kocaeli', bulunma: "Kocaeli'ndeki" }),
  bursa: Object.freeze({ il: 'Bursa', bulunma: "Bursa'daki" }),
});

/**
 * KONU SAYFALARI — AYNI ALTYAPI, İL YERİNE BAŞLIK KURALI (12 Aralık 2026)
 *
 * /staj-ilanlari/<konu> şehir sayfasıyla aynı yoldan çiziliyor (ön render,
 * kenarda canlı veri, uygulama, aynı eşik ve sayfalama). Seçim kuralı
 * sehir-ilanlari.mjs'te (`listeSecicisi`). Şehir bağlantısı bu sayfalara
 * gitmiyor: ilanSehirBaglantisi yalnız SEHIR_SAYFALARI'na bakıyor.
 *
 * "zorunlu-staj" BİLEREK YOK: ilanın zorunlu stajı kabul ettiğini söyleyen
 * alan (mandatory_staj_accepted) 12 Aralık 2026'da yalnız 5 açık ilanda
 * dolu (1'i Türkiye). Bilinmeyeni "zorunlu staj ilanı" diye listelemek
 * yanlış olurdu; alan dolmadan sayfa açılmamalı.
 */
export const KONU_SAYFALARI = Object.freeze({
  'yaz-staji': Object.freeze({ ad: 'Yaz stajı' }),
  /*
    GOOGLE'IN ÖNERDİĞİ DARALTMALAR (26 Aralık 2026)

    "staj ilanları" aramasının altında Google Ücretli, Uzaktan, Uzun dönem,
    Banka gibi daraltmalar öneriyor. Yalnız veride AÇIKÇA işaretlenmiş alanla
    seçilebilenler açıldı (seçim kuralı sehir-ilanlari.mjs `listeSecicisi`):
      - ucretli-staj     is_paid = true (ücret yazmayan ilan ücretsiz sayılmıyor)
      - uzaktan-staj     work_type = 'Remote' (hibrit hariç)
      - uzun-donem-staj  term Long-term ya da başlıkta uzun dönem / part-time
      - banka-finans-staji  ilanın alanı "Finans, Bankacılık ve Sigorta"
    O gün ölçülen açık ilan: 27, 15, 31, 11 (hepsi eşiğin üstünde). Eşik
    altına düşen sayfa şehir sayfaları gibi kendiliğinden noindex alıyor.
    Teknokent (0 ilan) ve mühendislik (güvenilir alan yok) açılmadı.
  */
  'ucretli-staj': Object.freeze({
    ad: 'Ücretli staj',
    h1: 'Ücretli Staj İlanları',
    baslik: 'Ücretli Staj İlanları | StajımVar',
    tanim: 'ilanında ücretli olduğunu belirten',
    giris:
      'İlanında stajın ücretli olduğunu açıkça yazan açık staj ilanları. Ücret yazmayan ilan ücretsiz demek değil; bu listede yalnız ücretli olduğunu yazanlar var.',
    bos: 'Şu anda ücretli olduğunu belirten açık staj ilanı yok.',
    rehber: [
      ['Zorunlu stajda işyerinin ödemesi gereken en düşük ücreti ', 'staj ücreti hesaplama', '/araclar/staj-ucreti-hesaplama'],
      [' aracıyla görebilirsin.', '', ''],
    ],
  }),
  'uzaktan-staj': Object.freeze({
    ad: 'Uzaktan staj',
    h1: 'Uzaktan Staj İlanları',
    baslik: 'Uzaktan Staj İlanları | Online Staj Fırsatları - StajımVar',
    tanim: 'ilanında uzaktan çalışma yazan',
    giris:
      'İlanında uzaktan çalışma yazan açık staj ilanları; hibrit ilanlar bu listede yok. Bazı ilanlar yalnız belli ülkelerden başvuru kabul ediyor, ilan sayfasında yazıyor.',
    bos: 'Şu anda uzaktan çalışma yazan açık staj ilanı yok.',
    rehber: [
      ['Zorunlu stajını uzaktan yapacaksan önce okulunun kabul edip etmediğine bak: ', 'zorunlu staj rehberi', '/rehber/zorunlu-staj-rehberi'],
      ['.', '', ''],
    ],
  }),
  'uzun-donem-staj': Object.freeze({
    ad: 'Uzun dönem staj',
    h1: 'Uzun Dönem Staj İlanları',
    baslik: 'Uzun Dönem Staj İlanları | Part-time Staj - StajımVar',
    tanim: 'uzun dönem ya da yarı zamanlı',
    giris:
      'Okul dönemi boyunca haftada birkaç gün ya da aylarca süren uzun dönem ve yarı zamanlı staj ilanları. Seçim, ilanın dönem bilgisinden ya da başlığında uzun dönem, part-time geçmesinden yapılıyor.',
    bos: 'Şu anda açık uzun dönem staj ilanı yok.',
    rehber: [
      ['Büyük şirketlerin uzun dönem staj programlarının başvuru tarihleri ', '2027 staj takviminde', '/staj-takvimi'],
      ['.', '', ''],
    ],
  }),
  'banka-finans-staji': Object.freeze({
    ad: 'Banka ve finans stajı',
    h1: 'Banka ve Finans Staj İlanları',
    baslik: 'Banka Staj İlanları | Finans ve Sigorta Stajı - StajımVar',
    tanim: 'finans, bankacılık ve sigorta alanındaki',
    giris: 'Finans, bankacılık ve sigorta alanındaki açık staj ilanları.',
    bos: 'Şu anda finans, bankacılık ve sigorta alanında açık staj ilanı yok.',
    rehber: [
      ['Garanti BBVA ve İş Bankası gibi bankaların staj programları ', '2027 staj takviminde', '/staj-takvimi'],
      ['.', '', ''],
    ],
  }),
});

/** Şehir ya da konu sayfası tanımı; bilinmeyen slug için null. */
export function listeTanimi(slug) {
  if (Object.hasOwn(SEHIR_SAYFALARI, slug)) return { tur: 'sehir', ...SEHIR_SAYFALARI[slug] };
  if (Object.hasOwn(KONU_SAYFALARI, slug)) return { tur: 'konu', ...KONU_SAYFALARI[slug] };
  return null;
}

/** Ön render, önbellek ve uygulama rotası için bütün slug'lar. */
export const LISTE_SAYFASI_SLUGLARI = Object.freeze([...Object.keys(SEHIR_SAYFALARI), ...Object.keys(KONU_SAYFALARI)]);

export const sehirYolu = (slug, n = 1) => (n <= 1 ? `/staj-ilanlari/${slug}` : `/staj-ilanlari/${slug}/sayfa/${n}`);

/*
  ŞEHİR SAYFASINA İÇ BAĞLANTI

  /staj-ilanlari/istanbul yalnız 3 iç bağlantı alıyordu (hub ve kendi
  sayfalandırması); İstanbul'daki ilanların hiçbiri ona bağlanmıyordu.
  İlan sayfası ve ana sayfa bağlantıyı buradan alıyor. İl kararı şehir
  sayfasının seçimiyle AYNI: ilanIli(ilan) ve SEHIR_SAYFALARI. İkinci bir
  eşleştirme yok; listede olmayan il bağlantı almıyor.
*/
/** @returns {{yol: string, metin: string} | null} */
export function sehirBaglantisi(slug) {
  if (!Object.hasOwn(SEHIR_SAYFALARI, slug)) return null;
  return { yol: sehirYolu(slug), metin: `${SEHIR_SAYFALARI[slug].il} staj ilanları` };
}

/** İlanın ili bir şehir sayfasına karşılık geliyorsa o sayfanın bağlantısı. */
export function ilanSehirBaglantisi(ilan) {
  const il = ilanIli(ilan);
  if (!il) return null;
  const slug = Object.keys(SEHIR_SAYFALARI).find((s) => SEHIR_SAYFALARI[s].il === il);
  return slug ? sehirBaglantisi(slug) : null;
}
