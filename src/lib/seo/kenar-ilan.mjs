/**
 * KENARDA İLAN SAYFASI — CANLI VERİDEN (12 Ekim 2026)
 *
 * SORUN
 * -----
 * İlan HTML'i yalnız derlemede üretiliyordu ve ara katman "dosya yoksa 404"
 * diyordu. Dağıtım yalnız `main`e birleştirmede oluyor (saatlik otomasyonun
 * dağıtım adımı `if: false`). Sonuç:
 *
 *   · yeni yayımlanan ilan, bir sonraki birleştirmeye kadar doğrudan açılınca
 *     404 + noindex alıyordu (uygulama içinden tıklayan görmüyordu);
 *   · kapatılan ilan, bir sonraki dağıtıma kadar "açık" JobPosting ile
 *     yayında kalıyordu;
 *   · başlığı değişen ilanın eski adresi, kayıt hâlâ yayındayken 404'tü.
 *
 * ÇÖZÜM — MEVCUT MİMARİDE, YENİ ÇATI YOK
 * -------------------------------------
 * /ilan/<adres> isteğinde ara katman ilanı Supabase'ten ANONİM anahtarla
 * okuyor (satır politikası yalnız `status = 'published'` olanı açıyor) ve
 * sayfayı derlemeyle AYNI modülle çiziyor (ilan-sayfasi.mjs, sayfa-html.mjs).
 * Sonuç kenar önbelleğinde kısa süre tutuluyor (60 sn taze + 1 saat bayat,
 * onbellek-politikasi.mjs); bayat kopyayı alan istek arkada tazeliyor,
 * açılan sayfa da ilanı canlı okuyor. Veritabanına giden istek sayısı sınırlı.
 *
 *   tek eşleşme, adres kanonik      200, görünür ilan + canonical + JSON-LD
 *   tek eşleşme, adres farklı       301 → kanonik adres (eski başlık,
 *                                   kısaltılmış bağlantı, ham kimlik)
 *   eşleşme yok, ilan kapanmış      301 → ilgili sayfa (şirket, şehir ya da
 *                                   /staj-ilanlari; bkz. kapananIlanHedefi,
 *                                   19 Aralık 2026)
 *   eşleşme yok / iki eşleşme       404 + noindex (taslak, incelemede,
 *                                   kapatılmış, arşivlenmiş ya da hiç yok —
 *                                   anonim okuma bunları ayırt ETMİYOR, bu
 *                                   yüzden var-yok bilgisi sızmıyor)
 *   veri okunamadı / ayar yok       'yedek': derlemede yazılan dosya varsa
 *                                   o sunuluyor; yoksa 503 (404 DEĞİL — geçici
 *                                   bir hata kalıcı "yok" gibi bildirilmesin)
 *
 * Bilinmeyen adresler ana sayfaya YÖNLENDİRİLMİYOR.
 */
import { ilanAdresiniCoz, ilanYolu, kacir } from './metin.mjs';
import { ILAN_SECIMI, OZET_SECIMI, ozetleriBagla, BENZER_SECIMI, benzerIlanlariSec, ilanSayfasi, sonBasvuruDurumu, ilanInceMi, ilanIcerikTarihi } from './ilan-sayfasi.mjs';
import { sayfaHtml } from './sayfa-html.mjs';
import { zorunluVeriGetir } from './veri-kaynagi.mjs';
import { ilanSehirBaglantisi } from './sehir-sayfalari.mjs';

const KENAR_ZAMAN_ASIMI_MS = 2500;

/*
  BENZER İLAN ADAYLARI — ZORUNLU DEĞİL (13 Ekim 2026)

  İlanın kendisi zorunlu okuma: okunamazsa yedek dosya ya da 503. Benzer
  ilanlar ise süs değil ama sayfanın varlık nedeni de değil: bu okuma
  düşerse (zaman aşımı, ağ, 5xx) bölüm çizilmiyor, sayfa yine 200 ve
  kabukla PARALEL istendiği için bekleme eklemiyor. Aday kümesi en yeni
  200 yayındaki ilanla sınırlı: yanıt küçük kalıyor, seçim
  (benzerIlanlariSec) aynı şirket ve aynı şehri bu küme içinde arıyor.
*/
const BENZER_ADAY_SINIRI = 200;
const BENZER_ZAMAN_ASIMI_MS = 1500;

