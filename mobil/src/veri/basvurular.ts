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
