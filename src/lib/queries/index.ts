/**
 * Supabase veri erişim katmanı.
 *
 * Bileşenler doğrudan `supabase` istemcisini çağırmaz; buradaki fonksiyonları kullanır.
 * Her fonksiyon hata durumunda throw eder — çağıran taraf try/catch ile karşılar.
 */

import { yalnizSektorler } from '../kulup-kategorileri.mjs';
import { gorselSuzgecindenGecir } from '../gorsel-suzgeci';
import { supabase } from '../supabase';
import type { TablesUpdate } from '../database.types';
import type {
  ApplicationRecord,
  CompanyAccount,
  InternshipListing,
  SkillQuiz,
  StudentProfile,
} from '../../types';
import {
  toApplicationRecord,
  toCompanyAccount,
  toInternshipListing,
  toListingInsert,
  toSkillQuiz,
  toStudentProfile,
  toCompanyUpdate,
  toDbSkillCategory,
  profilKayitYuku,
  LISTING_COLUMNS,
  STUDENT_SELECT,
  type CompanyRowWithMembers,
  type EditorOzetiSatiri,
  type ListingRowWithCompany,
  type QuizRowWithQuestions,
  type StudentRowBundle,
} from './mappers';
import {
  basvuruGonder,
  basvuruKaydiOlustur,
  basvuruPaylasimIzniIstemciyle,
  type BasvuruGirdisi,
  type BasvuruKaydiGirdisi,
  type BasvuruSonucu,
} from '../basvuru-gonder';
import { requestPublishedListingsCatalog } from '../global-listings-api.mjs';
import { istanbulGunBaslangici, nabizAdedi } from '../kontrol-nabzi.mjs';
import { istanbulBugun } from '../istanbul-bugun.mjs';
import { translateError } from '../auth-sozlesmesi.mjs';

/** PostgREST hatalarını tek biçimde yükseltir. */
function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? 'bilinmeyen hata'}`);
}

// ---------------------------------------------------------------- İlanlar

const LISTING_SELECT = `
  ${LISTING_COLUMNS},
  companies ( name, slug, logo_url, cover_url, industry, size, location, description, rating )