/** StajımVar özeti: zorunsuz. Okunamazsa ilan özetsiz (ve reklamsız) çiziliyor. */
async function ozetGetir(ayar, getir, aralik) {
  try {
    return await zorunluVeriGetir({
      kaynak: 'ilan-ozeti',
      taban: ayar.taban,
      anahtar: ayar.anahtar,
      yol: `/rest/v1/ilan_ozetleri?${aralik}&limit=2&select=${encodeURIComponent(OZET_SECIMI)}`,
      zamanAsimiMs: BENZER_ZAMAN_ASIMI_MS,
      deneme: 1,
      getir,
    });
  } catch {
    return [];
  }
}

async function benzerAdaylari(ayar, getir) {
  try {
    return await zorunluVeriGetir({
      kaynak: 'benzer-ilanlar',
      taban: ayar.taban,
      anahtar: ayar.anahtar,
      yol:
        `/rest/v1/listings?status=eq.published&order=posted_at.desc.nullslast,created_at.desc` +
        `&limit=${BENZER_ADAY_SINIRI}&select=${encodeURIComponent(BENZER_SECIMI)}`,
      zamanAsimiMs: BENZER_ZAMAN_ASIMI_MS,
      deneme: 1,
      getir,
    });
  } catch {
    return [];
  }
}

/**
 * @param {object} o
 * @param {string} o.yol                  istek yolu ("/ilan/...")
 * @param {{taban?: string, anahtar?: string}} o.ayar
 * @param {typeof fetch} o.getir
 * @param {() => Promise<string|null>} o.kabukGetir
 * @param {(yol: string) => Promise<boolean>} [o.gorselVarMi]
 * @param {(ham: string) => string} o.konumEtiketi
 * @param {(slug: string) => Promise<boolean>} [o.sirketSayfasiVarMi]
 * @param {number} [o.simdi]
 * @returns {Promise<{tur: 200, html: string, yol: string} | {tur: 301, konum: string, kapanan?: boolean} | {tur: 404} | {tur: 'yedek', neden: string}>}
 */
export async function ilanIsteginiCoz({ yol, ayar, getir, kabukGetir, gorselVarMi, konumEtiketi, sirketSayfasiVarMi, simdi = Date.now() }) {
  const parca = yol.slice('/ilan/'.length);
  if (!parca || parca.replace(/\/+$/, '').includes('/')) return { tur: 404 };
  const cozum = ilanAdresiniCoz(parca);
  if (!cozum) return { tur: 404 };

  const suzgecYaz = (sutun) => cozum.tamKimlik
    ? `${sutun}=eq.${cozum.tamKimlik}`
    : `${sutun}=gte.${cozum.onek}-0000-0000-0000-000000000000&${sutun}=lte.${cozum.onek}-ffff-ffff-ffff-ffffffffffff`;
  const suzgec = suzgecYaz('id');
  /*
    HEPSİ AYNI ANDA (23 Aralık 2026): kabuk, benzer ilanlar ve özet eskiden
    ilan satırı geldikten SONRA isteniyordu; önbellekte olmayan her açılış iki
    veritabanı turu bekliyordu. Üçü de ilanın kendisine ihtiyaç duymuyor (özet
    aynı kimlik aralığıyla sorulabiliyor). İkisi zorunsuz ve kendi hatasını
    yutuyor; yönlenen ya da olmayan ilanda sonuçları beklenmiyor.
  */
  const ilanSozu = zorunluVeriGetir({
    kaynak: 'ilan',
    taban: ayar.taban,
    anahtar: ayar.anahtar,
    yol: `/rest/v1/listings?status=eq.published&${suzgec}&limit=2&select=${encodeURIComponent(ILAN_SECIMI)}`,
    zamanAsimiMs: KENAR_ZAMAN_ASIMI_MS,
    deneme: 2,
    getir,
  });
  const yanVeri = Promise.all([
    kabukGetir().catch(() => null),
    benzerAdaylari(ayar, getir),
    ozetGetir(ayar, getir, suzgecYaz('listing_id')),
  ]);
  let satirlar;
  try {
    satirlar = await ilanSozu;
  } catch (hata) {
    return { tur: 'yedek', neden: hata?.message || 'veri okunamadı' };
  }
  if (satirlar.length === 0) {
    const konum = await kapananIlanHedefi({ kimlik: cozum.tamKimlik || cozum.onek, ayar, getir, sirketSayfasiVarMi });
    return konum ? { tur: 301, konum, kapanan: true } : { tur: 404 };
  }
  if (satirlar.length !== 1) return { tur: 404 };

  const ilan = satirlar[0];
  const kanonik = ilanYolu(ilan);
  if (yol !== kanonik) return { tur: 301, konum: kanonik };

  const [kabuk, adaylar, ozetler] = await yanVeri;
  if (!kabuk) return { tur: 'yedek', neden: 'kabuk okunamadı' };
  ozetleriBagla([ilan], ozetler);

  const sirketSlug = ilan.companies?.slug;
  const sirketSayfasiVar = sirketSlug && sirketSayfasiVarMi ? await sirketSayfasiVarMi(sirketSlug) : Boolean(sirketSlug);
  const benzerler = benzerIlanlariSec(ilan, adaylar, { simdi });
  const { s } = ilanSayfasi(ilan, konumEtiketi, simdi, { sirketSayfasiVar, benzerler });
  if (s.gorsel && gorselVarMi && !(await gorselVarMi(s.gorsel))) delete s.gorsel;
  return { tur: 200, html: sayfaHtml(kabuk, kanonik, s, {}), yol: kanonik };
}

