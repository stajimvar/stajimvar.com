/**
 * MESLEKİ ALANLAR — topluluk arayüzünün veri katmanı (20270226010000, Faz A)
 *
 * 45 mesleki alan, 84 iki yönlü ilişki ve 656 bölüm eşleşmesi herkese
 * açık okunuyor (göçteki "okunur" politikaları). Öğrencinin alanı
 * bölümünden türüyor: `social_profiles.department_id` →
 * `bolum_mesleki_alanlari` → `mesleki_alanlar`. 24 ilan alanına
 * (`sectors`) burada hiç dokunulmuyor.
 *
 * KİŞİLER RLS'TEN: üye listeleri `social_profiles` okumasından geliyor;
 * kim görünürse (yayında, engelsiz) o sayılıyor. Sayılar "görebildiğin
 * üyeler" — sunucunun görünmez saydığı kişi sayıya da girmiyor.
 *
 * BAĞLANTI ÖNERİSİ YALNIZ İSTEK ATILABİLENLER: her aday sunucudaki
 * `baglanti_engeli` kuralına soruluyor ve yalnız "yok" dönenler
 * öneriliyor. Bağlantı kuralı bugün eski alanlara bakıyor (Faz B'de
 * değişecek); istek atılamayacak birini önermek kullanıcıya kapalı bir
 * kapı göstermek olurdu.
 */

import { supabase } from '../supabase';
import { bellektenSil } from '../oturum-bellegi.mjs';
import { baglantiEngeli, type SosyalAramaSonucu } from './sosyal';
import { gruplaSec } from '../oneri-secimi.mjs';

interface Istemci {
  from: (tablo: string) => any;
}
const db = supabase as unknown as Istemci;

export const UST_KATEGORI_ADI: Record<string, string> = {
  teknoloji: 'Teknoloji ve Veri',
  muhendislik: 'Mühendislik ve Üretim',
  yapi: 'Yapı, Mimarlık ve Mekân',
  yaratici: 'Tasarım, Sanat ve Medya',
  is: 'İş, Finans ve Ticaret',
  saglik: 'Sağlık ve Yaşam Bilimleri',
  tarim: 'Tarım, Gıda ve Çevre',
  sosyal: 'Hukuk, Kamu ve Sosyal Bilimler',
  egitim: 'Eğitim, Dil ve Temel Bilimler',
  hizmet: 'Turizm, Hizmet ve Spor',
};

export interface MeslekiAlan {
  id: string;
  slug: string;
  ad: string;
  ustKategori: string;
  ustKategoriAdi: string;
  kapsam: string | null;
}

export interface IliskiliAlan extends MeslekiAlan {
  /** Göçteki ilişki gerekçesi (iki yönlü, tek kayıt). */
  gerekce: string;
}

export interface AlanUyesi extends SosyalAramaSonucu {
  profilId: string;
}

function alanCevir(s: any): MeslekiAlan {
  return {
    id: s.id,
    slug: s.slug,
    ad: s.ad,
    ustKategori: s.ust_kategori,
    ustKategoriAdi: UST_KATEGORI_ADI[s.ust_kategori] ?? s.ust_kategori,
    kapsam: s.kapsam ?? null,
  };
}

/** Bölümün mesleki alanı. Bölüm yoksa ya da eşleşmesi bekliyorsa `null`. */
export async function bolumunMeslekiAlani(bolumId: string | null): Promise<MeslekiAlan | null> {
  if (!bolumId) return null;
  const { data, error } = await db
    .from('bolum_mesleki_alanlari')
    .select('mesleki_alanlar(id, slug, ad, ust_kategori, kapsam)')
    .eq('department_id', bolumId)
    .maybeSingle();
  if (error) throw new Error('Mesleki alan alınamadı');
  const alan = data?.mesleki_alanlar;
  return alan ? alanCevir(alan) : null;
}

/** Bir alanla ilişkili alanlar (84 ilişkiden), ada göre sıralı. */
export async function iliskiliAlanlar(alanId: string): Promise<IliskiliAlan[]> {
  const { data, error } = await db
    .from('mesleki_alan_iliskileri')
    .select('alan_a, alan_b, gerekce')
    .or(`alan_a.eq.${alanId},alan_b.eq.${alanId}`);
  if (error) throw new Error('İlişkili alanlar alınamadı');
  const satirlar = (data ?? []) as { alan_a: string; alan_b: string; gerekce: string }[];
  const gerekce = new Map(satirlar.map((s) => [s.alan_a === alanId ? s.alan_b : s.alan_a, s.gerekce]));
  if (gerekce.size === 0) return [];
  const { data: alanlar, error: e2 } = await db
    .from('mesleki_alanlar')
    .select('id, slug, ad, ust_kategori, kapsam')
    .in('id', [...gerekce.keys()])
    .eq('aktif', true);
  if (e2) throw new Error('İlişkili alanlar alınamadı');
  return ((alanlar ?? []) as any[])
    .map((a) => ({ ...alanCevir(a), gerekce: gerekce.get(a.id) ?? '' }))
    .sort((x, y) => x.ad.localeCompare(y.ad, 'tr'));
}

