/**
 * FIRSATLAR VE BURSLAR (mobil B6-2) — web'le aynı public.opportunities ve
 * public.saved_opportunities tabloları.
 *
 * · opportunities herkese okunur (RLS), yazma yalnız yönetici: bu dosya
 *   fırsat tablosuna hiçbir şey yazmıyor. Yazılan tek tablo
 *   saved_opportunities ve RLS orada yalnız kendi satırına izin veriyor.
 * · Web'in ince kopyası: src/lib/opportunities.ts tarayıcı istemcisine
 *   bağlı, içe alınamıyor. Liste filtresi, sırası ve satır dönüştürücüsü
 *   onunla aynı; dönüştürücü yalnız ortak saf fonksiyonların
 *   (opportunityCta, opportunityAmount, firsatDurumu, firsatRozetleri,
 *   deadlineLabel, tupMetni) ve ekranların okuduğu alanları taşıyor,
 *   adları web'deki camelCase adlarla aynı.
 * · Web hata olunca sade bir cümle fırlatıyor; mobilde "yüklenemedi" ile
 *   "bağlantı yok" ayrı ekran metni (hataTuru), bu yüzden ham ileti
 *   translateError'dan geçip fırlatılıyor (kayitli.ts ile aynı).
 */
import { deadlineLabel, firsatDurumu, opportunityAmount, istanbulBugun, translateError } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { logoAdresi, sonBasvuruEtiketi } from './ilan-bicimi';

export type Firsat = {
  id: string;
  slug: string;
  title: string;
  organizationName: string;
  /* Çizilebilir mutlak https adresi; yoksa ya da SVG ise null (baş harf yedeği). */
  organizationLogoUrl: string | null;
  opportunityType: string;
  shortDescription: string;
  description: string;
  eligibility: string;
  requiredDocuments: string[];
  educationLevels: string[];
  eligibleDepartments: string[];
  eligibleClassYears: string[];
  cities: string[];
  countries: string[];
  languageRequirements: string[];
  /* Kısıt damgaları: boş liste yalnız damga doluyken "şart yok" demek (burs-uygunluk). */
  citiesVerifiedAt?: string;
  minimumGpa?: number;
  academicYear?: string;
  ageMin?: number;
  ageMax?: number;
  incomeRequirement?: string;
  eventMode?: string;
  venueName?: string;
  sourceCheckedAt?: string;
  lastCheckedAt?: string;
  amountStatus?: string;
  amountVerifiedAt?: string;
  amountMin?: number;
  amountMax?: number;
  currency?: string;
  paymentPeriod?: string;
  amountPeriodLabel?: string;
  amountNote?: string;
  repayable?: boolean;
  applicationStartAt?: string;
  applicationDeadline?: string;
  startsAt?: string;
  applicationUrl?: string;
  sourceUrl: string;
  status: string;
  publishedAt?: string;
  /* Kaydın kurumun kaynağından doğrulandığı an; uygunluk metni yalnız doluyken gösteriliyor. */
  verifiedAt?: string;
};

/* Listenin (kart, süzgeç, sıralama) okuduğu sütunlar; uzun metinler yalnız ayrıntıda. */
export const LISTE_SECIMI =
  'id,slug,title,organization_name,organization_logo_url,opportunity_type,short_description,cities,countries,amount_status,amount_verified_at,amount_min,amount_max,currency,payment_period,amount_period_label,amount_note,repayable,application_start_at,application_deadline,application_url,source_url,event_mode,starts_at,status,published_at,verified_at';

export const FIRSAT_SECIMI = `${LISTE_SECIMI},description,eligibility,required_documents,education_levels,eligible_departments,eligible_class_years,language_requirements,cities_verified_at,minimum_gpa,academic_year,age_min,age_max,income_requirement,venue_name,source_checked_at,last_checked_at`;

