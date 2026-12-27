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