/**
 * Alanların yayındaki öğrenci üyeleri (görebildiğin kadarı).
 * Dönüş: alan kimliği → üyeler. Resmî hesaplar ve şirket sayfaları dışarıda.
 */
export async function alanUyeleri(alanIdleri: string[]): Promise<Map<string, AlanUyesi[]>> {
  const sonuc = new Map<string, AlanUyesi[]>(alanIdleri.map((id) => [id, []]));
  if (alanIdleri.length === 0) return sonuc;
  const { data: eslesme, error } = await db
    .from('bolum_mesleki_alanlari')
    .select('department_id, alan_id')
    .in('alan_id', alanIdleri);
  if (error) throw new Error('Alan üyeleri alınamadı');
  const bolumAlani = new Map<string, string>(((eslesme ?? []) as any[]).map((s) => [s.department_id, s.alan_id]));
  if (bolumAlani.size === 0) return sonuc;
  const { data: kisiler, error: e2 } = await db
    .from('social_profiles')
    .select('profile_id, username, gorunen_ad, avatar_path, bolum_etiketi, sehir, resmi_mi, department_id')
    .in('department_id', [...bolumAlani.keys()])
    .eq('yayinda_mi', true)
    .eq('resmi_mi', false)
    .is('sirket_id', null)
    .not('username', 'is', null);
  if (e2) throw new Error('Alan üyeleri alınamadı');
  for (const k of (kisiler ?? []) as any[]) {
    const alan = bolumAlani.get(k.department_id);
    if (!alan) continue;
    sonuc.get(alan)?.push({
      profilId: k.profile_id,
      kullaniciAdi: String(k.username),
      gorunenAd: k.gorunen_ad ?? null,
      avatarYolu: k.avatar_path ?? null,
      bolumEtiketi: k.bolum_etiketi ?? null,
      sehir: k.sehir ?? null,
      resmiMi: false,
    });
  }
  return sonuc;
}

/**
 * Alan üyelerinin GÖREBİLDİĞİN yayındaki paylaşım sayısı: toplam ve son 30 gün.
 * Sayıyı sunucu veriyor (`count: exact`, RLS'ten geçerek); istemci saymıyor.
 */
export async function alanPaylasimSayilari(uyeIdleri: string[]): Promise<{ toplam: number; son30: number }> {
  if (uyeIdleri.length === 0) return { toplam: 0, son30: 0 };
  const sorgu = () =>
    db
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .in('author_id', uyeIdleri)
      .eq('durum', 'hazir')
      /* Ortak kulüpteki yazılar alan sayısına girmiyor: alan ekranında görünmüyorlar. */
      .neq('kitle', 'kulup')
      .is('archived_at', null);
  const otuzGunOnce = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [t, s] = await Promise.all([sorgu(), sorgu().gte('created_at', otuzGunOnce)]);
  if (t.error || s.error) throw new Error('Paylaşım sayısı alınamadı');
  return { toplam: t.count ?? 0, son30: s.count ?? 0 };
}

/**
 * Bağlantı önerileri: hariç tutulanlar (kendin, bağlantıların, bekleyen
 * isteklerin) çıkarılıyor, kalanlar sunucunun bağlantı kuralına
 * soruluyor ve yalnız istek atılabilenler dönüyor. En çok `adet` kişi.
 */
export async function istekAtilabilenler(
  adaylar: AlanUyesi[],
  haric: Set<string>,
  adet = 5,
): Promise<AlanUyesi[]> {
  /* Adı doldurulmamış (yarım bırakılmış deneme) profiller önerilmiyor. */
  const sorulacak = adaylar.filter((k) => !haric.has(k.profilId) && Boolean(k.gorunenAd));
  /* Kural sorulamadıysa öneri yapılmıyor; kapalı bir kapı gösterilmiyor. */
  return gruplaSec(sorulacak, async (k) => (await baglantiEngeli(k.profilId)) === 'yok', adet);
}

