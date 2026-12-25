/**
 * BAŞVURULARIM (mobil B4-5) — web'le aynı applications tablosu.
 *
 * · Okuma: yalnız kendi başvuruları (RLS: student_id = auth.uid()); satırlar
 *   web'in toApplicationRecord'u ile çevrilir, en yeni önce (web'le aynı sıra).
 * · İlan başlığı ve şirket ayrı okunur; yayından kalkmış ilan okunamaz
 *   (RLS), o başvuruda ilan bilgisi boş kalır, uydurulmaz.
 * · Geri çekme: yalnız status = 'withdrawn' (RLS'in izin verdiği tek değer);
 *   hangi durumda gösterileceği web'in ogrenciGeriCekebilir kuralı.
 */
import { toApplicationRecord, translateError } from '../ortak/ortak';
import { logoAdresi } from './ilan-bicimi';
import { supabaseAl } from './istemci';

export type Basvuru = {
  id: string;
  ilanId: string;
  durum: string;
  basvuruAni: string | null;
  /** 'internal' ise başvuru şirkete StajımVar üzerinden ulaştı; ötekiler yalnız takip kaydı. */
  yontem: string | null;
  goruntulenme: string | null;
  gorusmeYaniti: string | null;
  ilan: { baslik: string; sirket: string; logo: string | null } | null;
};

const hata = (mesaj: string) => new Error(translateError(mesaj));

export async function basvurulariOku(kullaniciId: string, istemci = supabaseAl()): Promise<Basvuru[]> {
  const sonuc = await istemci.from('applications').select('*').eq('student_id', kullaniciId).order('applied_at', { ascending: false });
  if (sonuc.error) throw hata(sonuc.error.message);
  const kayitlar = (sonuc.data ?? []).map((satir) => toApplicationRecord(satir as Parameters<typeof toApplicationRecord>[0]));
  if (kayitlar.length === 0) return [];
  const ilanlar = await istemci
    .from('listings')
    .select('id, title, companies ( name, logo_url )')
    .in('id', [...new Set(kayitlar.map((k) => k.listingId))]);
  const bilgi = new Map<string, Basvuru['ilan']>();
  for (const l of (ilanlar.data ?? []) as Array<{ id: string; title?: string; companies?: { name?: string; logo_url?: string } | null }>) {
    bilgi.set(l.id, { baslik: l.title ?? '', sirket: l.companies?.name ?? '', logo: logoAdresi(l.companies?.logo_url) });
  }
  return kayitlar.map((k) => ({
    id: String(k.id),
    ilanId: String(k.listingId),
    durum: String(k.status),
    basvuruAni: k.appliedAt ?? null,
    yontem: k.applicationMethod ?? null,
    goruntulenme: k.ilkGoruntulenmeAt ?? null,
    gorusmeYaniti: k.interviewResponse ?? null,
    ilan: bilgi.get(String(k.listingId)) ?? null,
  }));
}

/*
  "BAŞVURULDU" ETİKETİ: kural web'in basvurulduMu'su (geri çekilen ve dış
  ilandaki takip notu sayılmıyor); burada yalnız onun okuduğu üç alan.
  İlan başlıkları gerekmediği için basvurulariOku'nun ikinci sorgusu yok.
*/
export type BasvuruKaydi = { listingId: string; studentId: string; status: string };

export async function basvuruKayitlari(kullaniciId: string, istemci = supabaseAl()): Promise<BasvuruKaydi[]> {
  const { data, error } = await istemci.from('applications').select('listing_id, student_id, status').eq('student_id', kullaniciId);
  if (error) throw hata(error.message);
  return ((data ?? []) as Array<{ listing_id: string; student_id: string; status: string }>).map((b) => ({
    listingId: b.listing_id,
    studentId: b.student_id,
    status: b.status,
  }));
}

export async function basvuruyuGeriCek(basvuruId: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('applications').update({ status: 'withdrawn' }).eq('id', basvuruId);
  if (error) throw hata(error.message);
}

/** Web ApplicationsTrackerView sekmeleri; aynı süzme kuralı (yanıtlanmış teklif de Teklifler'de). */
export const BASVURU_SEKMELERI = [
  { id: 'tumu', etiket: 'Tümü', durumlar: null },
  { id: 'inceleme', etiket: 'İncelenenler', durumlar: ['under_review', 'submitted'] },
  { id: 'mulakat', etiket: 'Mülakatlar', durumlar: ['interview_scheduled', 'technical_assessment'] },
  { id: 'teklif', etiket: 'Teklifler', durumlar: ['offer_extended', 'offer_accepted', 'offer_declined'] },
] as const;
export type BasvuruSekmesi = (typeof BASVURU_SEKMELERI)[number]['id'];

export function sekmedekiler(basvurular: Basvuru[], sekme: BasvuruSekmesi): Basvuru[] {
  const durumlar: readonly string[] | null = BASVURU_SEKMELERI.find((x) => x.id === sekme)?.durumlar ?? null;
  return durumlar ? basvurular.filter((b) => durumlar.includes(b.durum)) : basvurular;
}