`;

/**
 * Yayındaki ilanlar. Giriş yapılmamış ziyaretçi de çağırabilir —
 * RLS zaten yalnızca status = 'published' olanları döndürüyor.
 */
export async function fetchPublishedListings(): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('status', 'published')
    .order('posted_at', { ascending: false, nullsFirst: false });

  if (error) fail('İlanlar yüklenemedi', error);
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

/**
 * Rehber ve bölüm sayfalarındaki "açık ilanlar" bloğunun satırı.
 *
 * NEDEN AYRI BİR ŞEKİL: o blok altı kart çiziyor ve karttaki her şey
 * burada — başlık, şirket adı, logo, şehir. Blok bugüne kadar
 * `fetchPublishedListings` çağırıyordu, yani 42 kolon ve şirket
 * birleştirmesiyle YAYINDAKİ BÜTÜN İLANLARI indirip altı tanesini
 * kesiyordu (ölçüldü, 13 Eylül 2026: 363 KB). Aynı iş bu beş alanla
 * 40 KB'ye iniyor.
 *
 * Alan eşleştirmesi hâlâ istemcide (`alanEslestir` başlığa bakan bir
 * eşleyici, SQL'e çevrilebilir bir şey değil) — bu yüzden satır sayısı
 * değil, satırın GENİŞLİĞİ küçültüldü. Sonuç aynı: eşleşenler önce,
 * kalanlar arkadan dolduruyor.
 */
export interface RehberIlanKarti {
  id: string;
  title: string;
  city: string;
  companyName: string;
  companyLogo: string;
}

export async function fetchRehberIlanKartlari(): Promise<RehberIlanKarti[]> {
  const { data, error } = await supabase
    .from('listings')
    .select('id, title, city, companies ( name, logo_url )')
    .eq('status', 'published')
    .order('posted_at', { ascending: false, nullsFirst: false });

  if (error) fail('İlanlar yüklenemedi', error);
  type Satir = {
    id: string;
    title: string;
    city: string | null;
    companies: { name: string | null; logo_url: string | null } | null;
  };
  return (data as unknown as Satir[]).map((row) => ({
    id: row.id,
    title: row.title,
    city: row.city ?? '',
    /* Boş dize, `toInternshipListing` ile aynı yedek: kart ikisini de aynı çiziyor. */
    companyName: row.companies?.name ?? 'Bilinmeyen şirket',
    companyLogo: row.companies?.logo_url ?? '',
  }));
}

/**
 * BÖLÜM SAYFASININ İLAN BLOĞU — ham satırlar + etkin alanlar.
 *
 * Seçim kuralı istemcide değil, ortak modülde (`lib/bolum-ilanlari.mjs`):
 * ön render da aynı satır biçimini (snake_case) aynı fonksiyona veriyor,
 * yani JavaScript sonrası liste ilk HTML'dekiyle aynı ölçütle seçiliyor.
 * Sıra derlemeyle aynı: yayın tarihi en yeni önce, eşitlikte kimlik.
 * Kolonların hepsi ziyaretçiye açık (`alan_idleri`: göç 20261109010000;
 * `sectors`: etkin satırlar, aynı göç).
 */
export interface BolumIlanSatiri {
  id: string;
  title: string;
  city: string | null;
  country_code: string | null;
  work_type: string | null;
  application_deadline: string | null;
  alan_idleri: string[] | null;
  companies: { name: string | null; logo_url: string | null } | null;
}

export async function fetchBolumIlanVerisi(): Promise<{
  ilanlar: BolumIlanSatiri[];
  sektorler: { id: string; slug: string; ad: string }[];
}> {
  const [ilan, sektor] = await Promise.all([
    supabase
      .from('listings')
      .select('id, title, city, country_code, work_type, application_deadline, alan_idleri, description, responsibilities, required_skills, companies ( name, logo_url )')
      .eq('status', 'published')
      .order('posted_at', { ascending: false, nullsFirst: false })
      .order('id', { ascending: true }),
    /* `sectors` üretilmiş tiplerde yok (sosyal katman tablosu); sosyal.ts ile aynı köprü. */
    (supabase as unknown as { from: (tablo: string) => any })
      .from('sectors')
      .select('id, slug, ad')
      .eq('aktif', true)
      .order('sira', { ascending: true }),
  ]);
  if (ilan.error) fail('İlanlar yüklenemedi', ilan.error);
  if (sektor.error) fail('Alanlar yüklenemedi', sektor.error);
  return {
    ilanlar: (ilan.data ?? []) as unknown as BolumIlanSatiri[],
    sektorler: yalnizSektorler<{ id: string; slug: string; ad: string }>(sektor.data),
  };
}

export interface PublishedListingsCursor { value: string; id: string }
export interface PublishedListingsCatalogPage {
  listings: InternshipListing[];
  total: number;
  /*
    Şirket ve şehir sayısı SUNUCUDAN geliyor, yüklenmiş sayfadan değil.

    İstemci yalnızca ilk 24 kaydı görüyor; "62 ilan kaç şirkete ait"
    sorusunun cevabı orada yok. Sayaçlar bu yüzden `listings` dizisinden
    hesaplanınca sayfa boyunu ölçüyordu — ekranda 24/23/4 yazarken gerçek
    değerler 62/51/6'ydı (ölçüldü, 7 Eylül 2026).

    Üçü de `total` ile aynı sorgudan ve aynı anlık görüntüden çıkıyor.
  */
  companyTotal: number;
  cityTotal: number;
  /* Güven satırının verisi; bkz. lib/guven-satiri.mjs. */
  verifiedTotal: number;
  lastVerifiedAt: string | null;
  facets: {
    countries: Array<{ code: string; count: number }>;
    /*
      Alan dağılımı (20261109010000): `alan` = sectors.id. Ülke süzgecinden
      SONRA, tür süzgecinden ÖNCE ve TÜM sayfalar üzerinden sunucuda
      sayılıyor — arayüz elindeki 24 satırdan saysaydı ikinci sayfadaki
      alanlar hiç görünmezdi. İki alanlı ilan iki alanda da sayılıyor.
      Satır alan × tür: tür süzgeci istemcide olduğu için arayüz seçili
      türlerin sayılarını topluyor. `tip` = `tipler` dağılımındaki anahtar
      (NULL → 'siniflandirilmadi').
      Eski açılış tohumunda olmayabilir: yoksa undefined.
    */
    alanlar?: Array<{ alan: string; tip: string; count: number }>;
    /*
      Tür dağılımı (katalog v3, 20261026010000): ülke süzgecinden SONRA,
      tür süzgecinden ÖNCE ve tüm sayfalar üzerinden sunucuda sayılıyor
      (NULL → 'siniflandirilmadi'). Varsayılan staj listesinin kesin
      toplamı seçili türlerin toplamı. Eski açılış tohumunda yoksa undefined.
    */
    tipler?: Array<{ tip: string; count: number }>;
    /* İl dağılımı (v3, normalize `il`); şehir kutusu ve "ilanı olmayan il" kararı. */
    iller?: Array<{ il: string; count: number }>;
  };
  hasMore: boolean;
  nextCursor: PublishedListingsCursor | null;
  snapshot: string;
}

/**
 * Bugün (Europe/Istanbul) kaynağında açık olduğu doğrulanan yayındaki ilan
 * sayısı — tek `count` sorgusu, satır indirmiyor. Kurallar lib/kontrol-nabzi.
 * Alınamazsa ya da sıfırsa `null`: arayüz sayaç uydurmuyor.
 */
export async function fetchBugunDogrulananIlanSayisi(): Promise<number | null> {
  const { count, error } = await supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')
    .gte('source_verified_at', istanbulGunBaslangici());
  if (error) return null;
  return nabizAdedi(count);
}

/**
 * Bugün (Europe/Istanbul) siteye eklenen ve yayındaki ilan sayısı —
 * `created_at` ile tek `count` sorgusu (17 Aralık 2026, masaüstü İlanlar
 * tasarımındaki "Bugün N yeni ilan eklendi" satırı). İlanın kendi yayın
 * tarihi (`posted_at`) değil: kaynağı günler önce yayımlamış olabilir.
 * Alınamazsa ya da sıfırsa `null`: arayüz sayaç uydurmuyor.
 */
export async function fetchBugunEklenenIlanSayisi(): Promise<number | null> {
  const { count, error } = await supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')
    .gte('created_at', istanbulGunBaslangici());
  if (error) return null;
  return nabizAdedi(count);
}

/**
 * Yayındaki ilanlara yapılan başvuruların toplamı (17 Aralık 2026, son
 * masaüstü İlanlar tasarımındaki sayı şeridi). Her ilanın herkese açık
 * `applicants_count` sütunu toplanıyor; yalnız başvurusu olan ilanlar
 * indiriliyor. Alınamazsa ya da sıfırsa `null`: kutu çizilmiyor.
 */
export async function fetchYayindakiBasvuruSayisi(): Promise<number | null> {
  const { data, error } = await supabase
    .from('listings')
    .select('applicants_count')
    .eq('status', 'published')
    .gt('applicants_count', 0);
  if (error || !data) return null;
  const toplam = data.reduce(
    (t: number, satir: { applicants_count: number | null }) => t + (Number(satir.applicants_count) || 0),
    0,
  );
  return toplam > 0 ? toplam : null;
}

/** Öğrencinin kendi başvuru sayısı (tek `count` sorgusu). Alınamazsa `null`. */
export async function fetchOgrenciBasvuruSayisi(userId: string): Promise<number | null> {
  const { count, error } = await supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('student_id', userId);
  if (error) return null;
  return count ?? 0;
}

export async function fetchPublishedListingsCatalog(
  country: string,
  cursor: PublishedListingsCursor | null = null,
  snapshot: string | null = null,
): Promise<PublishedListingsCatalogPage> {
  const data = await requestPublishedListingsCatalog(supabase, { country, cursor, snapshot });
  return { ...data, listings: data.listings.map((row: ListingRowWithCompany) => toInternshipListing(row)) };
}

/**
 * Tek ilan, adresteki kimlik önekiyle.
 *
 * `LIKE` kullanılamıyor: Postgres'te uuid tipiyle metin karşılaştırma operatörü
 * yok (`operator does not exist: uuid ~~ unknown`). Bunun yerine aralık
 * karşılaştırması yapılıyor — UUID sıralı olduğu için 8 haneli önek bitişik bir
 * aralık tanımlar ve bu birincil anahtar indeksini de kullanır.
 *
 * Birden çok eşleşirse ilki değil `null` dönüyor: yanlış ilanı göstermektense
 * bulunamadı demek doğru.
 */
export async function fetchListingByIdPrefix(
  prefix: string
): Promise<InternshipListing | null> {
  const alt = `${prefix}-0000-0000-0000-000000000000`;
  const ust = `${prefix}-ffff-ffff-ffff-ffffffffffff`;

  /*
    İKİ OKUMA AYNI ANDA (23 Aralık 2026): özet eskiden ilan satırı geldikten
    SONRA isteniyordu, yani her açılışta fazladan bir gidiş dönüş vardı. Özet
    de aynı kimlik aralığıyla sorulabildiği için ilanın gelmesi beklenmiyor.
  */
  const [{ data, error }, ozet] = await Promise.all([
    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'published')
      .gte('id', alt)
      .lte('id', ust)
      .limit(2),
    ilanOzetiOku(alt, ust),
  ]);

  if (error) fail('İlan yüklenemedi', error);
  const rows = (data as unknown as ListingRowWithCompany[]) ?? [];
  if (rows.length !== 1) return null;
  const ozetSatiri = ozet.data?.find((o) => o.listing_id === rows[0].id) ?? null;
  return toInternshipListing({ ...rows[0], ilan_ozetleri: ozet.error ? null : ozetSatiri });
}

/**
 * Tek ilan sayfası: StajımVar özeti ayrı ve zorunsuz okunuyor (listeler
 * istemiyor). Okunamazsa ilan özetsiz ve reklamsız çiziliyor; ayrıntı
 * src/lib/seo/ilan-sayfasi.mjs içinde OZET_SECIMI notunda.
 */
async function ilanOzetiOku(alt: string, ust: string) {
  type Yanit = { data: (EditorOzetiSatiri & { listing_id: string })[] | null; error: unknown };
  try {
    /* Tablo üretilmiş tiplerde henüz yok (göç 20270331010000); dar tipli çağrı. */
    return await (supabase.from('ilan_ozetleri' as never) as never as {
      select: (s: string) => {
        gte: (k: string, v: string) => {
          lte: (k: string, v: string) => { limit: (n: number) => Promise<Yanit> };
        };
      };
    })
      .select('listing_id, ozet, bolumler, ucret, zorunlu_staj, son_basvuru, rehber')
      .gte('listing_id', alt)
      .lte('listing_id', ust)
      .limit(2);
  } catch (error) {
    return { data: null, error } satisfies Yanit;
  }
}

/** Şirket sayfası için: şirket bilgisi ve yayındaki ilanları. */
export async function fetchCompanyPage(slug: string): Promise<{
  /*
    `sahiplenilmis` ve `verified` AYRI İKİ DURUM

    Profil sayfası ikisini tek alan üzerinden okuyordu: `verified` false
    olunca "Henüz sahiplenilmemiş" yazıyordu. Oysa bir şirket sahiplenilmiş
    ama henüz doğrulanmamış olabiliyor — sahiplenme "yetkili olduğunu
    söyleyen biri var" demek, doğrulama "biz kontrol ettik" demek. İkisini
    aynı rozete bağlamak, sahiplenmiş ama doğrulanmamış şirkete "kimse
    sahiplenmemiş" dedirtiyordu.
  */
  company: { id: string; name: string; slug: string; logoUrl?: string; websiteUrl?: string;
             industry?: string; location?: string; size?: string; description?: string;
             verified: boolean; sahiplenilmis: boolean;
             /* Şirket sayfası ekleri (20270108010000). */
             yanHaklar?: string[]; linkedinUrl?: string; instagramUrl?: string; videoUrl?: string;
             /* Kuruluş yılı, kültür, faaliyet şehirleri (20270207010000). */
             kurulusYili?: number; kultur?: string; faaliyetSehirleri?: string[];
             /* Staj bilgileri (20270419010000). */
             zorunluStajKabul?: boolean | null; stajyereUcret?: boolean | null };
  listings: InternshipListing[];
  /** Aynı sektör ya da aynı şehirdeki, yayında ilanı olan şirketler. */
  benzerler: { slug: string; name: string; logoUrl?: string; industry?: string }[];
} | null> {
  /* Ek sütunlar (20270108010000) üretilmiş tiplerde henüz yok; satır tipi açık. */
  type SirketSatiri = {
    id: string; name: string; slug: string; logo_url: string | null; website_url: string | null;
    industry: string | null; location: string | null; size: string | null; description: string | null;
    verified: boolean; claimed_at: string | null; yan_haklar: string[] | null;
    linkedin_url: string | null; instagram_url: string | null; tanitim_video_url: string | null;
    kurulus_yili: number | null; sirket_kulturu: string | null; faaliyet_sehirleri: string[] | null;
    zorunlu_staj_kabul: boolean | null; stajyere_ucret: boolean | null;
  };
  const { data: company, error } = (await supabase
    .from('companies')
    .select(
      'id,name,slug,logo_url,website_url,industry,location,size,description,verified,claimed_at,' +
        'yan_haklar,linkedin_url,instagram_url,tanitim_video_url,kurulus_yili,sirket_kulturu,faaliyet_sehirleri,' +
        'zorunlu_staj_kabul,stajyere_ucret',
    )
    .eq('slug', slug)
    .maybeSingle()) as unknown as { data: SirketSatiri | null; error: Parameters<typeof fail>[1] };

  if (error) fail('Şirket yüklenemedi', error);
  if (!company) return null;

  const { data: rows, error: listErr } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('company_id', company.id)
    .eq('status', 'published')
    /*
      AÇIK İLAN = yayında VE son başvuru günü geçmemiş (katalogla aynı
      kural, get_published_listings_catalog_v3 "SÖZLEŞME C"). Şirket
      sayfası son günü geçmiş ilanı da sayıyor ve listeliyordu; sayaç ile
      ilan listesi bu tek sorgudan geliyor (5 Aralık 2026).
    */
    .or(`application_deadline.is.null,application_deadline.gte.${istanbulBugun()}`)
    .order('posted_at', { ascending: false, nullsFirst: false });

  if (listErr) fail('Şirket ilanları yüklenemedi', listErr);

  /*
    BENZER ŞİRKETLER

    "Bu şirketin başka açık ilanı yok" tek başına çıkmaz sokaktı: öğrenci
    sayfaya geliyor, ilan bulamıyor ve geri dönmekten başka yolu olmuyor.
    Benzer şirket, o noktada gösterilebilecek en yakın gerçek alternatif.

    "Benzer" burada UYDURULMUYOR: yalnızca aynı sektör ya da aynı merkez
    şehir eşleşiyor. İkisi de boşsa liste boş dönüyor ve bölüm hiç
    çizilmiyor — rastgele şirket önermek, alakasız bir sayfaya
    yönlendirmek olurdu.

    Yalnızca YAYINDA İLANI OLAN şirketler öneriliyor; ilanı olmayan bir
    şirket sayfasına göndermek çıkmaz sokağı bir adım öteye taşımak olur.
    Tek sorgu ve sınırlı: ilanlardan şirketler türetilip yerelde
    tekilleştiriliyor.
  */
  let benzerler: { slug: string; name: string; logoUrl?: string; industry?: string }[] = [];
  if (company.industry || company.location) {
    const { data: digerIlanlar } = await supabase
      .from('listings')
      .select('company_id, companies(slug,name,logo_url,industry,location)')
      .eq('status', 'published')
      .neq('company_id', company.id)
      .limit(300);

    /*
      SEKTÖR ÖNCE, ŞEHİR SONRA

      İlk sürüm sektör ve şehri EŞİT sayıyordu ve tarayıcıda görüldü:
      Novartis (İlaç) sayfasında "benzer" olarak BESTSELLER (moda),
      Kepekçi & Sepetçi (hukuk) ve Peak (oyun) çıkıyordu — hepsi yalnızca
      "İstanbul" eşleşmesiydi. İstanbul'da 41 şirket var, yani şehir tek
      başına hiçbir şey ayırt etmiyor ve "benzer" kelimesi anlamsızlaşıyor.

      Artık sektör eşleşmeleri önce alınıyor; şehir yalnızca yer kalırsa
      dolduruyor. Aynı sektörde kimse yoksa liste yine de anlamlı kalıyor
      ("aynı şehirde staj alan başka şirketler").
    */
    const gorulen = new Set<string>();
    const sektorden: typeof benzerler = [];
    const sehirden: typeof benzerler = [];

    for (const satir of digerIlanlar ?? []) {
      const s = (satir as { companies?: Record<string, string | null> }).companies;
      if (!s?.slug || gorulen.has(s.slug)) continue;
      const sektorUyar = Boolean(company.industry) && s.industry === company.industry;
      const sehirUyar = Boolean(company.location) && s.location === company.location;
      if (!sektorUyar && !sehirUyar) continue;
      gorulen.add(s.slug);
      (sektorUyar ? sektorden : sehirden).push({
        slug: s.slug,
        name: s.name ?? s.slug,
        logoUrl: s.logo_url ?? undefined,
        industry: s.industry ?? undefined,
      });
    }

    benzerler = [...sektorden, ...sehirden].slice(0, 6);
  }

  return {
    benzerler,
    company: {
      id: company.id,
      name: company.name,
      slug: company.slug,
      logoUrl: company.logo_url ?? undefined,
      websiteUrl: company.website_url ?? undefined,
      industry: company.industry ?? undefined,
      /* Künye bloğu için: çalışan sayısı okunuyordu ama taşınmıyordu. */
      size: company.size ?? undefined,
      location: company.location ?? undefined,
      description: company.description ?? undefined,
      verified: company.verified,
      sahiplenilmis: company.claimed_at != null,
      yanHaklar: Array.isArray(company.yan_haklar) ? company.yan_haklar : undefined,
      linkedinUrl: company.linkedin_url ?? undefined,
      instagramUrl: company.instagram_url ?? undefined,
      videoUrl: company.tanitim_video_url ?? undefined,
      kurulusYili: company.kurulus_yili ?? undefined,
      kultur: company.sirket_kulturu?.trim() || undefined,
      faaliyetSehirleri: Array.isArray(company.faaliyet_sehirleri) ? company.faaliyet_sehirleri : undefined,
      zorunluStajKabul: typeof company.zorunlu_staj_kabul === 'boolean' ? company.zorunlu_staj_kabul : null,
      stajyereUcret: company.stajyere_ucret === true ? true : null,
    },
    listings: (rows as unknown as ListingRowWithCompany[]).map(toInternshipListing),
  };
}

/**
 * İşverenin kendi şirketini bulması için ada göre arama.
 *
 * NEDEN VAR
 * ---------
 * Şirket sahiplenme formu yalnızca /sirket/<slug> sayfasında duruyor. Ama o
 * sayfaya giden tek yol ilan listesinden tıklamaktı: yani şirketi zaten
 * ilanı derlenmiş olan işveren buraya gelebiliyordu, diğerleri hiç
 * gelemiyordu. Aramasız hâlde kapı vardı ama tokmağı yoktu.
 *
 * Herkese açık: companies tablosunun okuma kuralı zaten anonim erişime
 * izin veriyor (şirket sayfaları arama motoruna açık). Burada yalnızca
 * ada göre filtreleme yapılıyor, ek bir alan sızmıyor.
 */
export async function searchCompanies(
  term: string
): Promise<{ id: string; name: string; slug: string; logoUrl?: string; verified: boolean }[]> {
  const temiz = term.trim();
  // İki harften kısa aramada tablonun yarısı dönerdi; anlamlı değil.
  if (temiz.length < 2) return [];

  const { data, error } = await supabase
    .from('companies')
    .select('id,name,slug,logo_url,verified')
    // ilike: büyük-küçük harf duyarsız. Türkçe "İ/ı" eşleşmesi Postgres'in
    // harmanlamasına bırakılıyor; kendi normalleştirmemizi eklemiyoruz çünkü
    // yanlış eşleşme üretmesi doğru eşleşmeyi kaçırmasından daha kötü.
    .ilike('name', `%${temiz}%`)
    .order('name')
    .limit(10);

  if (error) fail('Şirket araması yapılamadı', error);

  return (data ?? []).map((c: any) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    logoUrl: c.logo_url ?? undefined,
    verified: c.verified,
  }));
}

/** Şirketin kendi ilanları — taslaklar dahil. RLS üyelik kontrolünü yapıyor. */
export async function fetchCompanyListings(companyId: string): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) fail('Şirket ilanları yüklenemedi', error);
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

/**
 * Şirket sayfasının YAYINDAKİ ilanları — öğrenci görünümü için.
 *
 * `fetchCompanyListings` durum süzmüyor; RLS öğrenciye yayındakileri
 * VE kendi başvurduğu kapalı ilanları da veriyor. Şirket sayfasında o
 * kapalı ilanın "aktif ilan" diye sayılması yanlış olurdu; sayaç ve liste
 * aynı sorgudan geldiği için süzgeç burada, sorguda.
 */
export async function fetchPublishedCompanyListings(companyId: string): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('company_id', companyId)
    .eq('status', 'published')
    .order('posted_at', { ascending: false, nullsFirst: false });

  if (error) fail('Şirket ilanları yüklenemedi', error);
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

export async function createListing(
  listing: InternshipListing,
  companyId: string,
  status: 'draft' | 'published' = 'published'
): Promise<InternshipListing> {
  const { data, error } = await supabase
    .from('listings')
    .insert(toListingInsert(listing, companyId, status))
    .select(LISTING_SELECT)
    .single();

  if (error) fail('İlan oluşturulamadı', error);
  return toInternshipListing(data as unknown as ListingRowWithCompany);
}

export async function deleteListing(listingId: string): Promise<void> {
  const { error } = await supabase.from('listings').delete().eq('id', listingId);
  if (error) fail('İlan silinemedi', error);
}

// ---------------------------------------------------------------- Öğrenci

/** Tek öğrenci profili. Yoksa null döner (henüz profil oluşturmamış kullanıcı). */
export async function fetchStudentProfile(userId: string): Promise<StudentProfile | null> {
  const { data, error } = await supabase
    .from('student_profiles')
    .select(STUDENT_SELECT)
    .eq('id', userId)
    .maybeSingle();

  if (error) fail('Öğrenci profili yüklenemedi', error);
  if (!data) return null;
  return toStudentProfile(data as unknown as StudentRowBundle);
}

/**
 * Öğrenci profili satırını AÇAR (yoksa) ve okur.
 *
 * Satır normalde kayıt anında tetikleyiciyle açılıyor
 * (`handle_new_user`: `insert into student_profiles (id) ... on conflict
 * do nothing`). Oturumu olup satırı olmayan hesap olağan dışı ama mümkün
 * (eski hesap, yarım kalmış kayıt); o hesap "Başvur"a basınca yeniden
 * KAYIT istenmiyor, profil tamamlama adımında bu satır açılıyor.
 *
 * Yalnız kendi satırı: RLS "ogrenci kendi profili" (`id = auth.uid()`).
 * Var olan satıra dokunulmuyor (`ignoreDuplicates`).
 */
export async function ogrenciProfiliniAc(userId: string): Promise<StudentProfile | null> {
  const { error } = await supabase
    .from('student_profiles')
    .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) fail('Öğrenci profili açılamadı', error);
  return fetchStudentProfile(userId);
}

/**
 * Şirketlerin aday havuzu. RLS yalnızca `is_open_to_offers = true` olanları veriyor.
 * Öğrenci hesabıyla çağrılırsa yalnızca kendi kaydı döner.
 */
export async function fetchOpenStudentProfiles(): Promise<StudentProfile[]> {
  const { data, error } = await supabase
    .from('student_profiles')
    .select(STUDENT_SELECT)
    .eq('is_open_to_offers', true);

  if (error) fail('Aday havuzu yüklenemedi', error);
  return (data as unknown as StudentRowBundle[]).map(toStudentProfile);
}

/**
 * Profil fotoğrafını `avatars` kovasına yükler ve herkese açık adresi döndürür.
 *
 * Eskiden fotoğraf `FileReader.readAsDataURL` ile base64'e çevrilip doğrudan
 * `profiles.avatar_url` alanına yazılıyordu: 2 MB'lık bir fotoğraf ~2.7 MB
 * metne dönüşüp her profil okumasında geri geliyordu. Artık dosya depolamada,
 * veritabanında yalnızca adresi duruyor.
 */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Yalnızca PNG, JPEG veya WEBP yükleyebilirsin.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Fotoğraf en fazla 2 MB olabilir.');
  }
  /* Uygunsuz görsel süzgeci (20 Aralık 2026). */
  await gorselSuzgecindenGecir(file);

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  // Klasör adı kullanıcı kimliği olmak zorunda: storage politikası bunu şart koşuyor.
  const path = `${userId}/avatar.${ext}`;

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(`Fotoğraf yüklenemedi: ${error.message}`);

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  // Tarayıcı eski fotoğrafı önbellekten göstermesin.
  return `${data.publicUrl}?v=${Date.now()}`;
}


/*
  TİPSİZ İSTEMCİ

  `student_educations`, `student_certificates` (20261206010000) ve toplu
  kayıt işlevi (20261207010000) üretilmiş `database.types.ts`te henüz yok
  ve o dosya elle düzenlenmiyor (bir sonraki üretimde geri alınırdı).
  Çağrılar bu yüzden tipsiz istemciden geçiyor; satır biçimleri aşağıda
  ve `mappers.ts`te. Tipler yeniden üretilince bu kısayol kaldırılabilir.
*/
const tipsiz = supabase as unknown as import('@supabase/supabase-js').SupabaseClient;

/**
 * PROFİLİ KAYDET — TEK İŞLEM (20261207010000)
 *
 * Arayüz tek bir `Partial<StudentProfile>` gönderiyor; veri yedi tabloya
 * yayılmış. Önceden her tablo ayrı istekle yazılıyordu ve ortada bir
 * istek düşerse profil yarı kaydedilmiş kalıyordu (ör. deneyimler
 * silinmiş, yenileri yazılmamış). Artık hepsi `ogrenci_profilini_kaydet`
 * işlevinde tek işlem: bir parça hata verirse hiçbiri yazılmıyor.
 *
 * İşlev `security invoker`: RLS ve sütun yetkileri doğrudan yazımdakiyle
 * aynı. Kimlik sunucuda `auth.uid()`; `userId` yalnız çağıranların
 * imzası değişmesin diye duruyor.
 */
export async function saveStudentProfile(
  userId: string,
  patch: Partial<StudentProfile>
): Promise<void> {
  if (!userId) throw new Error('Oturum yok');
  const yuk = profilKayitYuku(patch);
  if (Object.keys(yuk).length === 0) return;
  const { error } = await tipsiz.rpc('ogrenci_profilini_kaydet', { p: yuk });
  /* Okul reddi kişinin düzeltebileceği bir şey: teknik kod yerine cümlesi gösteriliyor. */
  if (error?.message.includes('okul_listede_yok')) throw new Error(translateError(error.message));
  if (error) fail('Profil kaydedilemedi', error);
}

// ---------------------------------------------------------------- Şirket

/*
  `*` DEĞİL, AÇIK SÜTUN LİSTESİ (20261016010000): `companies` tablosunun
  SELECT yetkisi sütun sütun verildi; hr_email, vkn, mersis, doğrulama
  notları, claimed_by/created_by anon ve authenticated'dan geri alındı.
  `select *` o sütunları da istediği için ÖLÇÜLDÜ: "permission denied".
  Liste `toCompanyAccount`ın okuduğu sütunların tamamı; yeni bir alan
  okunacaksa hem buraya hem göçteki grant listesine girmeli.
*/
const COMPANY_SELECT = `
  id, name, slug, logo_url, cover_url, industry, size, location, description,
  website_url, rating, verified, plan, created_at,
  company_members ( recruiter_role, is_owner, profiles ( full_name, email, avatar_url ) )