const yoksa = <T>(d: T | null | undefined) => (d == null ? undefined : d);
const sayi = (d: unknown) => (d == null ? undefined : Number(d));
const metinler = (d: unknown) => (Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : []);

/* Ham PostgREST satırı; web'deki map ile aynı alan adları ve boş değer kuralı. */
export const firsata = (row: any): Firsat => ({
  id: row.id,
  slug: row.slug,
  title: row.title ?? '',
  organizationName: row.organization_name ?? '',
  organizationLogoUrl: logoAdresi(row.organization_logo_url),
  opportunityType: row.opportunity_type,
  shortDescription: row.short_description ?? '',
  description: row.description ?? '',
  eligibility: row.eligibility ?? '',
  requiredDocuments: metinler(row.required_documents),
  educationLevels: metinler(row.education_levels),
  eligibleDepartments: metinler(row.eligible_departments),
  eligibleClassYears: Array.isArray(row.eligible_class_years) ? row.eligible_class_years.map(String) : [],
  cities: metinler(row.cities),
  countries: metinler(row.countries),
  languageRequirements: metinler(row.language_requirements),
  citiesVerifiedAt: yoksa(row.cities_verified_at),
  minimumGpa: sayi(row.minimum_gpa),
  academicYear: yoksa(row.academic_year),
  ageMin: sayi(row.age_min),
  ageMax: sayi(row.age_max),
  incomeRequirement: yoksa(row.income_requirement),
  eventMode: yoksa(row.event_mode),
  venueName: yoksa(row.venue_name),
  sourceCheckedAt: yoksa(row.source_checked_at),
  lastCheckedAt: yoksa(row.last_checked_at),
  amountStatus: yoksa(row.amount_status),
  amountVerifiedAt: yoksa(row.amount_verified_at),
  amountMin: sayi(row.amount_min),
  amountMax: sayi(row.amount_max),
  currency: yoksa(row.currency),
  paymentPeriod: yoksa(row.payment_period),
  amountPeriodLabel: yoksa(row.amount_period_label),
  amountNote: yoksa(row.amount_note),
  repayable: row.repayable == null ? undefined : Boolean(row.repayable),
  applicationStartAt: yoksa(row.application_start_at),
  applicationDeadline: yoksa(row.application_deadline),
  startsAt: yoksa(row.starts_at),
  applicationUrl: yoksa(row.application_url),
  sourceUrl: row.source_url ?? '',
  status: row.status,
  publishedAt: yoksa(row.published_at),
  verifiedAt: yoksa(row.verified_at),
});

const hata = (mesaj: string) => new Error(translateError(mesaj));

/*
  Açık yayın: web'in fetchOpportunities süzgeci. Durum sütunu gece işini
  bekleyebildiği için son tarih ayrıca süzülüyor; gün Türkiye günü
  (istanbulBugun, web'in bugunTR'siyle aynı en-CA biçimi).
*/
const acikYayin = (bugun: string) => `application_deadline.is.null,application_deadline.gte.${bugun}`;

/** Fırsatlar listesi: web fetchOpportunities; `arsiv` ise fetchExpiredOpportunities (yeniden eskiye). */
export async function listeFirsatlari(arsiv = false, istemci = supabaseAl(), bugun = istanbulBugun()): Promise<Firsat[]> {
  const taban = istemci.from('opportunities').select(LISTE_SECIMI);
  const { data, error } = await (arsiv
    ? taban.eq('status', 'expired').order('application_deadline', { ascending: false, nullsFirst: false })
    : taban.eq('status', 'published').or(acikYayin(bugun)).order('application_deadline', { ascending: true, nullsFirst: false }));
  if (error) throw hata(error.message);
  return ((data ?? []) as unknown[]).map(firsata);
}

