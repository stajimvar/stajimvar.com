import { supabase } from '../supabase';
import type { InternshipListing } from '../../types';
import { LISTING_COLUMNS, toInternshipListing, type ListingRowWithCompany } from './mappers';
import { istanbulBugun } from '../istanbul-bugun.mjs';

/*
  MASAÜSTÜ ANA SAYFA VİTRİNİ — İKİ KÜÇÜK SORGU (17 Aralık 2026)

  "Yeni İlanlar" ve "Senin İçin" sekmeleri zaten inen katalog sayfasından
  seçiliyor. "Popüler" ve "Son Başvuru" ise kataloğun ilk sayfasında
  olmayabilecek ilanları istiyor; ikisi ayrı, sınırlı sorgu.

  Bu dosya `queries/index.ts`ten ayrı: aynı gün o dosyada başka bir
  dalın (masaüstü İlanlar) değişikliği açık.
*/

const SECIM = `
  ${LISTING_COLUMNS},
  companies ( name, slug, logo_url, cover_url, industry, size, location, description, rating )
`;

/**
 * En çok başvuru alan yayındaki ilanlar (herkese açık `applicants_count`).
 * Yalnız en az bir başvurusu olanlar: sıfırları "popüler" diye sıralamak
 * uydurma olurdu.
 */
export async function fetchPopulerIlanlar(adet = 4): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(SECIM)
    .eq('status', 'published')
    .gt('applicants_count', 0)
    .order('applicants_count', { ascending: false })
    .order('posted_at', { ascending: false, nullsFirst: false })
    .limit(adet);
  if (error || !data) return [];
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

/**
 * Son başvuru tarihi bugün ya da sonra olan ilanlar, en yakın önce.
 * Gün Europe/Istanbul'a göre: son gün Türkiye'de bitiyor.
 */
export async function fetchSonBasvuruIlanlari(adet = 4): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(SECIM)
    .eq('status', 'published')
    .gte('application_deadline', istanbulBugun())
    .order('application_deadline', { ascending: true })
    .limit(adet);
  if (error || !data) return [];
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

/**
 * "Senin için" kutusunun ilanları: kaydedilenler ve son başvurunun ilanı,
 * tek istekte. Hata FIRLATIYOR: boş dizi "kaydın yok" demek olurdu, oysa
 * kutu hatada Duyurular'a dönüyor.
 */
export async function fetchSeninIcinIlanlari(
  idler: string[],
): Promise<Array<{ id: string; title: string; status: string; sonTarih: string | null }>> {
  if (idler.length === 0) return [];
  const { data, error } = await supabase.from('listings').select('id, title, status, application_deadline').in('id', idler);
  if (error) throw error;
  return (data ?? []).map((s) => ({ id: s.id, title: s.title, status: s.status, sonTarih: s.application_deadline }));
}

/**
 * Verilen şirketlerden yönetici onaylı olanlar (`companies.verified`, herkese
 * açık sütun). Katalog RPC'si bu alanı taşımıyor; tek küçük sorgu, yalnız
 * kartta görünen şirketler için. `idler` verilmezse onaylıların tamamı
 * (liste parça parça gelirken tek istek yetsin). Hata olursa tik çizilmiyor.
 */
export async function fetchOnayliSirketler(idler?: string[]): Promise<Set<string>> {
  if (idler?.length === 0) return new Set();
  const sorgu = supabase.from('companies').select('id').eq('verified', true);
  const { data, error } = await (idler ? sorgu.in('id', idler) : sorgu);
  if (error || !data) return new Set();
  return new Set((data as Array<{ id: string }>).map((s) => s.id));
}

/**
 * Aynı işaret, ilan kimliğinden: şehir ve bölüm sayfalarının sorgusu (ön
 * renderla ortak) şirket kimliğini taşımıyor. Şirket ADIYLA eşlenmiyor, aynı
 * adlı iki şirket karışmasın. Liste başına tek istek; hata olursa işaret yok.
 */