`;

/** Kullanıcının üye olduğu şirketler. Öğrenci hesabında boş döner. */
export async function fetchMyCompanies(userId: string): Promise<CompanyAccount[]> {
  const { data: memberships, error: memberError } = await supabase
    .from('company_members')
    .select('company_id')
    .eq('user_id', userId);

  if (memberError) fail('Şirket üyelikleri yüklenemedi', memberError);
  const ids = (memberships ?? []).map((m) => m.company_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase.from('companies').select(COMPANY_SELECT).in('id', ids);
  if (error) fail('Şirketler yüklenemedi', error);
  return (data as unknown as CompanyRowWithMembers[]).map(toCompanyAccount);
}

export async function updateCompany(
  companyId: string,
  patch: Partial<CompanyAccount>
): Promise<void> {
  const body = toCompanyUpdate(patch);
  if (Object.keys(body).length === 0) return;

  const { error } = await supabase.from('companies').update(body).eq('id', companyId);
  if (error) fail('Şirket profili güncellenemedi', error);
}

// ---------------------------------------------------------------- Başvurular

/** Öğrencinin kendi başvuruları. */
export async function fetchStudentApplications(userId: string): Promise<ApplicationRecord[]> {
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('student_id', userId)
    .order('applied_at', { ascending: false });

  if (error) fail('Başvurular yüklenemedi', error);
  return (data ?? []).map(toApplicationRecord);
}

/**
 * İLETİŞİM PAYLAŞIMINI AÇ / KAPAT (20261201010000)
 *
 * Öğrenci kendi başvurusunda telefon ve e-postasının şirkete
 * açılmasını sonradan açabiliyor ya da GERİ ALABİLİYOR. Kapatınca
 * şirketin erişimi sunucuda kesiliyor (`basvuru_iletisimi` satır
 * döndürmüyor) — ekranda gizlemek yetmezdi.
 *
 * Yalnız başvuru sahibi çağırabiliyor; şirket bu izni veremiyor.
 */
export async function iletisimPaylasimi(basvuruId: string, acik: boolean): Promise<string | null> {
  const { data, error } = await supabase.rpc('ogrenci_paylasimi_ac' as never, {
    p_basvuru: basvuruId,
    p_acik: acik,
  } as never);
  if (error) fail('Paylaşım tercihi kaydedilemedi', error);
  return (data as string | null) ?? null;
}

/**
 * Başvurunun şirketine paylaşımlarımı göster / gösterme (20261121010000).
 *
 * İsteğe bağlı ve geri alınabilir; yalnız öğrencinin kendisi verebiliyor
 * (sunucu `student_id = auth.uid()` ve yalnız StajımVar üzerinden
 * yapılmış başvuru). Dönen değer iznin zamanı ya da null.
 */
export async function basvuruPaylasimIzni(basvuruId: string, acik: boolean): Promise<string | null> {
  return basvuruPaylasimIzniIstemciyle(supabase, basvuruId, acik);
}

/** Şirketin ilanlarına gelen başvurular. RLS üyelik kontrolünü yapıyor. */
export async function fetchCompanyApplications(companyId: string): Promise<ApplicationRecord[]> {
  const { data: listingRows, error: listingError } = await supabase
    .from('listings')
    .select('id')
    .eq('company_id', companyId);

  if (listingError) fail('Şirket ilanları yüklenemedi', listingError);
  const listingIds = (listingRows ?? []).map((l) => l.id);
  if (listingIds.length === 0) return [];

  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .in('listing_id', listingIds)
    .order('applied_at', { ascending: false });

  if (error) fail('Başvurular yüklenemedi', error);
  return (data ?? []).map(toApplicationRecord);
}

/**
 * Başvuru kaydı. Kurallar (rıza, profil ve CV kopyası, teslim durumu,
 * hata metinleri) `../basvuru-gonder.ts` içinde: web ve mobil aynı işlevi
 * kullanıyor (mobil A2, 11 Aralık 2026). Burası web istemcisini veriyor.
 */
export async function createApplication(params: BasvuruKaydiGirdisi): Promise<ApplicationRecord> {
  return basvuruKaydiOlustur(supabase, params);
}

/** Başvuruyu web istemcisiyle gönderir; sıra ve hata davranışı `basvuru-gonder.ts · basvuruGonder`. */
export async function basvuruyuGonder(girdi: BasvuruGirdisi): Promise<BasvuruSonucu> {
  return basvuruGonder(supabase, girdi);
}

/** Öğrencinin başvurusunu geri çekmesi. Şemada öğrenci yalnızca `withdrawn` yapabilir. */
export async function withdrawApplication(applicationId: string): Promise<void> {
  const { error } = await supabase
    .from('applications')
    .update({ status: 'withdrawn' })
    .eq('id', applicationId);
  if (error) fail('Başvuru geri çekilemedi', error);
}

/**
 * GÖRÜŞME DAVETİNE YANIT
 *
 * Teklif yanıtıyla aynı biçim ve aynı gerekçe: karar yalnızca davetin
 * açık olduğu andan verilebilmeli ve iki paralel istek tutarsız sonuç
 * üretmemeli. `gorusmeye_yanit_ver` satırı kilitleyip o anki yanıtı
 * okuyor; zaten yanıtlanmışsa hata değil, mevcut yanıt dönüyor.
 *
 * Dönen değer sunucunun gördüğü nihai yanıt.
 */
export async function respondToInterview(
  applicationId: string,
  katilacak: boolean
): Promise<string> {
  const { data, error } = await supabase.rpc('gorusmeye_yanit_ver', {
    p_basvuru: applicationId,
    p_katilacak: katilacak,
  });
  if (error) fail('Görüşme yanıtın kaydedilemedi', error);
  return data as string;
}

/**
 * TEKLİFE YANIT — KABUL YA DA RET
 *
 * Doğrudan UPDATE ile yapılamıyor ve yapılmamalı: öğrencinin güncelleme
 * politikası sonucun `withdrawn` olmasını şart koşuyor. Kabul/ret tek
 * kapıdan geçiyor — `teklife_yanit_ver`. O işlev satırı kilitleyip O ANKİ
 * durumu okuyor, yani:
 *
 *   * yalnızca `offer_extended` durumundan karar verilebiliyor,
 *   * aynı anda gelen iki istek tutarsız bir sonuç üretmiyor,
 *   * zaten yanıtlanmış bir teklif ikinci kez yanıtlandığında HATA
 *     DEĞİL, mevcut sonuç dönüyor.
 *
 * Dönen değer sunucunun gördüğü nihai durum; ekran onu yazıyor, kendi
 * tahminini değil.
 */
export async function respondToOffer(
  applicationId: string,
  kabul: boolean
): Promise<ApplicationRecord['status']> {
  const { data, error } = await supabase.rpc('teklife_yanit_ver', {
    p_basvuru: applicationId,
    p_kabul: kabul,
  });
  if (error) fail(kabul ? 'Teklif kabul edilemedi' : 'Teklif reddedilemedi', error);
  return data as ApplicationRecord['status'];
}

/**
 * KABUL EDİLMİŞ TEKLİFTE ŞİRKET YETKİLİSİNİN İLETİŞİMİ
 *
 * `profiles` tablosunun okuma kuralı yalnızca kişinin kendisine açık ve
 * öyle kalıyor: öğrenci şirket yetkilisinin satırını okuyamıyor. Bu
 * işlev, teklif kabul edildiyse yalnızca o başvurunun karşı tarafını
 * döndüren tek kapı.
 *
 * Kapı kapalıysa satır yok — `null` dönüyor, hata değil.
 */
export async function fetchApplicationContact(applicationId: string): Promise<{
  ad: string | null;
  eposta: string | null;
  telefon: string | null;
  unvan: string | null;
} | null> {
  const { data, error } = await supabase.rpc('basvuru_iletisimi', { p_basvuru: applicationId });
  if (error) fail('İletişim bilgileri şu anda yüklenemedi', error);
  const satir = (data ?? [])[0];
  return satir
    ? { ad: satir.ad, eposta: satir.eposta, telefon: satir.telefon, unvan: satir.unvan }
    : null;
}

/** Şirket tarafı durum güncellemesi. */
export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationRecord['status'],
  /*
    `interviewNotes` buradan cikarildi: dahili not artik ayri bir tabloda.
    Not yazmak icin addApplicationNote kullanilmali.

    `companyFeedback` OGRENCIYE GORUNUR. Adi bunu soyluyor ama cagiran taraf
    yanlislikla dahili not gecirebiliyordu -- sirket portali tam olarak bunu
    yapiyordu.
  */
  extras: { companyFeedback?: string; interviewDate?: string } = {}
): Promise<void> {
  const body: TablesUpdate<'applications'> = { status };
  if (extras.companyFeedback !== undefined) body.company_feedback = extras.companyFeedback;
  if (extras.interviewDate !== undefined) body.interview_date = extras.interviewDate || null;

  const { error } = await supabase.from('applications').update(body).eq('id', applicationId);
  if (error) fail('Başvuru durumu güncellenemedi', error);
}

// ---------------------------------------------------------------- Quizler

/**
 * Aktif quizler ve cevapsız soruları.
 * `quiz_questions` tablosuna istemcinin SELECT hakkı yok; sorular cevapsız view'dan gelir.
 */
export async function fetchQuizzes(): Promise<SkillQuiz[]> {
  const { data, error } = await supabase
    .from('quizzes')
    .select('*, quiz_questions_public ( * )')
    .eq('is_active', true);

  if (error) fail('Quizler yüklenemedi', error);
  return (data as unknown as QuizRowWithQuestions[]).map(toSkillQuiz);
}

// ---------------------------------------------------------------- Şirket sahiplenme

export interface CompanyClaim {
  id: string;
  companyId: string;
  companyName: string;
  companySlug: string;
  companyWebsite?: string;
  contactName: string;
  contactTitle?: string;
  workEmail: string;
  phone?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  createdAt: string;
}

/**
 * Sahiplenme talebi oluşturur.
 *
 * `user_id` istemciden gelmiyor gibi görünse de RLS politikası
 * `user_id = auth.uid()` şartını koyuyor; başkasının adına talep açılamıyor.
 * E-posta küçük harfe çevriliyor çünkü veritabanında citext yok.
 */
export async function createCompanyClaim(params: {
  companyId: string;
  userId: string;
  contactName: string;
  contactTitle?: string;
  workEmail: string;
  phone?: string;
  note?: string;
}): Promise<void> {
  const { error } = await supabase.from('company_claims').insert({
    company_id: params.companyId,
    user_id: params.userId,
    contact_name: params.contactName.trim(),
    contact_title: params.contactTitle?.trim() || null,
    work_email: params.workEmail.trim().toLowerCase(),
    phone: params.phone?.trim() || null,
    note: params.note?.trim() || null,
  } as never);

  if (error) {
    // Kısmi tekil index: aynı şirket için bekleyen ikinci talep açılamıyor.
    if (error.code === '23505') {
      throw new Error('Bu şirket için zaten bekleyen bir talebiniz var.');
    }
    fail('Talep gönderilemedi', error);
  }
}

/** Kullanıcının bu şirket için mevcut talebi (varsa). */
export async function fetchMyClaim(
  companyId: string,
  userId: string
): Promise<CompanyClaim | null> {
  const { data, error } = await supabase
    .from('company_claims')
    .select('id,company_id,contact_name,contact_title,work_email,phone,note,status,reject_reason,created_at')
    .eq('company_id', companyId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) fail('Talep durumu okunamadı', error);
  if (!data) return null;

  const row = data as Record<string, string | null>;
  return {
    id: row.id!,
    companyId: row.company_id!,
    companyName: '',
    companySlug: '',
    contactName: row.contact_name!,
    contactTitle: row.contact_title ?? undefined,
    workEmail: row.work_email!,
    phone: row.phone ?? undefined,
    note: row.note ?? undefined,
    status: row.status as CompanyClaim['status'],
    rejectReason: row.reject_reason ?? undefined,
    createdAt: row.created_at!,
  };
}

/** Yönetici kuyruğu. RLS yalnızca admin'e tüm satırları veriyor. */
export async function fetchPendingClaims(): Promise<CompanyClaim[]> {
  const { data, error } = await supabase
    .from('company_claims')
    .select(
      'id,company_id,contact_name,contact_title,work_email,phone,note,status,created_at,' +
        'companies(name,slug,website_url)'
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) fail('Talepler yüklenemedi', error);

  return (data ?? []).map((r) => {
    const row = r as Record<string, any>;
    const sirket = row.companies ?? {};
    return {
      id: row.id,
      companyId: row.company_id,
      companyName: sirket.name ?? '(şirket silinmiş)',
      companySlug: sirket.slug ?? '',
      companyWebsite: sirket.website_url ?? undefined,
      contactName: row.contact_name,
      contactTitle: row.contact_title ?? undefined,
      workEmail: row.work_email,
      phone: row.phone ?? undefined,
      note: row.note ?? undefined,
      status: row.status,
      createdAt: row.created_at,
    };
  });
}

/**
 * Onay ve ret sunucudaki fonksiyonlar üzerinden yapılıyor.
 *
 * Doğrudan UPDATE yolu bilerek kapalı: onay üç tabloya birden yazıyor
 * (talep, üyelik, şirket) ve bunların yarısı yazılıp yarısı yazılmasa
 * yetki yarım kalırdı. Ayrıca yetki kontrolü fonksiyonun içinde.
 */
export async function approveCompanyClaim(claimId: string): Promise<void> {
  const { error } = await supabase.rpc('approve_company_claim', { claim_id: claimId } as never);
  if (error) fail('Talep onaylanamadı', error);
}

export async function rejectCompanyClaim(claimId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('reject_company_claim', {
    claim_id: claimId,
    reason,
  } as never);
  if (error) fail('Talep reddedilemedi', error);
}

/** Giriş yapan kişi yönetici mi? RLS politikalarının kullandığı fonksiyon. */
export async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) return false;
  return Boolean(data);
}

// ---------------------------------------------------------------- İlan onay kuyruğu

export interface PendingListing {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  city?: string;
  workType: string;
  description?: string;
  requiredSkills: string[];
  isPaid: boolean | null;
  stipendText?: string;
  applicationDeadline?: string;
  createdAt: string;
  /** Kuyruğa hangi yoldan geldi: şirketin formu mu, elle mi eklendi. */
  origin: 'internal' | 'manual';
}

/**
 * Onay bekleyen ilanlar.
 *
 * Yalnızca `origin = 'internal'` olanlar: şirketin kendi girdiği ilanlar.
 * Otomasyonun derlediği ilanlar (`scraped`) bu kuyruğa girmiyor — onlar
 * zaten şirketin kendi sayfasında yayınlanmış, ayrıca onaylamak anlamsız
 * ve kuyruğu boğardı.
 */
export async function fetchPendingListings(): Promise<PendingListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(
      'id,title,company_id,city,work_type,description,required_skills,is_paid,' +
        'stipend_text,application_deadline,created_at,origin,companies(name)'
    )
    .eq('status', 'draft')
    /*
      ELLE EKLENEN İLAN DA KUYRUĞA DÜŞER

      Filtre yalnızca 'internal' idi: şirketin kendi formundan gelen ilan.
      Bir ilanı kaynağından okuyup elle girdiğimizde origin 'manual' oluyor
      ve ilan hiçbir yerde görünmüyordu — sitede değil (taslak), kuyrukta da
      değil (filtre dışı). Kayıt veritabanında duruyor ama onu yayına
      alabilecek bir ekran yok.

      `scraped` BİLEREK DIŞARIDA: otomasyonun derledikleri zaten şirketin
      kendi kariyer sayfasında yayınlanmış ve service_role ile doğrudan
      yayına giriyor. Onları kuyruğa doldurmak kuyruğu kullanılamaz yapardı
      — bileşenin başındaki not bunu anlatıyor.
    */
    .in('origin', ['internal', 'manual'])
    .order('created_at', { ascending: true });

  if (error) fail('Bekleyen ilanlar yüklenemedi', error);

  return (data ?? []).map((r) => {
    const row = r as Record<string, any>;
    return {
      id: row.id,
      title: row.title,
      companyId: row.company_id,
      companyName: row.companies?.name ?? '(şirket yok)',
      city: row.city ?? undefined,
      workType: row.work_type,
      description: row.description ?? undefined,
      requiredSkills: row.required_skills ?? [],
      isPaid: row.is_paid,
      stipendText: row.stipend_text ?? undefined,
      applicationDeadline: row.application_deadline ?? undefined,
      createdAt: row.created_at,
      origin: row.origin,
    };
  });
}

/**
 * İlanı yayına alır.
 *
 * Yetki kontrolü burada değil veritabanında: `listings_publish_guard`
 * tetikleyicisi yönetici olmayan hiç kimsenin bir ilanı 'published'
 * durumuna geçirmesine izin vermiyor. Buradaki çağrı yalnızca isteği
 * iletiyor; reddedilirse hata yükseliyor.
 */
export async function publishListing(listingId: string): Promise<void> {
  const { error } = await supabase
    .from('listings')
    .update({ status: 'published', posted_at: new Date().toISOString() })
    .eq('id', listingId);
  if (error) fail('İlan yayına alınamadı', error);
}

/** Reddedilen ilan silinmiyor, arşivleniyor: şirket ne olduğunu görebilmeli. */
export async function archiveListing(listingId: string): Promise<void> {
  const { error } = await supabase
    .from('listings')
    .update({ status: 'archived' })
    .eq('id', listingId);
  if (error) fail('İlan arşivlenemedi', error);
}


// ---------------------------------------------------------------- Dahili notlar

export interface ApplicationNote {
  id: string;
  note: string;
  createdAt: string;
}

/**
 * Şirketin başvuru hakkındaki dahili notları.
 *
 * Öğrenci bu tabloyu HİÇBİR koşulda göremiyor: `application_notes` üzerinde
 * öğrenciye açık tek bir politika yok, dolayısıyla RLS onu tamamen dışarıda
 * bırakıyor. Adaya gösterilecek metin `applications.company_feedback`.
 */
export async function fetchApplicationNotes(applicationId: string): Promise<ApplicationNote[]> {
  const { data, error } = await supabase
    .from('application_notes')
    .select('id,note,created_at')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: false });

  if (error) fail('Notlar yüklenemedi', error);
  return (data ?? []).map((r) => {
    const row = r as Record<string, string>;
    return { id: row.id, note: row.note, createdAt: row.created_at };
  });
}

export async function addApplicationNote(
  applicationId: string,
  authorId: string,
  note: string
): Promise<void> {
  const { error } = await supabase.from('application_notes').insert({
    application_id: applicationId,
    author_id: authorId,
    note: note.trim(),
  } as never);
  if (error) fail('Not eklenemedi', error);
}

// ---------------------------------------------------------------- Yetenek havuzu

export interface TalentPoolStat {
  /** Teklife açık öğrenci sayısı — `staj_arayan_ogrenci_ozeti` RPC'sinin `toplam`ı. */
  toplam: number;
}

/**
 * İşveren rehberindeki "şu anda staj arayan öğrenciler" sayısı.
 *
 * TOPLU sayı döndürüyor, kişi listesi değil. Sebep KVKK: bir işverene tek tek
 * öğrenci profili göstermek, öğrencinin açık rızası ve şirketin doğrulanmış
 * olması şartlarına bağlı. Toplu sayı ise kimseyi tanımlanabilir kılmıyor ve
 * ilk günden çalışıyor — 5 öğrenci varsa "5" yazar, dürüst ve yine ikna edici.
 *
 * Sayım yalnızca teklife açık öğrencileri kapsıyor; profilini kapalı tutan
 * öğrenci bu sayıya girmiyor.
 *
 * BÖLÜM/ŞEHİR DAĞILIMI KALDIRILDI (27 Eylül 2026)
 * -----------------------------------------------
 * Sayfa "En çok: Giyim Üretim Teknolojisi (0) · Şehirler: İstanbul (0)"
 * yazıyordu, toplam 23 iken. Sebep bu fonksiyondaydı: RPC
 * (`staj_arayan_ogrenci_ozeti`, 20260903010000) en çok görülen bölümün ve
 * şehrin yalnız ADINI döndürüyor, sayısını döndürmüyor; burada `sayi: 0`
 * yazılıp ekrana basılıyordu. Canlıda ölçüldü: 23 öğrencinin 9'unda bölüm
 * var ve 8 farklı bölüme dağılıyor ("en çok" olan 2 kişi), şehir tercihi
 * yalnız 2 kişide. Yani ad tek başına da temsil edici değil. Doğru dağılım
 * RPC'nin değişmesini gerektiriyor; o yapılana kadar dağılım hiç
 * döndürülmüyor, doğrulanmış toplam kalıyor.
 *
 * YEDEK SORGU KALDIRILDI: RPC hata verince `student_profiles` satırları
 * okunup sayılıyordu. O tablo işverene/anon'a kapatıldı (yukarıdaki not);
 * yedek yol ancak RLS'in bıraktığı birkaç satırı — kısmi, yanlış bir
 * toplamı — sayabilirdi. Artık hata fırlıyor; çağıran bloğu hiç çizmiyor.
 */
export async function fetchTalentPoolStats(): Promise<TalentPoolStat> {
  const { data: ozet, error } = await (supabase as any).rpc('staj_arayan_ogrenci_ozeti');
  if (error) fail('Öğrenci sayısı okunamadı', error);
  if (!Array.isArray(ozet) || ozet.length === 0) {
    throw new Error('Öğrenci sayısı okunamadı: özet boş döndü.');
  }
  const toplam = Number((ozet[0] as { toplam: number | string | null }).toplam);
  if (!Number.isFinite(toplam) || toplam < 0) {
    throw new Error('Öğrenci sayısı okunamadı: toplam geçersiz.');
  }
  return { toplam };
}


// ---------------------------------------------------------------- Test sonucu

export interface QuizResult {
  toplam: number;
  dogru: number;
  gecmeNotu: number;
  gecti: boolean;
  rozet: string | null;
  yetenek: string;
}

/**
 * Test cevaplarını sunucuya gönderir ve puanı SUNUCUDAN alır.
 *
 * Puan istemcide hesaplanmıyor. Doğru cevaplar veritabanından hiç çıkmıyor:
 * `quiz_questions.correct_index` sütununda hiçbir API rolünün SELECT hakkı
 * yok. `quiz_attempts` tablosuna doğrudan INSERT de kapalı — tek yazma yolu
 * bu fonksiyon. Olmasaydı öğrenci kendine 5/5 yazıp rozet alabilirdi.
 *
 * Rozeti de sunucu veriyor: geçildiyse `student_profiles.earned_badges`
 * dizisine ekleniyor.
 */
export async function submitQuizAttempt(
  quizId: string,
  answers: Record<string, number>
): Promise<QuizResult> {
  const { data, error } = await supabase.rpc('submit_quiz_attempt', {
    p_quiz_id: quizId,
    p_answers: answers,
  } as never);

  if (error) fail('Test sonucu kaydedilemedi', error);
  return data as unknown as QuizResult;
}

// ---------------------------------------------------------------- Yönetim özeti

export interface AdminOzet {
  ogrenci: number;
  profilDolu: number;
  teklifeAcik: number;
  rozet: number;
  /** Yönetici rolündeki (ekip) hesapların başvuruları HARİÇ (20270116010000). */
  basvuru: number;
  /** Ekip hesaplarının deneme/takip başvuruları; toplama girmiyor. */
  basvuruEkip?: number;
  /** Yayındaki ilanın tamamı. */
  ilanYayinToplam: number;
  /** Şirketin StajımVar'da kendisi açtığı ilan; başvuru site içinde toplanıyor. */
  ilanNative: number;
  /** Elle eklenen ilan; kariyer sayfasına yönlendiriyor. */
  ilanElle: number;
  /** Taramadan gelen ilan; kariyer sayfasına yönlendiriyor. */
  ilanTaranan: number;
  /** İncelenmeyi bekleyen taslakların tamamı. */
  taslakToplam: number;
  taslakNative: number;
  taslakTaranan: number;
  sirket: number;
  sahiplenmis: number;
  bekleyenTalep: number;
  sonTarama: { zaman: string; durum: string; bulunan: number } | null;
  /** Son 7 gün; kaydı olmayan günler de 0 ile geliyor. */
  sonKayitlar: Array<{ tarih: string; sayi: number }>;
}

/**
 * Yönetim panelindeki sayılar.
 *
 * NEDEN TEK BİR RPC
 * -----------------
 * Bu sayılar eskiden tarayıcıdan tablo tablo `count` ile alınıyordu ve
 * sessizce yanlış çıkıyordu:
 *
 *   - `listings` ve `companies` SELECT iznini sütun sütun veriyor, bu yüzden
 *     `select('*')` 42501 ile düşüyordu;
 *   - `applications` üzerinde yöneticiyi kapsayan bir RLS politikası yok.
 *
 * Hata yakalanıp 0 döndürüldüğü için panel 189 yayındaki ilanı "0 yayındaki
 * ilan" diye gösteriyordu. Sayıyı sunucuda üretmek her iki sorunu da çözüyor.
 *
 * HATA ARTIK YUTULMUYOR
 * ---------------------
 * RPC düşerse `fail` ile yükseliyor ve panel hata durumuna geçiyor. Yanlış
 * sıfır göstermek, hiç göstermemekten daha kötü: sıfır, "ölçtüm ve yok"
 * demektir.
 *
 * Satır çekilmiyor, yalnız sayı dönüyor: panelin kaç öğrenci kayıtlı olduğunu
 * bilmesi yeterli, kimlerin kayıtlı olduğunu dolaştırması gerekmiyor.
 */
export async function fetchAdminOzet(): Promise<AdminOzet> {
  const { data, error } = await supabase.rpc('yonetim_ozet' as never);
  if (error) fail('Yönetim özeti alınamadı', error);
  return data as unknown as AdminOzet;
}

/** Haftalık ölçüm satırı (yonetim_haftalik_olcum, 20270202010000). Hafta Pazartesi başlıyor. */
export interface HaftalikOlcumSatiri {
  hafta: string;
  yeniOgrenci: number;
  /** Site içi başvuru, kurucu şirketleri dışındaki ilana. */
  basvuruDis: number;
  /** Site içi başvuru, kurucu şirketlerinin ilanına. */
  basvuruKurucu: number;
  /** Kariyer sayfasına yönlendirilen başvuru kaydı. */
  yonlendirme: number;
  /** O hafta site içinden ilan açan kurucu dışı şirket sayısı. */
  disIsverenIlan: number;
}

/** Son 8 hafta, en yeni önce. Ekip hesaplarının başvuruları sayılmıyor. */
export async function fetchHaftalikOlcum(): Promise<HaftalikOlcumSatiri[]> {
  const { data, error } = await supabase.rpc('yonetim_haftalik_olcum' as never);
  if (error) fail('Haftalık ölçüm alınamadı', error);
  return Array.isArray(data) ? (data as unknown as HaftalikOlcumSatiri[]) : [];
}

/** Günlük ölçüm satırı (yonetim_gunluk_olcum, 20270216010000); tanımlar haftalıkla aynı. */
export interface GunlukOlcumSatiri {
  tarih: string;
  yeniOgrenci: number;
  basvuruDis: number;
  basvuruKurucu: number;
  yonlendirme: number;
  disIsverenIlan: number;
}

/** Son `gun` gün (7–60), en yeni önce. Ekip hesaplarının başvuruları sayılmıyor. */
export async function fetchGunlukOlcum(gun = 14): Promise<GunlukOlcumSatiri[]> {
  const { data, error } = await supabase.rpc('yonetim_gunluk_olcum' as never, { p_gun: gun } as never);
  if (error) fail('Günlük ölçüm alınamadı', error);
  return Array.isArray(data) ? (data as unknown as GunlukOlcumSatiri[]) : [];
}

/**
 * Yönetim hunisi (yonetim_huni, 20270210010000). `kaynak`: 'olay' =
 * site_olaylari (90 gün saklanıyor, üç yeni tür göçün yayın gününden
 * itibaren), 'tablo' = kaydın kendisi.
 */
export interface HuniAdimi {
  anahtar: string;
  kaynak: 'olay' | 'tablo';
  deger: number;
  onceki: number;
}
export interface YonetimHunisi {
  gun: number;
  olcumBaslangici: Partial<Record<'dis_basvuru' | 'basvuru_basladi' | 'cv_indirildi', string>>;
  ogrenci: HuniAdimi[];
  isveren: HuniAdimi[];
  toplam: { ogrenci: number; cvHazir: number; sahiplenilmisSirket: number; yayindakiIsverenIlani: number };
}

export async function fetchYonetimHuni(gun: number): Promise<YonetimHunisi> {
  const { data, error } = await supabase.rpc('yonetim_huni' as never, { p_gun: gun } as never);
  if (error) fail('Huni alınamadı', error);
  return data as unknown as YonetimHunisi;
}

/* ------------------------------------------------------------------ */
/* ZİYARETÇİ TRAFİĞİ — YÖNETİCİ                                        */
/* ------------------------------------------------------------------ */

/*
  Bu iki uç, panelin ziyaretçi sayılarını GERÇEK veriden besliyor. Daha
  önce sayılar demo bir üreteçten geliyordu; paneli telefonda açan kişi
  "23 kişi bakıyor" yazısını gerçek sandı. Demo uyarısı kenar çubuğunun
  dibindeydi ve mobilde kenar çubuğu hamburger menüsünün arkasında
  olduğu için hiç görünmüyordu.

  Veri henüz birikmemişse sayılar sıfır, listeler boş geliyor. Bu
  dürüst bir cevap: sıfır "ölçtüm ve yok" demek.
*/

export interface CanliOturumKaydi {
  kimlik: string;
  ad: string | null;
  rol: string | null;
  yol: string;
  sayfaAdi: string;
  sehir: string | null;
  ulke: string | null;
  cihaz: string | null;
  kaynak: string | null;
  basladi: string;
}

export interface CanliOlayKaydi {
  tur: 'girdi' | 'sayfa' | 'basvuru' | 'cikti';
  an: string;
  ad: string | null;
  rol: string | null;
  sayfaAdi: string;
  sehir: string | null;
  cihaz: string | null;
  kaynak: string | null;
}

export interface CanliOzet {
  bakiyor: number;
  bugunGiren: number;
  bugunCikan: number;
  sayfaBakisi: number;
  oturumlar: CanliOturumKaydi[];
  olaylar: CanliOlayKaydi[];
}

export async function fetchYonetimCanli(): Promise<CanliOzet> {
  const { data, error } = await supabase.rpc('yonetim_canli' as never);
  if (error) fail('Canlı akış alınamadı', error);
  return data as unknown as CanliOzet;
}

export interface TrafikOzeti {
  donem: string;
  tekil: number;
  goruntuleme: number;
  bounce: number;
  ortalamaOturum: number;
  gunler: Array<{ tarih: string; etiket: string; tekil: number; goruntuleme: number }>;
  kaynaklar: Array<{ ad: string; adet: number }>;
  sehirler: Array<{ ad: string; adet: number }>;
  cihazlar: Array<{ ad: string; adet: number }>;
  sayfalar: Array<{ ad: string; adet: number }>;
  huni: Array<{ ad: string; adet: number }>;
}

export async function fetchYonetimTrafik(
  donem: 'bugun' | 'yedi' | 'otuz' = 'yedi',
): Promise<TrafikOzeti> {
  const { data, error } = await supabase.rpc('yonetim_trafik' as never, {
    p_donem: donem,
  } as never);
  if (error) fail('Trafik özeti alınamadı', error);
  return data as unknown as TrafikOzeti;
}

/* ------------------------------------------------------------------ */
/* ONAY KUYRUĞU — YÖNETİCİ                                             */
/* ------------------------------------------------------------------ */

export interface OnayIlani {
  id: string;
  baslik: string;
  sirket: string | null;
  sehir: string | null;
  ulke: string | null;
  kaynak: string;
  calisma: string | null;
  basvuruYolu: string | null;
  adres: string | null;
  sonBasvuru: string | null;
  kaynakDurumu: string | null;
  aciklamaUzunluk: number;
  olustu: string;
  guncellendi: string | null;
  /* Otomatik kontrol (20261120010000). Şirket dışı taslaklarda boş. */
  kontrolDurumu?: string | null;
  kontrolZamani?: string | null;
  kuralSurumu?: string | null;
  kontrolGerekceleri?: OnayKontrolGerekcesi[] | null;
  /** Yönetici daha önce kaldırdı ya da reddetti: yeniden yayın yönetici onayına bağlı. */
  yoneticiIncelemesiGerekli?: boolean;
}

/** Kontrol defterindeki gerekçe; şüphelerde kanıt metniyle. */
export interface OnayKontrolGerekcesi {
  kural: string;
  mesaj: string;
  alan?: string | null;
  kanit?: string | null;
}

/** Kontrolü tamamlanamamış, sunucunun yeniden denediği ilan. */
export interface OnayKontrolBekleyen {
  id: string;
  baslik: string;
  sirket: string | null;
  denemeler: number;
  sonrakiDeneme: string | null;
  sonHata: string | null;
  /** 'ilan' ya da 'degisiklik' (yayındaki ilanın bekleyen değişikliği). */
  kapsam?: 'ilan' | 'degisiklik';
}

/** Son otomatik ve yönetici kararları (en yeni 30). */
export interface OnayKontrolKarari {
  id: number;
  ilanId: string;
  baslik: string;
  sirket: string | null;
  ilanDurumu: string;
  kaynak: 'otomatik' | 'yonetici';
  karar:
    | 'yayinla'
    | 'duzeltme'
    | 'inceleme'
    | 'hata'
    | 'yonetici_onay'
    | 'yonetici_ret'
    | 'yonetici_kaldirdi'
    | 'degisiklik_onay'
    | 'degisiklik_ret';
  /** 'ilan': ilanın kendisi; 'degisiklik': yayındaki ilanın bekleyen değişikliği. */
  kapsam?: 'ilan' | 'degisiklik';
  gerekceler: OnayKontrolGerekcesi[];
  kuralSurumu: string | null;
  hata: string | null;
  zaman: string;
}

export interface OnaySahiplenme {
  id: string;
  sirket: string | null;
  kisi: string | null;
  unvan: string | null;
  eposta: string | null;
  not: string | null;
  olustu: string;
}

export interface OnayBolum {
  id: string;
  istenen: string | null;
  universite: string | null;
  aciklama: string | null;
  olustu: string;
}

/**
 * Doğrulama bekleyen şirket.
 *
 * VKN girilmiş ama `verified` hâlâ false. Karar bir insan kararı: VKN'nin
 * checksum'una makine bakabiliyor, o numaranın ticari unvanla aynı kuruma
 * ait olup olmadığına bakamıyor.
 */
export interface OnayDogrulama {
  id: string;
  sirket: string | null;
  slug: string | null;
  site: string | null;
  ikEposta: string | null;
  vkn: string | null;
  mersis: string | null;
  uyeSayisi: number;
  sahiplenildi: string | null;
  redNotu: string | null;
  redTarihi: string | null;
  guncellendi: string | null;
}

export interface OnayKuyrugu {
  ilanlar: OnayIlani[];
  sahiplenmeler: OnaySahiplenme[];
  bolumler: OnayBolum[];
  dogrulamalar: OnayDogrulama[];
  kontrolBekleyenler: OnayKontrolBekleyen[];
  sonKararlar: OnayKontrolKarari[];
  degisiklikler: OnayDegisikligi[];
  yenidenDenemeIsi: OnayYenidenDenemeIsi;
}

/** Yayındaki ilanın incelemedeki değişikliği: canlı (son onaylı) ↔ bekleyen. */
export interface OnayDegisikligi {
  id: string;
  baslik: string;
  sirket: string | null;
  canli: Record<string, unknown>;
  bekleyen: Record<string, unknown>;
  kontrolZamani: string | null;
  kuralSurumu: string | null;
  kontrolGerekceleri: OnayKontrolGerekcesi[] | null;
}

/**
 * Zamanlanmış yeniden deneme işinin sağlığı. GitHub zamanlaması
 * gecikebilir ya da hiç çalışmayabilir: `sonCalisma` eskiyse ya da
 * `gecikmisKontroller` > 0 ise yönetici fark etmeli.
 */
export interface OnayYenidenDenemeIsi {
  sonCalisma: string | null;
  gecikmisKontroller: number;
}

export async function fetchOnayKuyrugu(): Promise<OnayKuyrugu> {
  const { data, error } = await supabase.rpc('yonetim_onay_kuyrugu' as never);
  if (error) fail('Onay kuyruğu alınamadı', error);
  /*
    `dogrulamalar` sonradan eklendi (20261104010000). Göç uygulanmadan
    önceki bir sunucuya bakan arayüz undefined alır ve sekme çizilirken
    düşerdi; boş dizi o boşluğu dolduruyor.
  */
  const kuyruk = data as unknown as OnayKuyrugu;
  return {
    ...kuyruk,
    dogrulamalar: kuyruk?.dogrulamalar ?? [],
    /* 20261120010000 ile geldi; göç öncesi sunucuda boş. */
    kontrolBekleyenler: kuyruk?.kontrolBekleyenler ?? [],
    sonKararlar: kuyruk?.sonKararlar ?? [],
    degisiklikler: kuyruk?.degisiklikler ?? [],
    yenidenDenemeIsi: kuyruk?.yenidenDenemeIsi ?? { sonCalisma: null, gecikmisKontroller: 0 },
  };
}

/**
 * Şirketi doğrular ya da reddeder.
 *
 * İkisi de veritabanındaki `security definer` fonksiyonlar; yetki orada
 * (`is_admin`) sorgulanıyor, arayüzdeki kontrol yalnızca görünürlük.
 * Ret sebebi zorunlu: sebepsiz red, şirketin ne yapacağını bilmemesi
 * demek — fonksiyon da boş sebebi kabul etmiyor.
 */
export async function sirketiDogrula(id: string): Promise<void> {
  const { error } = await supabase.rpc('sirket_dogrula' as never, { hedef: id } as never);
  if (error) fail('Şirket doğrulanamadı', error);
}

export async function sirketDogrulamasiniReddet(id: string, sebep: string): Promise<void> {
  const { error } = await supabase.rpc('sirket_dogrulamayi_reddet' as never, {
    hedef: id,
    sebep,
  } as never);
  if (error) fail('Doğrulama reddedilemedi', error);
}

/**
 * İlanı yayına alır ya da reddeder.
 *
 * Ret SİLMİYOR, arşivliyor: reddedilen ilan kayıtta kalıyor, kararı geri
 * almak mümkün ve neyin neden elendiği görülebiliyor.
 *
 * `beklenenGuncellendi` gönderiliyor: iki yönetici aynı kuyruğa bakarken
 * biri karar verdikten sonra ötekinin kararı sessizce üzerine yazmasın.
 */
/*
  YÖNETİCİ MÜDAHALESİ (20261120010000) — gerekçe zorunlu (en az 10
  karakter), şirket gerekçeyi kendi panelinde görüyor, işlem deftere
  yazılıyor. Kaldırılan ya da reddedilen ilan, otomatik kontrolü geçse
  bile yeniden yayına ancak yönetici onayıyla çıkıyor.
*/

/** Yayındaki şirket ilanını gerekçeyle yayından kaldırır (acil durum). */
export async function ilanYayindanKaldir(id: string, gerekce: string): Promise<void> {
  const { error } = await supabase.rpc('yonetim_ilan_yayindan_kaldir' as never, {
    p_ilan: id,
    p_gerekce: gerekce,
  } as never);
  if (error) fail('İlan yayından kaldırılamadı', error);
}

/** İncelemedeki şirket ilanını gerekçeyle reddeder (arşivlemez; şirket düzeltebilir). */
export async function ilanGerekceyleReddet(id: string, gerekce: string): Promise<void> {
  const { error } = await supabase.rpc('yonetim_ilan_reddet' as never, {
    p_ilan: id,
    p_gerekce: gerekce,
  } as never);
  if (error) fail('İlan reddedilemedi', error);
}

/** Yayındaki ilanın incelemedeki değişikliğini onaylar ya da gerekçeyle reddeder. */
export async function ilanDegisikligiKarari(
  id: string,
  karar: 'onayla' | 'reddet',
  gerekce?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('yonetim_degisiklik_karari' as never, {
    p_ilan: id,
    p_karar: karar,
    p_gerekce: gerekce ?? null,
  } as never);
  if (error) fail('Değişiklik kararı uygulanamadı', error);
}

export async function ilanKarariVer(
  id: string,
  karar: 'onayla' | 'reddet',
  beklenenGuncellendi?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('yonetim_ilan_karari' as never, {
    p_id: id,
    p_karar: karar,
    p_beklenen_updated_at: beklenenGuncellendi ?? null,
  } as never);
  if (error) fail('İlan kararı uygulanamadı', error);
}

/* ------------------------------------------------------------------ */
/* PANEL LİSTELERİ — YÖNETİCİ                                          */
/* ------------------------------------------------------------------ */

/*
  Süzme ve sayfalama SUNUCUDA. 189 yayındaki ilanın tamamını indirip
  tarayıcıda süzmek bugün çalışırdı ama ilan sayısı arttıkça sessizce
  yavaşlardı. Ayrıca `listings` SELECT iznini sütun sütun veriyor;
  tarayıcıdan `select('*')` zaten 42501 ile düşüyor.
*/

export interface PanelIlani {
  id: string;
  baslik: string;
  sirket: string | null;
  sehir: string | null;
  ulke: string | null;
  durum: string;
  kaynak: string;
  calisma: string | null;
  basvuruYolu: string | null;
  adres: string | null;
  sonBasvuru: string | null;
  kaynakDurumu: string | null;
  olustu: string;
}

export interface PanelIlanListesi {
  toplam: number;
  durumSayimlari: Record<string, number>;
  kaynakSayimlari: Record<string, number>;
  satirlar: PanelIlani[];
}

export async function fetchPanelIlanlari(secenek: {
  durum?: string | null;
  kaynak?: string | null;
  arama?: string | null;
  limit?: number;
  ofset?: number;
} = {}): Promise<PanelIlanListesi> {
  const { data, error } = await supabase.rpc('yonetim_ilanlar' as never, {
    p_durum: secenek.durum ?? null,
    p_kaynak: secenek.kaynak ?? null,
    p_arama: secenek.arama ?? null,
    p_limit: secenek.limit ?? 50,
    p_ofset: secenek.ofset ?? 0,
  } as never);
  if (error) fail('İlan listesi alınamadı', error);
  return data as unknown as PanelIlanListesi;
}

/**
 * Öğrenci listesi.
 *
 * Ad ve e-posta KİŞİSEL VERİ: yalnız yöneticiye dönüyor ve tablo
 * istemciye hiç açık değil. "Son görülme" ziyaret ölçümünden geliyor;
 * ölçüm 22 Eylül'de kurulduğu için ondan önceki ziyaretler bilinmiyor ve
 * bu alan boş dönüyor. Boş olmak "hiç girmedi" demek değil.
 */
export interface PanelOgrencisi {
  id: string;
  ad: string | null;
  eposta: string | null;
  okul: string | null;
  fakulte: string | null;
  bolum: string | null;
  /*
    `grade_level` METİN ("2. Sınıf", "Yüksek Lisans / Mezun"), sayı değil.
    Bu ekran alanı çizmiyor ama tip yanlıştı; sayı sanan bir sonraki
    kullanım "2. Sınıf. sınıf" üretirdi (aday kartında ölçüldü).
  */
  sinif: string | null;
  sehir: string | null;
  teklifeAcik: boolean | null;
  basvuru: number;
  sonGorulme: string | null;
  guncellendi: string | null;
  /** Adı, görünen adı ya da kullanıcı adı ad süzgecine takılıyor (20270329060000). */
  uygunsuzAd?: boolean;
}

export interface PanelOgrenciListesi {
  toplam: number;
  /** E-postasını onaylamamış hesaplar (20270329020000): siteyi kullanamıyor, listede yok. */
  onaysiz?: number;
  /** Uygunsuz adlı öğrenci sayısı; bu satırlar listenin başında. */
  uygunsuzAd?: number;
  satirlar: PanelOgrencisi[];
}

export async function fetchPanelOgrencileri(secenek: {
  arama?: string | null;
  limit?: number;
  ofset?: number;
} = {}): Promise<PanelOgrenciListesi> {
  const { data, error } = await supabase.rpc('yonetim_ogrenciler' as never, {
    p_arama: secenek.arama ?? null,
    p_limit: secenek.limit ?? 50,
    p_ofset: secenek.ofset ?? 0,
  } as never);
  if (error) fail('Öğrenci listesi alınamadı', error);
  return data as unknown as PanelOgrenciListesi;
}

/** Yönetici: okul ve bölümü sıfırla; öğrenci siteye girince yeniden sorulur. */
export async function panelOkulBolumSifirla(kisiId: string): Promise<void> {
  const { error } = await supabase.rpc('yonetim_okul_bolum_sifirla' as never, { p_kisi: kisiId } as never);
  if (error) throw new Error('Okul ve bölüm sıfırlanamadı.');
}

/** Yönetici: uygunsuz adı düzelt (küfürlü kullanıcı adı nötr biçime döner). */
export async function panelAdDuzelt(kisiId: string, ad: string): Promise<void> {
  const { error } = await supabase.rpc('yonetim_ad_duzelt' as never, { p_kisi: kisiId, p_ad: ad } as never);
  if (!error) return;
  if ((error.message ?? '').includes('uygunsuz_ad')) throw new Error('Bu ad da uygunsuz; başka bir ad yaz.');
  if ((error.message ?? '').includes('ad-uzunlugu')) throw new Error('Ad 2–80 karakter olmalı.');
  throw new Error('Ad düzeltilemedi.');
}

/* ------------------------------------------------------------------ */
/* PANEL: BAŞVURULAR, ŞİRKETLER, TARAMA                                */
/* ------------------------------------------------------------------ */

export interface PanelBasvurusu {
  id: string;
  durum: string;
  ogrenci: string | null;
  ilan: string | null;
  sirket: string | null;
  basvurdu: string | null;
  durumDegisti: string | null;
  gorusme: string | null;
}

export interface PanelBasvuruListesi {
  toplam: number;
  durumSayimlari: Record<string, number>;
  satirlar: PanelBasvurusu[];
}

export async function fetchPanelBasvurulari(secenek: {
  durum?: string | null;
  limit?: number;
  ofset?: number;
} = {}): Promise<PanelBasvuruListesi> {
  const { data, error } = await supabase.rpc('yonetim_basvurular' as never, {
    p_durum: secenek.durum ?? null,
    p_limit: secenek.limit ?? 50,
    p_ofset: secenek.ofset ?? 0,
  } as never);
  if (error) fail('Başvuru listesi alınamadı', error);
  return data as unknown as PanelBasvuruListesi;
}

export interface PanelSirketi {
  id: string;
  ad: string;
  sahiplenildi: string | null;
  yayinda: number;
  taslak: number;
}

export interface PanelSirketListesi {
  toplam: number;
  sahiplenmisToplam: number;
  sahipsizToplam: number;
  satirlar: PanelSirketi[];
}

export async function fetchPanelSirketleri(secenek: {
  sahiplenme?: string | null;
  arama?: string | null;
  limit?: number;
  ofset?: number;
} = {}): Promise<PanelSirketListesi> {
  const { data, error } = await supabase.rpc('yonetim_sirketler' as never, {
    p_sahiplenme: secenek.sahiplenme ?? null,
    p_arama: secenek.arama ?? null,
    p_limit: secenek.limit ?? 50,
    p_ofset: secenek.ofset ?? 0,
  } as never);
  if (error) fail('Şirket listesi alınamadı', error);
  return data as unknown as PanelSirketListesi;
}

export interface PanelTaramaKaynagi {
  id: string;
  ad: string;
  adaptor: string | null;
  acik: boolean;
  guven: string | null;
  sonDurum: string | null;
  sonKosu: string | null;
  sonBasari: string | null;
  bulunan: number | null;
  eklenen: number | null;
  hata: string | null;
}

export interface PanelTarama {
  kaynakSayisi: number;
  acik: number;
  kapali: number;
  sonDurumSayimlari: Record<string, number>;
  son7Gun: Record<string, number>;
  sonKosu: string | null;
  kaynaklar: PanelTaramaKaynagi[];
}

export async function fetchPanelTarama(): Promise<PanelTarama> {
  const { data, error } = await supabase.rpc('yonetim_tarama' as never);
  if (error) fail('Tarama durumu alınamadı', error);
  return data as unknown as PanelTarama;
}

/* ------------------------------------------------------------------ */
/* İŞ / STAJ ARAYAN ÖĞRENCİLER                                         */
/* ------------------------------------------------------------------ */

/*
  Öğrenci profilindeki iki açık seçim. Aktif edilince öğrenci
  DOĞRULANMIŞ şirketlerin gördüğü listeye giriyor; kapatınca anında
  düşüyor.

  Liste bir RPC'den geliyor çünkü öğrencinin adı `profiles`, e-postası
  `auth.users` içinde ve ikisi de şirkete kapalı. `profiles` politikasını
  genişletmek, arayan OLMAYAN öğrencilerin adını da açardı. RPC
  döndüreceği alanları tek tek sayıyor: "şirket ne görüyor" sorusunun
  cevabı tek yerde duruyor.
*/

export interface ArayanOgrenci {
  id: string;
  ad: string | null;
  eposta: string | null;
  /*
    Ortak avatar kaynağı (`social_profiles.avatar_path`) — aday listesine
    özel ikinci bir alan YOK. Öğrenci fotoğrafını değiştirdiğinde liste
    de değişiyor; ayrı alan olsaydı eski fotoğrafta kalırdı.
  */
  avatarYolu: string | null;
  kullaniciAdi: string | null;
  okul: string | null;
  fakulte: string | null;
  bolum: string | null;
  /*
    `student_profiles.grade_level` METİN ve kendi içinde "Sınıf" sözcüğünü
    taşıyor ("2. Sınıf", "Yüksek Lisans / Mezun"). Sayı sanıp sonuna
    "sınıf" eklemek "2. Sınıf. sınıf" ve "Yüksek Lisans / Mezun. sınıf"
    üretiyordu — ölçüldü, canlı veriden.
  */
  sinif: string | null;
  sehir: string | null;
  mezuniyet: number | null;
  beceriler: string[] | null;
  hedefRoller: string[] | null;
  cvVar: boolean;
  tanitim: string | null;
  linkedin: string | null;
  github: string | null;
  portfolyo: string | null;
  acildi: string | null;
  /*
    20270310010000: 'tumu' listesinde her öğrenci TEK satır; hangi
    arayışın açık olduğu bu bayraklarda. Tercihler yalnız ilgili arayış
    açıkken dolu geliyor (sunucu kapalı arayışın tercihini göndermiyor).
    Eski 'staj'/'is' çağrısı bu alanları yine döndürüyor.
  */
  stajArayan?: boolean;
  isArayan?: boolean;
  stajAcildi?: string | null;
  isAcildi?: string | null;
}

/* Staj ve iş tercihleri (öğrenci panelinde isteğe bağlı). */
export interface ArayisTercihleri {
  stajTuru?: 'zorunlu' | 'gonullu' | null;
  stajBaslangic?: string | null;
  stajSuresi?: '20' | '30' | '40' | '60' | 'uzun' | null;
  stajCalismaSekli?: string[] | null;
  isTuru?: string[] | null;
  isPozisyonlari?: string[] | null;
  isBaslangic?: string | null;
  isCalismaSekli?: string[] | null;
}

export interface ArayanOgrenci extends ArayisTercihleri {}

export interface ArayanListesi {
  tur: 'is' | 'staj' | 'tumu';
  isArayan: number;
  stajArayan: number;
  /* Yalnız 'tumu' çağrısında; eski çağrıda yok. */
  herIkisi?: number;
  toplam?: number;
  ogrenciler: ArayanOgrenci[];
}

export interface AdayYetkinligi {
  ad: string;
  seviye: string | null;
  yil: number | null;
}

export interface AdayProjesi {
  baslik: string;
  aciklama: string | null;
  teknoloji: string[] | null;
  github: string | null;
  adres: string | null;
}

export interface AdayProfili {
  id: string;
  ad: string | null;
  eposta: string | null;
  avatarYolu: string | null;
  /*
    Site içi mesaj adresinin (`/mesajlar/<ad>`) parçası. Yeni bir alan
    açılmadı: kullanıcı adı zaten herkese açık profil adresinin kendisi
    (`/profil/<ad>`) ve liste RPC'si bunu baştan beri döndürüyordu.
    `null` olabiliyor — sosyal profili olmayan öğrencide mesaj düğmesi
    çizilmiyor.
  */
  kullaniciAdi: string | null;
  okul: string | null;
  fakulte: string | null;
  bolum: string | null;
  /* Metin; bkz. ArayanOgrenci.sinif. */
  sinif: string | null;
  sehir: string | null;
  mezuniyet: number | null;
  tanitim: string | null;
  hedefRoller: string[] | null;
  beceriler: string[] | null;
  linkedin: string | null;
  github: string | null;
  portfolyo: string | null;
  cvVar: boolean;
  isArayan: boolean;
  stajArayan: boolean;
  isAcildi: string | null;
  stajAcildi: string | null;
  yetkinlikler: AdayYetkinligi[];
  projeler: AdayProjesi[];
}

export interface AdayProfili extends ArayisTercihleri {}

/**
 * Tek aday profili.
 *
 * Liste sorgusuyla aynı kapı: yalnız doğrulanmış şirket üyesi ve
 * yönetici. Arayışı KAPALI öğrenci dönmüyor — kimliği bilen bir şirket,
 * öğrenci anahtarı kapattıktan sonra profili açamamalı.
 *
 * Dönen alanlar sunucuda tek tek sayılıyor; öğrencinin anahtarında
 * yazan listeyle birebir. Telefon, not ortalaması, CV dosyası ve
 * çalışma tercihleri kasıtlı olarak dışarıda.
 */
export async function fetchAdayProfili(id: string): Promise<AdayProfili | null> {
  const { data, error } = await supabase.rpc('aday_profili' as never, {
    p_id: id,
  } as never);
  if (error) fail('Aday profili alınamadı', error);
  return (data as unknown as AdayProfili | null) ?? null;
}

export async function fetchArayanOgrenciler(
  tur: 'is' | 'staj' | 'tumu' = 'staj',
): Promise<ArayanListesi> {
  const { data, error } = await supabase.rpc('arayan_ogrenciler' as never, {
    p_tur: tur,
  } as never);
  if (error) fail('Aday listesi alınamadı', error);
  return data as unknown as ArayanListesi;
}

/**
 * Öğrencinin iş/staj arayış seçimini değiştirir.
 *
 * Rıza damgasını İSTEMCİ YAZMIYOR: tarih sunucudaki tetikleyiciden
 * geliyor ve bu sütunlarda güncelleme izni yok. İstemciden gelen bir
 * rıza tarihi kanıt olmazdı.
 */
export async function arayisiGuncelle(
  userId: string,
  yama: { isArayan?: boolean; stajArayan?: boolean },
): Promise<void> {
  const govde: Record<string, boolean> = {};
  if (yama.isArayan !== undefined) govde.is_arayan = yama.isArayan;
  if (yama.stajArayan !== undefined) govde.staj_arayan = yama.stajArayan;
  if (Object.keys(govde).length === 0) return;

  const { error } = await supabase
    .from('student_profiles')
    .update(govde as never)
    .eq('id', userId);
  if (error) fail('Arayış durumu kaydedilemedi', error);
}

/**
 * Staj ve iş tercihlerini kaydeder (hepsi isteğe bağlı; boş bırakılan
 * alan `null` / boş dizi olarak yazılıyor). Arayış anahtarına ve onay
 * damgasına DOKUNMUYOR.
 */
export async function arayisTercihleriniKaydet(
  userId: string,
  t: ArayisTercihleri,
): Promise<void> {
  const govde: Record<string, unknown> = {};
  const metin = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);
  const dizi = (v: string[] | null | undefined) =>
    (v ?? []).map((x) => x.trim()).filter(Boolean);
  if ('stajTuru' in t) govde.staj_turu = t.stajTuru ?? null;
  if ('stajBaslangic' in t) govde.staj_baslangic = metin(t.stajBaslangic);
  if ('stajSuresi' in t) govde.staj_suresi = t.stajSuresi ?? null;
  if ('stajCalismaSekli' in t) govde.staj_calisma_sekli = dizi(t.stajCalismaSekli);
  if ('isTuru' in t) govde.is_turu = dizi(t.isTuru);
  if ('isPozisyonlari' in t) govde.is_pozisyonlari = dizi(t.isPozisyonlari);
  if ('isBaslangic' in t) govde.is_baslangic = metin(t.isBaslangic);
  if ('isCalismaSekli' in t) govde.is_calisma_sekli = dizi(t.isCalismaSekli);
  if (Object.keys(govde).length === 0) return;

  const { error } = await supabase
    .from('student_profiles')
    .update(govde as never)
    .eq('id', userId);
  if (error) fail('Tercihler kaydedilemedi', error);
}

/**
 * "Hâlâ arıyorum" — 30. gün sorusunun yanıtı. Onay damgasını yalnız
 * sunucu yazıyor (istemci sütunu güncelleyemiyor; tetikleyici geri
 * alıyor). 45 gün onay gelmezse arayış otomatik kapanıyor.
 */
export async function arayisiOnayla(tur: 'staj' | 'is'): Promise<string> {
  const { data, error } = await supabase.rpc('arayisi_onayla' as never, {
    p_tur: tur,
  } as never);
  if (error) fail('Onay kaydedilemedi', error);
  return (data as unknown as { onay: string }).onay;
}


/* ------------------------------------------------------------------ */
/* İLAN BİLDİRİMLERİ — YÖNETİCİ İNCELEMESİ                             */
/* ------------------------------------------------------------------ */

export type IlanBildirimDurumu = 'yeni' | 'inceleniyor' | 'kapatildi';

export interface IlanBildirimi {
  id: string;
  listingUrl: string;
  companyName?: string;
  positionTitle?: string;
  reason: string;
  details?: string;
  /**
   * İLETİŞİM E-POSTASI
   *
   * Alan yalnızca yöneticiye geliyor; RLS `select` politikası tabloyu
   * `is_admin()` dışına hiç açmıyor, yani yetkisiz bir istemci satırı
   * alamadığı için bu alanı da alamıyor. Arayüzde saklamak tek başına
   * yeterli olmazdı — veri gelmiyor.
   */
  reporterEmail?: string;
  status: IlanBildirimDurumu;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
  notifiedAt?: string;
  notifyAttempts: number;
  notifyLastError?: string;
  notifyNextAttemptAt?: string;
  testMi: boolean;
}

/**
 * Yöneticinin gördüğü bildirim listesi.
 *
 * Görünüm (`ilan_bildirim_kuyrugu`) yerine tablo okunuyor: görünüm yalnız
 * BEKLEYEN kayıtları veriyor, yönetici ekranı ise gönderilmişleri ve
 * denemesi TÜKENMİŞ olanları da göstermek zorunda.
 */
export async function fetchIlanBildirimleri(): Promise<IlanBildirimi[]> {
  const { data, error } = await supabase
    .from('listing_reports')
    .select(
      'id,listing_url,company_name,position_title,reason,details,reporter_email,' +
        'status,review_note,reviewed_at,created_at,notified_at,notify_attempts,' +
        'notify_last_error,notify_next_attempt_at,test_mi'
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) fail('İlan bildirimleri yüklenemedi', error);

  return (data ?? []).map((r) => {
    const row = r as Record<string, any>;
    return {
      id: row.id,
      listingUrl: row.listing_url,
      companyName: row.company_name ?? undefined,
      positionTitle: row.position_title ?? undefined,
      reason: row.reason,
      details: row.details ?? undefined,
      reporterEmail: row.reporter_email ?? undefined,
      status: row.status,
      reviewNote: row.review_note ?? undefined,
      reviewedAt: row.reviewed_at ?? undefined,
      createdAt: row.created_at,
      notifiedAt: row.notified_at ?? undefined,
      notifyAttempts: row.notify_attempts ?? 0,
      notifyLastError: row.notify_last_error ?? undefined,
      notifyNextAttemptAt: row.notify_next_attempt_at ?? undefined,
      testMi: Boolean(row.test_mi),
    };
  });
}

/**
 * Durumu ve sonuç notunu yazar.
 *
 * Doğrudan `update` yerine RPC: politika yöneticiye satırın tamamını
 * açıyor ve arayüzün kuyruk alanlarına (deneme sayısı, sonraki deneme)
 * yazma yetkisi olmamalı. Yetki de fonksiyonun İÇİNDE denetleniyor.
 */
export async function ilanBildirimiIncele(
  id: string,
  durum: IlanBildirimDurumu,
  sonucNotu: string
): Promise<void> {
  const { error } = await supabase.rpc('ilan_bildirimi_incele', {
    p_id: id,
    p_durum: durum,
    p_not: sonucNotu,
  });
  if (error) fail('Bildirim güncellenemedi', error);
}

/** Denemesi tükenmiş bildirimi yeniden kuyruğa alır (yalnız yönetici). */
export async function ilanBildirimiYenidenDene(id: string): Promise<void> {
  const { error } = await supabase.rpc('ilan_bildirimi_yeniden_dene', { p_id: id });
  if (error) fail('Bildirim yeniden kuyruğa alınamadı', error);
}

/* ------------------------------------------------------------------ */
/* KİŞİSEL BAŞVURU TAKİBİ                                              */
/* ------------------------------------------------------------------ */

export type KisiselBasvuruDurumu =
  | 'basvurdum'
  | 'bekliyorum'
  | 'gorusme'
  | 'teklif'
  | 'olumsuz'
  | 'vazgectim';

export interface BasvuruTakibi {
  id: string;
  listingId?: string;
  listingTitle: string;
  companyName?: string;
  /** Gerçek başvuru kaydı — external'da yok. */
  applicationId?: string;
  channel: 'external' | 'email_application' | 'internal';
  appliedAt: string;
  personalStatus: KisiselBasvuruDurumu;
  personalNote?: string;
  createdAt: string;
  updatedAt: string;
}

const TAKIP_ALANLARI =
  'id,listing_id,listing_title,company_name,application_id,channel,' +
  'applied_at,personal_status,personal_note,created_at,updated_at';

function takibeCevir(row: Record<string, any>): BasvuruTakibi {
  return {
    id: row.id,
    listingId: row.listing_id ?? undefined,
    listingTitle: row.listing_title ?? '(ilan adı yok)',
    companyName: row.company_name ?? undefined,
    applicationId: row.application_id ?? undefined,
    channel: row.channel,
    appliedAt: row.applied_at,
    personalStatus: row.personal_status,
    personalNote: row.personal_note ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Öğrencinin kendi takip defteri.
 *
 * RLS `student_id = auth.uid()` olduğu için sorguya kullanıcı filtresi
 * YAZILMIYOR: istemcide filtre, güvenlik değil görünüm olurdu.
 */
export async function fetchBasvuruTakibi(): Promise<BasvuruTakibi[]> {
  const { data, error } = await supabase
    .from('application_tracking')
    .select(TAKIP_ALANLARI)
    .order('applied_at', { ascending: false });

  if (error) fail('Başvuru takibi yüklenemedi', error);
  return (data ?? []).map((r) => takibeCevir(r as Record<string, any>));
}

/**
 * "Başvurdum" işareti — HARİCİ ilanlar için.
 *
 * Bu kayıt şirkete hiçbir şey göndermiyor; `applications` tablosuna da
 * dokunmuyor. Harici bağlantıya tıklamak bunu TETİKLEMİYOR: öğrencinin
 * ayrı ve açık bir işlemi.
 *
 * İlan başlığı ve şirket adı satıra yazılıyor (anlık görüntü): ilan
 * sonradan değişse ya da silinse bile defter okunabilir kalıyor.
 */
export async function basvurdumIsaretle(girdi: {
  listingId: string;
  listingTitle: string;
  companyName?: string;
  studentId: string;
}): Promise<BasvuruTakibi> {
  const { data, error } = await supabase
    .from('application_tracking')
    .insert({
      student_id: girdi.studentId,
      listing_id: girdi.listingId,
      listing_title: girdi.listingTitle,
      company_name: girdi.companyName ?? null,
      channel: 'external',
      personal_status: 'basvurdum',
    })
    .select(TAKIP_ALANLARI)
    .single();

  /*
    Mükerrer işaret hata DEĞİL: kullanıcı iki kez bastıysa mevcut kaydı
    döndürüyoruz. `23505` unique ihlali.
  */
  if (error && (error as { code?: string }).code === '23505') {
    const { data: mevcut, error: okumaHatasi } = await supabase
      .from('application_tracking')
      .select(TAKIP_ALANLARI)
      .eq('listing_id', girdi.listingId)
      .is('application_id', null)
      .maybeSingle();
    if (okumaHatasi || !mevcut) fail('Takip kaydı okunamadı', okumaHatasi);
    return takibeCevir(mevcut as Record<string, any>);
  }
  if (error) fail('Takip kaydı oluşturulamadı', error);
  return takibeCevir(data as Record<string, any>);
}

/** Kişisel durum ve not — yalnız öğrencinin kendi alanları. */
export async function takipGuncelle(
  id: string,
  degisiklik: { personalStatus?: KisiselBasvuruDurumu; personalNote?: string }
): Promise<void> {
  /*
    Tip `Record<string, unknown>` DEĞİL: üretilen `Update` şekli yalnız
    öğrencinin kendi alanlarını içeriyor ve gevşek bir sözlük o kapıyı
    açardı — `student_id` göndermek derleme hatası olmalı.
  */
  const govde: TablesUpdate<'application_tracking'> = {};
  if (degisiklik.personalStatus) govde.personal_status = degisiklik.personalStatus;
  if (degisiklik.personalNote !== undefined) {
    govde.personal_note = degisiklik.personalNote.trim() || null;
  }
  if (Object.keys(govde).length === 0) return;

  const { error } = await supabase.from('application_tracking').update(govde).eq('id', id);
  if (error) fail('Takip güncellenemedi', error);
}

/** Takip kaydını siler. Gerçek başvuruyu SİLMİYOR. */
export async function takipSil(id: string): Promise<void> {
  const { error } = await supabase.from('application_tracking').delete().eq('id', id);
  if (error) fail('Takip kaydı silinemedi', error);
}

/* ------------------------------------------------------------------ */
/* KAYITLI ARAMA                                                       */
/* ------------------------------------------------------------------ */

export interface KayitliArama {
  id: string;
  name?: string;
  /** Doğrulanmış filtre nesnesi (bkz. lib/kayitli-arama.mjs). */
  filters: Record<string, unknown>;
  emailEnabled: boolean;
  consentAt?: string;
  optedOutAt?: string;
  createdAt: string;
}

const ARAMA_ALANLARI =
  'id,name,filters,filters_version,email_enabled,consent_at,opted_out_at,created_at';

function aramayaCevir(row: Record<string, any>): KayitliArama {
  return {
    id: row.id,
    name: row.name ?? undefined,
    filters: (row.filters ?? {}) as Record<string, unknown>,
    emailEnabled: Boolean(row.email_enabled),
    consentAt: row.consent_at ?? undefined,
    optedOutAt: row.opted_out_at ?? undefined,
    createdAt: row.created_at,
  };
}

/** Kullanıcının kayıtlı aramaları. RLS filtreliyor; istemcide filtre yok. */
export async function fetchKayitliAramalar(): Promise<KayitliArama[]> {
  const { data, error } = await supabase
    .from('saved_searches')
    .select(ARAMA_ALANLARI)
    .order('created_at', { ascending: false });
  if (error) fail('Kayıtlı aramalar yüklenemedi', error);
  return (data ?? []).map((r) => aramayaCevir(r as Record<string, any>));
}

/**
 * Aramayı kaydeder.
 *
 * `emailEnabled` VARSAYILAN FALSE: arama kaydetmek bir bildirim
 * aboneliği değil. Açıksa rıza damgası SUNUCUDA atılıyor (tetikleyici),
 * istemciden gelen bir tarihe güvenilmiyor.
 */
export async function aramayiKaydet(girdi: {
  studentId: string;
  name: string;
  filters: Record<string, unknown>;
  filtersVersion: number;
  emailEnabled: boolean;
  consentTextVersion: number;
}): Promise<KayitliArama> {
  const { data, error } = await supabase
    .from('saved_searches')
    .insert({
      student_id: girdi.studentId,
      name: girdi.name.trim().slice(0, 80) || null,
      filters: girdi.filters as never,
      filters_version: girdi.filtersVersion,
      email_enabled: girdi.emailEnabled,
      consent_text_version: girdi.emailEnabled ? girdi.consentTextVersion : null,
    })
    .select(ARAMA_ALANLARI)
    .single();
  if (error) fail('Arama kaydedilemedi', error);
  return aramayaCevir(data as Record<string, any>);
}

/** Ad ve e-posta tercihi. Rıza damgaları sunucuda. */
export async function aramayiGuncelle(
  id: string,
  degisiklik: { name?: string; emailEnabled?: boolean; consentTextVersion?: number }
): Promise<void> {
  const govde: TablesUpdate<'saved_searches'> = {};
  if (degisiklik.name !== undefined) govde.name = degisiklik.name.trim().slice(0, 80) || null;
  if (degisiklik.emailEnabled !== undefined) {
    govde.email_enabled = degisiklik.emailEnabled;
    if (degisiklik.emailEnabled && degisiklik.consentTextVersion !== undefined) {
      govde.consent_text_version = degisiklik.consentTextVersion;
    }
  }
  if (Object.keys(govde).length === 0) return;
  const { error } = await supabase.from('saved_searches').update(govde).eq('id', id);
  if (error) fail('Arama güncellenemedi', error);
}

export async function aramayiSil(id: string): Promise<void> {
  const { error } = await supabase.from('saved_searches').delete().eq('id', id);
  if (error) fail('Arama silinemedi', error);
}

/** Bütün ilan özetlerini kapatır — tek işlemle. */
export async function tumOzetleriKapat(): Promise<void> {
  const { error } = await supabase
    .from('saved_searches')
    .update({ email_enabled: false })
    .eq('email_enabled', true);
  if (error) fail('Özetler kapatılamadı', error);
}

/**
 * TABAN KAYITLARI — ilk özette geçmişin tamamı gitmesin.
 *
 * RPC kullanılıyor çünkü `digest_deliveries`e istemci YAZAMIYOR ve
 * yazmamalı: kullanıcı `sent_at`i temizleyip kendine tekrar
 * gönderebilirdi. Fonksiyon `auth.uid()`i içeride okuyor.
 */
export async function tabanKayitlariniYaz(searchId: string, listingIds: string[]): Promise<number> {
  if (listingIds.length === 0) return 0;
  const { data, error } = await supabase.rpc('kayitli_arama_taban_yaz', {
    p_search_id: searchId,
    p_listing_ids: listingIds,
  });
  if (error) fail('Taban kayıtları yazılamadı', error);
  return Number(data ?? 0);
}

/** Eşleşme için gereken ham ilan alanları — kanonik modüle veriliyor. */
export async function fetchEslesmeIcinIlanlar(): Promise<Array<Record<string, unknown>>> {
  const { data, error } = await supabase
    .from('listings')
    .select(
      'id,title,city,work_type,country_code,is_paid,mandatory_staj_accepted,' +
        'voluntary_staj_accepted,department,department_tags,description,required_skills,status,' +
        'posted_at,created_at'
    )
    .eq('status', 'published')
    .limit(5000);
  if (error) fail('İlanlar yüklenemedi', error);
  /*
    İki aşamalı dönüşüm: üretilen tipler `department_tags`ı henüz
    ilişkili kolon olarak tanımıyor ve doğrudan çevrim `GenericStringError`
    olasılığı yüzünden reddediliyor. `unknown` üzerinden geçmek, gevşek
    bir `any` koymadan derleyiciye niyeti söylüyor.
  */
  return (data ?? []) as unknown as Array<Record<string, unknown>>;
}

/* ------------------------------------------------------------------ */
/* İŞVEREN DİZİNİ — ÖLÇÜM SONUÇLARI                                    */
/* ------------------------------------------------------------------ */

export interface IsverenKontrolu {
  slug: string;
  url_durumu: 'calisiyor' | 'gecici_hata' | 'bozuk' | null;
  url_denendi_at: string | null;
  url_basarili_at: string | null;
  url_hata: string | null;
  program_durumu: 'acik' | 'kapali' | 'bilinmiyor' | null;
  program_kaniti: string | null;
  program_kontrol_at: string | null;
}

/*
  `fetchIsverenKontrolleri` BURADAN KALDIRILDI

  İki kopya olmuştu: biri burada, biri `src/lib/isveren-dizini.mjs`
  içinde. Buradaki hiçbir bileşen tarafından çağrılmıyordu, önbelleği
  yoktu ve `program_url` kolonunu seçmiyordu — yani kartta "Açık
  programı incele" kararını veremezdi.

  İşveren sunumunun tamamı (durum metinleri, bağlantı etiketi,
  birleştirme ve toplu okuma) tek sözleşmede: `src/lib/isveren-dizini.mjs`.
  İki yerde duran bir sorgu, zamanla iki farklı kolon kümesi seçer ve
  üç yüzey farklı şey gösterir.
*/

/**
 * YÖNETİCİ İLAN İNCELEMESİ — TEK RPC, TEK İŞLEM
 *
 * Kuyruk eskiden `publishListing` / `archiveListing` ile iki ayrı düz
 * UPDATE atıyordu. Karar artık not ve iz de bırakıyor (kim, ne zaman,
 * niye) ve üçü ATOMİK olmalı: durum değişip not yazılmazsa şirket
 * panelinde "niye reddedildi?" sorusunun cevabı olmaz.
 *
 * Yetki `is_admin()` ile RPC'nin İÇİNDE sorgulanıyor; `anon` çağıramıyor
 * (execute yetkisi yalnız `authenticated`).
 *
 * RET ARŞİVLEMİYOR, TASLAĞA DÜŞÜRÜYOR: arşivlenen ilan şirket panelinde
 * hiç görünmüyor (`sirketIlanlari` arşivi süzüyor), yani şirket ne
 * olduğunu da göremiyordu. Taslak + not, şirketin düzeltip yeniden
 * göndermesine izin veriyor.
 */
export async function ilanIncele(
  ilanId: string,
  karar: 'onayla' | 'reddet',
  not?: string | null
): Promise<void> {
  const { error } = await supabase.rpc('ilan_incele', {
    p_ilan: ilanId,
    p_karar: karar,
    p_not: not ?? null,
  });
  if (error) {
    const mesaj = (error as { message?: string }).message ?? '';
    if (/yalnizca yoneticiye/i.test(mesaj)) throw new Error('Bu işlem yalnızca yöneticiye açık.');
    if (/not zorunlu/i.test(mesaj)) throw new Error('Ret için not yazman gerekiyor.');
    throw new Error('İlan incelemesi kaydedilemedi.');
  }
}

/** Aramada şirket profilleri (lib/sirket-aramasi): ad, slug, logo, sektör. Hata olursa boş. */
export async function fetchSirketAdlari(): Promise<
  Array<{ name: string; slug: string; logo_url: string | null; industry: string | null }>
> {
  const { data, error } = await supabase
    .from('companies')
    .select('name,slug,logo_url,industry')
    .not('slug', 'is', null)
    .limit(3000);
  if (error) return [];
  return (data ?? []) as unknown as Array<{ name: string; slug: string; logo_url: string | null; industry: string | null }>;
}

/** Dizindeki şirketlerin logo kayıtları — yine tek okuma. */
export async function fetchIsverenLogolari(
  sluglar: string[]
): Promise<Array<{ slug: string; logo_url: string | null }>> {
  if (sluglar.length === 0) return [];
  const { data, error } = await supabase
    .from('companies')
    .select('slug,logo_url')
    .in('slug', sluglar);
  if (error) return [];
  return (data ?? []) as unknown as Array<{ slug: string; logo_url: string | null }>;
}