/*
  ANA SAYFA (25 Aralık 2026): web'in fetchOpportunities'i ile aynı süzgeç ve
  sıra, yalnız ana sayfanın okuduğu sütunlar. `description` banner kuralının
  (erasmusFirsatiMi) baktığı alan olduğu için burada.
*/
export async function acikFirsatlar(istemci = supabaseAl(), bugun = istanbulBugun()): Promise<Firsat[]> {
  const { data, error } = await istemci
    .from('opportunities')
    .select('id,slug,title,organization_name,opportunity_type,short_description,description,application_deadline,starts_at')
    .eq('status', 'published')
    .or(acikYayin(bugun))
    .order('application_deadline', { ascending: true, nullsFirst: false });
  if (error) throw hata(error.message);
  return ((data ?? []) as unknown[]).map(firsata);
}

/*
  BİRLEŞİK ARAMA (ana sayfa v3): açık yayındaki fırsatların yalnız aranan
  ve satırda çizilen alanları, tek istek. Süzme istemcide (birlesik-arama.ts):
  sunucudaki ilike Türkçe katlama yapmıyor ("ogrenci" "Öğrenci"yi
  bulmaz); web rehber aramasının sadelestir kuralı istemcide uygulanıyor.
  Süzgeç ve sıra kategori listesiyle aynı (açık yayın, son tarih artan).
*/
export type FirsatAramaSatiri = { id: string; title: string; organizationName: string; organizationLogoUrl: string | null };

