import { ILCE_IL, TR_ILLERI, katla } from './il-bul.mjs';

/**
 * KONUM ÇÖZÜMLEME — il / ilçe / ülke (30 Kasım 2026)
 *
 * ÖLÇÜLEN SORUN: aynı gün /staj-ilanlari "İstanbul 111", /staj-raporu
 * "İstanbul 51" diyordu. Rapor `listings.il` sütununu sayıyordu ve bu
 * sütun yalnız bir toplu işle doluyordu; sonradan gelen 79 Türkiye ilanında
 * boştu. Liste ise ham `city` metninden kendisi türetiyordu ve ön render'ın
 * şehir dökümünde "Besiktas", "FABRIKA, İstanbul", "İstanbul, İzmir, Bursa,
 * Ankara" ayrı şehir gibi duruyordu.
 *
 * KURAL (tek yer; veritabanı tetikleyicisi aynı sözlükle aynı kuralı
 * uyguluyor — bkz. 20270130010000_konum_cozumleme.sql ve testi):
 *   1. Ülke kodu TR dışıysa il yok: `yurtdisi`.
 *   2. Metin boşsa `bos`.
 *   3. Metindeki il adları ve ilçe/semt sözlüğü toplanır. İlçe asla il
 *      olmaz; Beşiktaş, Ümraniye, Maslak İstanbul sayılır.
 *   4. Tam olarak BİR il çıkarsa o il. İkiden fazla il ("İstanbul, İzmir,
 *      Bursa, Ankara") ya da hiç il ("FABRIKA", "Türkiye") → `okunamadi`.
 *      İlan silinmez ve gizlenmez; yalnız şehir sayısına ve şehir
 *      süzgecine girmez, kontrol kuyruğuna düşer.
 *   5. Ülke kodu yoksa il yine çıkarılır ama durum `ulkesiz`: Türkiye
 *      sayısı ülke koduyla sayılıyor, ülkesi belirsiz ilan Türkiye'ye
 *      katılmıyor.
 *
 * İlçe yalnız GERÇEK ilçe adıysa yazılır (semt değil) ve Türkçe yazımıyla:
 * "Besiktas" → "Beşiktaş", "Umraniye" → "Ümraniye".
 */

export const KONUM_DURUMU = Object.freeze({
  IL: 'il',
  OKUNAMADI: 'okunamadi',
  BOS: 'bos',
  YURTDISI: 'yurtdisi',
  ULKESIZ: 'ulkesiz',
});

/** Gerçek ilçeler, Türkçe yazımıyla. Anahtar `ILCE_IL` ile aynı (katlanmış). */
export const ILCE_ADI = Object.freeze({
  adalar: 'Adalar', arnavutkoy: 'Arnavutköy', atasehir: 'Ataşehir', avcilar: 'Avcılar',
  bagcilar: 'Bağcılar', bahcelievler: 'Bahçelievler', bakirkoy: 'Bakırköy', basaksehir: 'Başakşehir',
  bayrampasa: 'Bayrampaşa', besiktas: 'Beşiktaş', beykoz: 'Beykoz', beylikduzu: 'Beylikdüzü',
  beyoglu: 'Beyoğlu', buyukcekmece: 'Büyükçekmece', catalca: 'Çatalca', cekmekoy: 'Çekmeköy',
  esenler: 'Esenler', esenyurt: 'Esenyurt', eyupsultan: 'Eyüpsultan', eyup: 'Eyüpsultan',
  fatih: 'Fatih', gaziosmanpasa: 'Gaziosmanpaşa', gungoren: 'Güngören', kadikoy: 'Kadıköy',
  kagithane: 'Kağıthane', kartal: 'Kartal', kucukcekmece: 'Küçükçekmece', maltepe: 'Maltepe',
  pendik: 'Pendik', sancaktepe: 'Sancaktepe', sariyer: 'Sarıyer', silivri: 'Silivri',
  sultanbeyli: 'Sultanbeyli', sultangazi: 'Sultangazi', sile: 'Şile', sisli: 'Şişli',
  tuzla: 'Tuzla', umraniye: 'Ümraniye', uskudar: 'Üsküdar', zeytinburnu: 'Zeytinburnu',
  cankaya: 'Çankaya', kecioren: 'Keçiören', yenimahalle: 'Yenimahalle', mamak: 'Mamak',
  etimesgut: 'Etimesgut', sincan: 'Sincan', altindag: 'Altındağ', pursaklar: 'Pursaklar',
  golbasi: 'Gölbaşı', polatli: 'Polatlı',
  konak: 'Konak', karsiyaka: 'Karşıyaka', bornova: 'Bornova', buca: 'Buca', bayrakli: 'Bayraklı',
  gaziemir: 'Gaziemir', cigli: 'Çiğli', balcova: 'Balçova', narlidere: 'Narlıdere',
  torbali: 'Torbalı', menemen: 'Menemen', urla: 'Urla', cesme: 'Çeşme', aliaga: 'Aliağa',
  kemalpasa: 'Kemalpaşa', karabaglar: 'Karabağlar',
  gebze: 'Gebze', cayirova: 'Çayırova', darica: 'Darıca', izmit: 'İzmit', korfez: 'Körfez',
  golcuk: 'Gölcük', dilovasi: 'Dilovası', kartepe: 'Kartepe',
  nilufer: 'Nilüfer', osmangazi: 'Osmangazi', yildirim: 'Yıldırım', gemlik: 'Gemlik',
  inegol: 'İnegöl', mudanya: 'Mudanya',
  corlu: 'Çorlu', cerkezkoy: 'Çerkezköy', kapakli: 'Kapaklı', suleymanpasa: 'Süleymanpaşa',
  ergene: 'Ergene', muratli: 'Muratlı',
  turgutlu: 'Turgutlu', salihli: 'Salihli', akhisar: 'Akhisar', yunusemre: 'Yunusemre',
  sehitkamil: 'Şehitkamil', sahinbey: 'Şahinbey', seyhan: 'Seyhan', cukurova: 'Çukurova',
  ceyhan: 'Ceyhan', tarsus: 'Tarsus', yenisehir: 'Yenişehir', selcuklu: 'Selçuklu', meram: 'Meram',
  melikgazi: 'Melikgazi', kocasinan: 'Kocasinan', odunpazari: 'Odunpazarı', tepebasi: 'Tepebaşı',
  kepez: 'Kepez', muratpasa: 'Muratpaşa', konyaalti: 'Konyaaltı',
});