/* ====================================================================== */
/*  FAZ B-2 — ALAN SEÇİMİ (20270228010000)                                 */
/* ====================================================================== */

interface RpcIstemci {
  rpc: (ad: string, argumanlar: Record<string, unknown>) => any;
}
const rpcDb = supabase as unknown as RpcIstemci;

export type AlanKaynagi = 'bolum' | 'secim';

/**
 * Profilin mesleki alanı ve nereden geldiği. Bölüm eşleşmesi varsa alan
 * bölümden; yoksa (ortak program) öğrencinin seçtiği alan. Hiçbiri yoksa null.
 */
export async function profilinMeslekiAlani(
  profilId: string,
  bolumId: string | null,
): Promise<{ alan: MeslekiAlan; kaynak: AlanKaynagi } | null> {
  const bolumden = await bolumunMeslekiAlani(bolumId);
  if (bolumden) return { alan: bolumden, kaynak: 'bolum' };
  if (!bolumId) return null;
  const { data, error } = await db
    .from('social_profiles')
    .select('mesleki_alanlar!social_profiles_hedef_mesleki_alan_id_fkey(id, slug, ad, ust_kategori, kapsam)')
    .eq('profile_id', profilId)
    .maybeSingle();
  if (error) throw new Error('Mesleki alan alınamadı');
  const alan = data?.mesleki_alanlar;
  return alan ? { alan: alanCevir(alan), kaynak: 'secim' } : null;
}

/** 45 alan, üst kategori ve ada göre sıralı (seçim listesi). */
export async function tumMeslekiAlanlar(): Promise<MeslekiAlan[]> {
  const { data, error } = await db
    .from('mesleki_alanlar')
    .select('id, slug, ad, ust_kategori, kapsam')
    .eq('aktif', true)
    .order('sira', { ascending: true });
  if (error) throw new Error('Mesleki alanlar alınamadı');
  return ((data ?? []) as any[]).map(alanCevir);
}

/** Bölüm seçilirken önizleme: bölümün mesleki alanı ya da null (ortak program). */
export async function bolumAlanOnizlemesi(bolumId: string): Promise<MeslekiAlan | null> {
  return bolumunMeslekiAlani(bolumId);
}

/** Sunucu kodu (detail) → kullanıcı cümlesi. Tanınmayan kod genel cümleye düşer. */
function secimHatasi(error: { message?: string; details?: string; detail?: string }): Error {
  const kod = String(error?.details ?? error?.detail ?? '');
  if (kod.startsWith('bekleme:')) {
    const [y, a, g] = kod.slice('bekleme:'.length).split('-');
    return new Error(`Mesleki alanını 30 günde bir değiştirebilirsin. Bir sonraki değişiklik ${g}.${a}.${y} tarihinden sonra.`);
  }
  const cumle: Record<string, string> = {
    'bolum-kilitli': 'Bölümün zaten seçili. Değişiklik için bize yaz; yönetici gerekçeyle düzeltir.',
    'bolum-bulunamadi': 'Bu bölüm katalogda bulunamadı.',
    'once-bolum': 'Önce bölümünü seç.',
    'alan-bolumden': 'Mesleki alanın bölümünden belirleniyor.',
    'alan-bulunamadi': 'Bu mesleki alan bulunamadı.',
    'ogrenci-degil': 'Bu seçim yalnız öğrenci profilinde yapılabilir.',
    'oturum-yok': 'Oturumun kapanmış görünüyor. Yeniden giriş yap.',
  };
  return new Error(cumle[kod] ?? 'Kaydedilemedi. Bağlantını kontrol edip yeniden dene.');
}

/** Bölümsüz öğrenci bölümünü seçer (bir kez). Dönen: bölümün alan kodu ya da null. */
export async function sosyalBolumSec(bolumSlug: string): Promise<string | null> {
  const { data, error } = await rpcDb.rpc('sosyal_bolum_sec', { p_bolum_slug: bolumSlug });
  if (error) throw secimHatasi(error);
  bellektenSil();
  return (data as string | null) ?? null;
}

/** Ortak program öğrencisi alan seçer; ilk seçim beklemesiz, sonra 30 günde bir. */
export async function meslekiAlanSec(alanSlug: string): Promise<string> {
  const { data, error } = await rpcDb.rpc('mesleki_alan_sec', { p_alan_slug: alanSlug });
  if (error) throw secimHatasi(error);
  bellektenSil();
  return String(data);
}