export async function aramaIcinFirsatlar(istemci = supabaseAl(), bugun = istanbulBugun()): Promise<FirsatAramaSatiri[]> {
  const { data, error } = await istemci
    .from('opportunities')
    .select('id, title, organization_name, organization_logo_url')
    .eq('status', 'published')
    .or(acikYayin(bugun))
    .order('application_deadline', { ascending: true, nullsFirst: false });
  if (error) throw hata(error.message);
  return ((data ?? []) as any[]).map((r) => ({
    id: String(r.id ?? ''),
    title: r.title ?? '',
    organizationName: r.organization_name ?? '',
    organizationLogoUrl: logoAdresi(r.organization_logo_url),
  }));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Tek fırsat: yayında ya da süresi dolmuş (kaydedilenlerden ve eski
 * bağlantıdan açılabiliyor). Yoksa null. Web adresleri (rehber panosu,
 * paylaşılan bağlantı) slug taşıyor; ikisi de değilse sunucuya gitmeden
 * null: geçersiz uuid PostgREST'te "yüklenemedi" hatası olurdu, oysa doğru
 * cümle "bulunamadı".
 */
export async function firsatAyrintisi(id: string, istemci = supabaseAl()): Promise<Firsat | null> {
  const sutun = UUID.test(id) ? 'id' : SLUG.test(id) ? 'slug' : null;
  if (!sutun) return null;
  const { data, error } = await istemci
    .from('opportunities')
    .select(FIRSAT_SECIMI)
    .eq(sutun, id)
    .in('status', ['published', 'expired'])
    .maybeSingle();
  if (error) throw hata(error.message);
  return data ? firsata(data) : null;
}

export async function kayitliFirsatKimlikleri(kullaniciId: string, istemci = supabaseAl()): Promise<string[]> {
  const { data, error } = await istemci.from('saved_opportunities').select('opportunity_id').eq('user_id', kullaniciId);
  if (error) throw hata(error.message);
  return ((data ?? []) as { opportunity_id: string }[]).map((k) => k.opportunity_id);
}

/** Zaten kayıtlıysa (23505, birincil anahtar) başarı sayılır — web'le aynı. */
export async function firsatKaydet(kullaniciId: string, firsatId: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('saved_opportunities').insert({ user_id: kullaniciId, opportunity_id: firsatId });
  if (error && error.code !== '23505') throw hata(error.message);
}

export async function firsatKaydiniKaldir(kullaniciId: string, firsatId: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('saved_opportunities').delete().eq('user_id', kullaniciId).eq('opportunity_id', firsatId);
  if (error) throw hata(error.message);
}

/**
 * Kaydedilen fırsatlar, en son kaydedilen önce. Süresi dolanlar da
 * listede (status expired): ilanlardan farklı olarak web fırsat arşivini
 * okutuyor; ekran onları firsatDurumu ile "Kapandı" diye gösteriyor.
 * Taslak ya da arşivlenmiş kayıt RLS'te zaten okunmuyor.
 */
export async function kaydedilenFirsatlar(kullaniciId: string, istemci = supabaseAl()): Promise<Firsat[]> {
  const kayitlar = await istemci
    .from('saved_opportunities')
    .select('opportunity_id')
    .eq('user_id', kullaniciId)
    .order('created_at', { ascending: false });
  if (kayitlar.error) throw hata(kayitlar.error.message);
  const idler = ((kayitlar.data ?? []) as { opportunity_id: string }[]).map((k) => k.opportunity_id);
  if (idler.length === 0) return [];
  const firsatlar = await istemci.from('opportunities').select(LISTE_SECIMI).in('id', idler).in('status', ['published', 'expired']);
  if (firsatlar.error) throw hata(firsatlar.error.message);
  const sira = new Map(idler.map((id, i) => [id, i]));
  return ((firsatlar.data ?? []) as unknown[])
    .map(firsata)
    .sort((a, b) => (sira.get(a.id) ?? 0) - (sira.get(b.id) ?? 0));
}

/*
  KARTTAKİ SON BAŞVURU ROZETİ: durum firsatDurumu'ndan (sütun + son tarih;
  gece işi koşmadıysa da kapanmış kayıt "Kapandı"), cümle web'in
  deadlineLabel'ından ("Bugün son gün", "Son gün yarın", "12 gün kaldı").
  30 günden uzaksa deadlineLabel susuyor; o zaman ilan kartının
  "Son başvuru 20 Ara" biçimi. Tarih yoksa rozet yok: bilinmeyen takvim
  için bir şey uydurulmuyor.
*/
export function sonBasvuruRozeti(f: Firsat, simdi: Date = new Date()): { metin: string; yakin: boolean } | null {
  const durum = firsatDurumu(f.status, f.applicationDeadline ?? null, simdi);
  if (durum === 'expired') return { metin: 'Kapandı', yakin: false };
  if (!f.applicationDeadline) return null;
  const metin = deadlineLabel(f, simdi) ?? sonBasvuruEtiketi(f.applicationDeadline, simdi)?.metin ?? null;
  return metin ? { metin, yakin: durum === 'closing_soon' } : null;
}

/*
  TUTAR YALNIZ DOĞRULANMIŞSA (kullanıcı kararı, B6-2): opportunityAmount
  'kesin' durumunu yalnız amountVerifiedAt doluyken üretiyor. Öteki
  durumların cümleleri ("kurumca açıklanacak", "mali destek", "ücretsiz",
  "doğrulanamadı") damgasız da çıkabiliyor; mobilde hiçbiri yazılmıyor.
  Kart kısa satırı (kartSatiri), ayrıntı tam satırı (satir) alıyor.
*/
export function dogrulanmisTutar(f: Firsat, yer: 'kart' | 'ayrinti'): string | null {
  const tutar = opportunityAmount(f) as { durum: string | null; satir: string | null; kartSatiri: string | null };
  if (tutar.durum !== 'kesin') return null;
  return (yer === 'kart' ? tutar.kartSatiri : tutar.satir) || null;
}

/*
  UYGUNLUK AYNI KURAL: "Kimler başvurabilir" metni yalnız kayıt
  doğrulanmışsa (verified_at) ve metin doluysa. Yedek cümle yok; şart
  bilinmiyorsa bölüm hiç çizilmiyor.
*/
export function dogrulanmisUygunluk(f: Firsat): string | null {
  const metin = f.eligibility.trim();
  return metin && f.verifiedAt ? metin : null;
}