/*
  KAPANAN İLAN → İLGİLİ SAYFAYA 301 (19 Aralık 2026)

  9 Kasım'dan beri yayında olmayan ilan 410 dönüyordu. Search Console
  bunları "Bulunamadı (404)" altında sayıyor (19 Aralık: 118 adres, son
  örneklerin hepsi kapanan /ilan/ sayfaları) ve eski bağlantıyla gelen
  ziyaretçi hata sayfasında kalıyordu. Artık kapanan ya da arşivlenen ilan
  kalıcı olarak ilgili sayfaya yönleniyor:

    1. şirketin sayfası var ve şirketin en az bir açık ilanı var
       → /sirket/<slug>
    2. ilin şehir sayfası var (sehir-sayfalari.mjs, ilanIli kuralı)
       → /staj-ilanlari/<şehir>
    3. ikisi de yok → /staj-ilanlari

  Hedef verisi `kapanan_ilan_hedefi` fonksiyonundan geliyor (göç
  20270322010000): anonim okuma kapanan ilanı görmüyor; fonksiyon yalnız
  hedef seçmeye yeten alanları veriyor. Taslak, hiç olmamış kayıt ya da
  belirsiz önek boş döner ve adres eskisi gibi 410 alıyor (var-yok bilgisi
  sızmıyor). Okuma düşerse de 410: geçici bir hata kalıcı bir 301'e
  dönüşmesin.

  İLAN YENİDEN YAYIMLANIRSA: önce yayındaki okuma yapılıyor, yani ilan
  açılır açılmaz adres yine 200. 301'in önbellek ömrü kısa (ara katmanda
  1 saat), tarayıcı da uzun süre eski hedefe gitmiyor.

  14 Ekim'de "başka ilana ya da merkeze yönlendirmek yumuşak 404" denip
  410'da kalınmıştı. Google'ın bu yönlendirmelerin bir kısmını yine
  "yumuşak 404" sayması mümkün; dizinden düşme açısından fark yok, kazanç
  eski bağlantıyla gelen ziyaretçinin ilgili ilanları görmesi.
*/
export async function kapananIlanHedefi({ kimlik, ayar, getir, sirketSayfasiVarMi }) {
  let satirlar;
  try {
    satirlar = await zorunluVeriGetir({
      kaynak: 'kapanan ilan hedefi',
      taban: ayar.taban,
      anahtar: ayar.anahtar,
      yol: `/rest/v1/rpc/kapanan_ilan_hedefi?p_kimlik=${encodeURIComponent(kimlik)}`,
      zamanAsimiMs: KENAR_ZAMAN_ASIMI_MS,
      deneme: 1,
      getir,
    });
  } catch {
    return null;
  }
  if (satirlar.length !== 1) return null;
  return kapananIlanHedefiSec(satirlar[0], {
    sirketSayfasiVar: satirlar[0]?.sirket_slug && sirketSayfasiVarMi ? await sirketSayfasiVarMi(satirlar[0].sirket_slug) : false,
  });
}

