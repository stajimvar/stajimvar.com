/**
 * ŞİRKET SİTESİNDEN BAŞVURU TAKİBİ (mobil B4-4a) — web'le aynı tablo:
 * application_tracking (web: queries · basvurdumIsaretle / fetchBasvuruTakibi).
 *
 * · "Başvurduğumu işaretle" öğrencinin kendi takip kaydı: şirkete hiçbir
 *   şey gönderilmez, applications'a yazılmaz. Satıra ilan adı ve şirket
 *   adı da yazılır (ilan sonradan kalksa bile kayıt okunur kalsın).
 * · Mükerrer işaret (23505, tekil dizin) hata değildir.
 * · RLS: öğrenci yalnız kendi satırlarını okur/ekler; şirketler göremez.
 * · Listede yalnız gerçek bir başvuruya bağlı OLMAYAN kayıtlar (şirket
 *   sitesi işaretleri) okunur; StajımVar başvurularının otomatik takip
 *   kayıtları (tetikleyici) zaten applications'tan gösteriliyor.
 */
import { translateError } from '../ortak/ortak';
import { supabaseAl } from './istemci';

/* Web'deki kişisel takip etiketleri (KisiselTakipListesi). */
export const KISISEL_DURUM: Record<string, string> = {
  basvurdum: 'Başvurdum',
  bekliyorum: 'Bekliyorum',
  gorusme: 'Görüşme',
  teklif: 'Teklif',
  olumsuz: 'Olumsuz',
  vazgectim: 'Vazgeçtim',
};

export type Takip = { id: string; ilanId: string | null; baslik: string; sirket: string; durum: string; tarih: string | null };

const hata = (mesaj: string) => new Error(translateError(mesaj));

export async function basvurdumIsaretle(
  kullaniciId: string,
  ilan: { id: string; title: string; companyName?: string },
  istemci = supabaseAl(),
): Promise<void> {
  const { error } = await istemci.from('application_tracking').insert({
    student_id: kullaniciId,
    listing_id: ilan.id,
    listing_title: ilan.title,
    company_name: ilan.companyName || null,
    channel: 'external',
    personal_status: 'basvurdum',
  });
  if (error && error.code !== '23505') throw hata(error.message);
}

/** Bu ilan için şirket sitesi işareti var mı? */
export async function isaretliMi(ilanId: string, istemci = supabaseAl()): Promise<boolean> {
  const { data, error } = await istemci
    .from('application_tracking')
    .select('id')
    .eq('listing_id', ilanId)
    .is('application_id', null)
    .maybeSingle();
  if (error) throw hata(error.message);
  return Boolean(data);
}

/** Şirket sitesinde "başvurdum" işaretleri, en yeni önce. */
export async function sirketSitesiTakipleri(istemci = supabaseAl()): Promise<Takip[]> {
  const { data, error } = await istemci
    .from('application_tracking')
    .select('id, listing_id, listing_title, company_name, personal_status, applied_at')
    .is('application_id', null)
    .order('applied_at', { ascending: false });
  if (error) throw hata(error.message);
  return (data ?? []).map((r) => ({
    id: String(r.id),
    ilanId: r.listing_id ?? null,
    baslik: r.listing_title ?? '(ilan adı yok)',
    sirket: r.company_name ?? '',
    durum: String(r.personal_status),
    tarih: r.applied_at ?? null,
  }));
}
