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
 *   deadlineLabel, firsatSirala) ve ekranların okuduğu alanları taşıyor,
 *   adları web'deki camelCase adlarla aynı.
 * · Web hata olunca sade bir cümle fırlatıyor; mobilde "yüklenemedi" ile
 *   "bağlantı yok" ayrı ekran metni (hataTuru), bu yüzden ham ileti
 *   translateError'dan geçip fırlatılıyor (kayitli.ts ile aynı).
 */
import { deadlineLabel, firsatDurumu, firsatSirala, opportunityAmount, istanbulBugun, mobilKategoriTurleri, translateError } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { logoAdresi, sonBasvuruEtiketi } from './ilan-bicimi';

/*
  KATEGORİLER — mobilKategoriTurleri'nden (src/lib/firsat-kategori.mjs,
  11 Aralık 2026 kullanıcı kararı). Tek fark: "Burslar ve KYK" mobilde iki
  kart; KYK ayrı, kalan burs türleri "Diğer Burslar". Yeni tür ya da
  kategori burada uydurulmuyor; etkinlik türleri (kariyer günü/fuarı)
  ortak haritada zaten kategorisiz.
*/
export const FIRSAT_KATEGORILERI = [
  { kimlik: 'kyk', etiket: 'KYK', ikon: 'school-outline', turler: ['kyk'] },
  {
    kimlik: 'diger-burslar',
    etiket: 'Diğer Burslar',
    ikon: 'layers-outline',
    turler: mobilKategoriTurleri('burslar-kyk').filter((t: string) => t !== 'kyk'),
  },
  { kimlik: 'destek-genclik', etiket: 'Destekler ve Gençlik', ikon: 'people-outline', turler: mobilKategoriTurleri('destek-genclik') },
  { kimlik: 'yurt-disi', etiket: 'Yurt Dışı', ikon: 'airplane-outline', turler: mobilKategoriTurleri('yurt-disi') },
  { kimlik: 'yarismalar', etiket: 'Yarışmalar', ikon: 'trophy-outline', turler: mobilKategoriTurleri('yarismalar') },
] as const;

export type FirsatKategorisi = (typeof FIRSAT_KATEGORILERI)[number]['kimlik'];
export type FirsatSayilari = Record<FirsatKategorisi, number>;

/*
  BURSLAR EKRANININ İKİ PARÇASI (ana sayfa v2, kullanıcı kararı 14 Aralık
  2026): "Burslar | Diğer Fırsatlar". Kategori yeni değil, yalnız
  gruplanıyor; her kategori tam bir parçada. Yurt Dışı "Burslar"da:
  kullanıcı kararı; türü 'international' (değişim ve yurt dışı programları
  dahil). Destek/gençlik programları ile yarışmalar burs değil.
*/
export const BURS_SEKMELERI = [
  { kimlik: 'burslar', etiket: 'Burslar', kategoriler: ['kyk', 'diger-burslar', 'yurt-disi'] },
  { kimlik: 'diger', etiket: 'Diğer Fırsatlar', kategoriler: ['destek-genclik', 'yarismalar'] },
] as const satisfies ReadonlyArray<{ kimlik: string; etiket: string; kategoriler: readonly FirsatKategorisi[] }>;

export type BursSekmesi = (typeof BURS_SEKMELERI)[number]['kimlik'];

/** Parçanın kategorileri, FIRSAT_KATEGORILERI sırasıyla. */
export function sekmeKategorileri(sekme: BursSekmesi) {
  const kimlikler: readonly string[] = BURS_SEKMELERI.find((t) => t.kimlik === sekme)?.kategoriler ?? [];
  return FIRSAT_KATEGORILERI.filter((k) => kimlikler.includes(k.kimlik));
}

export function kategoriBul(kimlik: unknown) {
  return FIRSAT_KATEGORILERI.find((k) => k.kimlik === kimlik) ?? null;
}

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
  /* Yalnız ana sayfa takviminde okunuyor (kariyer etkinliğinin başlangıcı). */
  startsAt?: string;
  applicationUrl?: string;
  sourceUrl: string;
  status: string;
  publishedAt?: string;
  /* Kaydın kurumun kaynağından doğrulandığı an; uygunluk metni yalnız doluyken gösteriliyor. */
  verifiedAt?: string;
};

export const FIRSAT_SECIMI =
  'id,slug,title,organization_name,organization_logo_url,opportunity_type,short_description,description,eligibility,required_documents,amount_status,amount_verified_at,amount_min,amount_max,currency,payment_period,amount_period_label,amount_note,repayable,application_start_at,application_deadline,application_url,source_url,status,published_at,verified_at';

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

/** Açık yayındaki fırsatların kategori sayıları; tanınmayan tür sayılmaz. */
export async function firsatSayilari(istemci = supabaseAl(), bugun = istanbulBugun()): Promise<FirsatSayilari> {
  const { data, error } = await istemci
    .from('opportunities')
    .select('id, opportunity_type')
    .eq('status', 'published')
    .or(acikYayin(bugun));
  if (error) throw hata(error.message);
  const sayilar = Object.fromEntries(FIRSAT_KATEGORILERI.map((k) => [k.kimlik, 0])) as FirsatSayilari;
  for (const satir of (data ?? []) as { opportunity_type: string }[]) {
    const kategori = FIRSAT_KATEGORILERI.find((k) => (k.turler as readonly string[]).includes(satir.opportunity_type));
    if (kategori) sayilar[kategori.kimlik] += 1;
  }
  return sayilar;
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

/** Kategorinin açık fırsatları, web'in varsayılan liste sırasıyla (kişiselleştirme yok). */
export async function kategoriFirsatlari(kategori: FirsatKategorisi, istemci = supabaseAl(), bugun = istanbulBugun()): Promise<Firsat[]> {
  const turler = kategoriBul(kategori)?.turler ?? [];
  const { data, error } = await istemci
    .from('opportunities')
    .select(FIRSAT_SECIMI)
    .eq('status', 'published')
    .in('opportunity_type', [...turler])
    .or(acikYayin(bugun))
    .order('application_deadline', { ascending: true, nullsFirst: false });
  if (error) throw hata(error.message);
  /* OpportunitiesPage: firsatSirala(liste, { ogrenci: null, mod: '' }) — profil yokken web'in sırası. */
  return firsatSirala(((data ?? []) as unknown[]).map(firsata), { ogrenci: null, mod: '' }) as Firsat[];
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

/**
 * Tek fırsat: yayında ya da süresi dolmuş (kaydedilenlerden ve eski
 * bağlantıdan açılabiliyor). Yoksa null. Kimlik uuid değilse sunucuya
 * gitmeden null: geçersiz uuid PostgREST'te "yüklenemedi" hatası olurdu,
 * oysa doğru cümle "bulunamadı".
 */
export async function firsatAyrintisi(id: string, istemci = supabaseAl()): Promise<Firsat | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await istemci
    .from('opportunities')
    .select(FIRSAT_SECIMI)
    .eq('id', id)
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
  const firsatlar = await istemci.from('opportunities').select(FIRSAT_SECIMI).in('id', idler).in('status', ['published', 'expired']);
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