const kelime = (k) => new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`);

function ulkeKodu(deger) {
  const kod = String(deger ?? '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(kod) ? kod : null;
}

/**
 * Ham metinden il ve ilçe — ülke kararı olmadan.
 * @param {string|null|undefined} ham
 * @returns {{ il: string|null, ilce: string|null, iller: string[] }}
 */
export function metindenIl(ham) {
  const temiz = katla(String(ham ?? ''));
  if (!temiz) return { il: null, ilce: null, iller: [] };
  const iller = new Set();
  for (const il of TR_ILLERI) {
    if (kelime(katla(il)).test(temiz)) iller.add(il);
  }
  /** @type {Array<{ yer: number, il: string, ad: string|undefined }>} */
  const ilceler = [];
  for (const [anahtar, il] of Object.entries(ILCE_IL)) {
    if (!il || !kelime(anahtar).test(temiz)) continue;
    iller.add(il);
    ilceler.push({ yer: temiz.indexOf(anahtar), il, ad: ILCE_ADI[anahtar] });
  }
  const liste = [...iller];
  if (liste.length !== 1) return { il: null, ilce: null, iller: liste };
  const il = liste[0];
  const ilce = ilceler
    .filter((x) => x.il === il && x.ad)
    .sort((a, b) => a.yer - b.yer)[0]?.ad ?? null;
  return { il, ilce, iller: liste };
}

/**
 * @param {{ city?: string|null, country_code?: string|null, countryCode?: string|null }} ilan
 * @returns {{ il: string|null, ilce: string|null, ulke: string|null, durum: string }}
 */
export function konumCoz(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  const ulke = ulkeKodu(i.country_code ?? i.countryCode);
  if (ulke && ulke !== 'TR') return { il: null, ilce: null, ulke, durum: KONUM_DURUMU.YURTDISI };
  const ham = String(i.city ?? '').trim();
  if (!ham) return { il: null, ilce: null, ulke, durum: ulke ? KONUM_DURUMU.BOS : KONUM_DURUMU.ULKESIZ };
  const { il, ilce } = metindenIl(ham);
  if (!ulke) return { il, ilce, ulke: null, durum: KONUM_DURUMU.ULKESIZ };
  return { il, ilce, ulke, durum: il ? KONUM_DURUMU.IL : KONUM_DURUMU.OKUNAMADI };
}

/** Kartta ve sayfada gösterilecek konum: "Beşiktaş, İstanbul" / "İstanbul"; çözülemezse null. */
export function konumEtiketiCoz(ilan) {
  const k = konumCoz(ilan);
  if (!k.il) return null;
  return k.ilce ? `${k.ilce}, ${k.il}` : k.il;
}