export async function fetchOnayliIlanlar(ilanIdleri: readonly string[]): Promise<Set<string>> {
  if (ilanIdleri.length === 0) return new Set();
  const { data, error } = await supabase
    .from('listings')
    .select('id, companies!inner ( verified )')
    .eq('companies.verified', true)
    .in('id', [...ilanIdleri]);
  if (error || !data) return new Set();
  return new Set((data as unknown as Array<{ id: string }>).map((s) => s.id));
}

/**
 * KULÜP SAYFASI "SEKTÖR FIRSATLARI" (21 Aralık 2026): kulübün sektörüne
 * bağlı (`alan_idleri`) yayındaki en yeni ilanlar. Uydurma ilan yok;
 * sektörde ilan yoksa boş liste ve kart çizilmiyor.
 */
export async function fetchSektorIlanlari(sektorId: string, adet = 3): Promise<InternshipListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(SECIM)
    .eq('status', 'published')
    .contains('alan_idleri', [sektorId])
    .order('posted_at', { ascending: false, nullsFirst: false })
    .limit(adet);
  if (error || !data) return [];
  return (data as unknown as ListingRowWithCompany[]).map(toInternshipListing);
}

/** Profildeki "Sana uygun ilanlar" satırı: kutunun yazdığı, bağlantının ve sıranın kullandığı alanlar. */
export type UygunIlan = Pick<InternshipListing, 'id' | 'title' | 'companyName' | 'companyLogo' | 'applicationDeadline' | 'city' | 'il'>;

const uygunIlanBellegi = new Map<string, Promise<UygunIlan[]>>();

/**
 * Öğrencinin sektöründeki yayındaki, süresi geçmemiş ilanlar; son başvurusu
 * yakın olan önce. İki sorgu, birbirini dışlıyor ve toplam en çok 12 satır:
 * tek sorguda şehirdeki ilan, tarihi daha yakın 12 ilanın arkasında kalırdı.
 *
 * Uzun metin çekilmiyor ve aynı sekmede bir kez soruluyor (aktarım kotası).
 * Hata belleğe yazılmıyor; kutu o açılışta katalogla yetiniyor.
 */
export function uygunSektorIlanlari(sektorId: string, iller: readonly string[]): Promise<UygunIlan[]> {
  const anahtar = [sektorId, ...iller].join('|');
  const eski = uygunIlanBellegi.get(anahtar);
  if (eski) return eski;
  const temel = () =>
    supabase
      .from('listings')
      .select('id, title, city, il, application_deadline, companies ( name, logo_url )')
      .eq('status', 'published')
      .contains('alan_idleri', [sektorId])
      .or(`application_deadline.is.null,application_deadline.gte.${istanbulBugun()}`)
      .order('application_deadline', { ascending: true, nullsFirst: false })
      .order('posted_at', { ascending: false, nullsFirst: false });
  /* İl adları sabit 81'lik listeden (`ogrenciIlleri`); kullanıcı metni sorguya girmiyor. */
  const sorgular = iller.length
    ? [temel().in('il', [...iller]).limit(6), temel().or(`il.is.null,il.not.in.(${iller.join(',')})`).limit(6)]
    : [temel().limit(12)];
  const soz = Promise.all(sorgular).then((yanitlar) =>
    yanitlar.flatMap(({ data, error }) => {
      if (error) throw error;
      return (data as unknown as Array<{
        id: string;
        title: string;
        city: string | null;
        il: string | null;
        application_deadline: string | null;
        companies: { name: string; logo_url: string | null } | null;
      }>).map((s) => ({
        id: s.id,
        title: s.title,
        city: s.city ?? '',
        il: s.il ?? undefined,
        applicationDeadline: s.application_deadline ?? '',
        companyName: s.companies?.name ?? 'Bilinmeyen Şirket',
        companyLogo: s.companies?.logo_url ?? '',
      }));
    }),
  );
  uygunIlanBellegi.set(anahtar, soz);
  soz.catch(() => uygunIlanBellegi.delete(anahtar));
  return soz;
}