/** Saf seçim (test edilebilir). `satir`: kapanan_ilan_hedefi'nin bir satırı. */
export function kapananIlanHedefiSec(satir, { sirketSayfasiVar = false } = {}) {
  if (!satir || typeof satir !== 'object') return null;
  const slug = String(satir.sirket_slug ?? '').trim();
  if (slug && sirketSayfasiVar && Number(satir.sirket_acik_ilan) > 0) return `/sirket/${encodeURIComponent(slug)}`;
  const sehir = ilanSehirBaglantisi({ il: satir.il, city: satir.city, country_code: satir.country_code });
  if (sehir) return sehir.yol;
  return '/staj-ilanlari';
}

/**
 * İLAN SİTE HARİTASI — CANLI
 *
 * Yalnız yayındaki ve son başvurusu geçmemiş ilanlar; `lastmod` ilanın
 * içeriğinin son değiştiği gün (`content_updated_at`; yoksa `updated_at`;
 * StajımVar özeti daha yeniyse onun yazıldığı gün — ilanIcerikTarihi).
 * `updated_at` her gün kaynak kontrolüyle ilerliyor, 16 Aralık 2026'da 431
 * ilanın 418'inde bugündü: Google güvenilmeyen `lastmod`u yok sayıyor. Okuma başarısızsa `null` döner ve çağıran
 * derlemedeki yedek dosyayı sunar — boş bir harita ASLA sunulmuyor
 * (boş harita "hiç ilan yok" demek olurdu).
 */
export async function ilanHaritasiUret({ ayar, getir, site = 'https://stajimvar.com', simdi = Date.now() }) {
  let satirlar;
  try {
    satirlar = await zorunluVeriGetir({
      kaynak: 'ilan haritası',
      taban: ayar.taban,
      anahtar: ayar.anahtar,
      yol: '/rest/v1/listings?status=eq.published&select=id,title,updated_at,content_updated_at,application_deadline,description,responsibilities,required_skills&order=id.asc',
      zamanAsimiMs: 5000,
      deneme: 2,
      getir,
    });
  } catch {
    return null;
  }
  /*
    Özet tarihleri zorunsuz ve ilan okumasından SONRA (28 Aralık 2026):
    okunamazsa harita eskisi gibi yalnız ilan tarihiyle çıkıyor.
  */
  const ozetTarihi = new Map();
  try {
    const ozetler = await zorunluVeriGetir({
      kaynak: 'ilan-ozeti tarihleri',
      taban: ayar.taban,
      anahtar: ayar.anahtar,
      yol: '/rest/v1/ilan_ozetleri?select=listing_id,yazildi_at',
      zamanAsimiMs: 3000,
      deneme: 1,
      getir,
    });
    for (const o of Array.isArray(ozetler) ? ozetler : []) if (o?.listing_id) ozetTarihi.set(o.listing_id, o.yazildi_at);
  } catch {
    /* özetsiz tarih */
  }
  const satir = satirlar
    /* İnce ilan (lib/seo/ilan-sayfasi → ilanInceMi) noindex; haritaya da girmiyor. */
    .filter((i) => !sonBasvuruDurumu(i, simdi).suresiGecti && !ilanInceMi(i))
    .map((i) => {
      const lastmod = ilanIcerikTarihi({ content_updated_at: i.content_updated_at, updated_at: i.updated_at }, ozetTarihi.get(i.id)) || '';
      return `  <url><loc>${kacir(site + ilanYolu(i))}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
    })
    .sort()
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${satir}\n</urlset>\n`;
}
