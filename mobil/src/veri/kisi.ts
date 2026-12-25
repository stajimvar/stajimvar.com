/**
 * BAŞKASININ PROFİLİ (mobil; bu dosya yalnız okur) — web'in SosyalProfilSayfasi
 * ziyaretçi yolunun ince kopyası.
 *
 * YENİ TABLO, RPC YA DA POLİTİKA YOK:
 * · Profil: `social_profiles`, web'in sosyalProfilKimligiGetir +
 *   sosyalProfiliGetir'i. Web iki adımda (ad → kimlik → satır) okuyor;
 *   ikisi de aynı RLS'e (`sosyal_gorunur`: yayında + engel yok) takıldığı
 *   için burada tek sorgu, aynı süzgeç (`username` = normalleştirilmiş ad).
 *   Görünmeyen, engelli ya da olmayan profil SIFIR SATIR döndürür ve üçü
 *   aynı cümleye çıkar: "böyle bir ad var mı" sorusu cevaplanmaz (web).
 * · Okul: `sosyal_okullari` RPC'si (20261106010000) — `student_profiles`
 *   başkasına kapalı kalıyor; bu RPC yalnız okul adını, profilin kendi
 *   kapısından geçirerek veriyor. Hata profili düşürmez, okul yazılmaz.
 * · Sayaçlar ve ızgara: profil-ozeti.ts (aynı RPC, aynı `posts` okuması).
 *
 * SÜTUNLAR YALNIZ EKRANIN ÇİZDİKLERİ: kişinin kendi yazdığı serbest
 * `bolum_etiketi` okunmuyor (web onu sistem bölümünden ayrı, ikincil
 * çiziyor; burada yer yok, taklit riski olan satırı hiç almamak daha az
 * yanlış). `yayinda_mi`, `sector_id` gibi sahibe ait ayarlar da yok.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { kullaniciAdiNormalize, ogrenciKimligiGorunurMu } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { hataTuru } from './katalog';
import { kurucuRozetleri } from './profil-ozeti';
import { genelHata, SosyalHata, topluluklariGetir } from './topluluk';

/** Görünmeyen, engelli ya da olmayan profilin TEK cümlesi (üçü bilerek ayırt edilmiyor). */
export const GORUNTULENEMIYOR = 'Bu profil görüntülenemiyor.';

export interface KisiProfili {
  profilId: string;
  kullaniciAdi: string;
  /** Görünen ad; yoksa ekran @kullanıcı adını yazar (web yazarAdi kuralı). */
  gorunenAd: string | null;
  /** Herkese açık sosyal biyografi; yoksa Hakkında bölümü hiç çizilmez. */
  biyografi: string | null;
  /** Resmî bölüm adı (`departments.ad`), serbest metin değil. */
  bolumAdi: string | null;
  sinifEtiketi: string | null;
  sehir: string | null;
  /** `social_profiles.created_at` (20261105010000 ile hesabın tarihi). */
  katilmaAni: string | null;
  /** Tik yalnız bu true iken (web ResmiTik). */
  resmiMi: boolean;
  /** Dolu ise şirket sayfası: öğrenci kimliği (okul, bölüm, sınıf) çizilmez. */
  sirketId: string | null;
  /** Özel `sosyal-avatar` kovasında depolama yolu; adres değil. */
  avatarYolu: string | null;
  /** Şirket sayfasının logosu (herkese açık adres); akıştaki kartla aynı kaynak. */
  logoAdresi: string | null;
}

export const KISI_ALANLARI =
  'profile_id, username, gorunen_ad, biyografi, sinif_etiketi, sehir, resmi_mi, sirket_id, avatar_path, created_at, departments ( ad ), companies!social_profiles_sirket_id_fkey ( logo_url )';

const dolu = (d: unknown): string | null => (typeof d === 'string' && d.trim() ? d.trim() : null);

export function kisiSatiriCevir(satir: any): KisiProfili {
  return {
    profilId: String(satir.profile_id),
    kullaniciAdi: String(satir.username),
    gorunenAd: dolu(satir.gorunen_ad),
    biyografi: dolu(satir.biyografi),
    bolumAdi: dolu(satir.departments?.ad),
    sinifEtiketi: dolu(satir.sinif_etiketi),
    sehir: dolu(satir.sehir),
    katilmaAni: dolu(satir.created_at),
    resmiMi: satir.resmi_mi === true,
    sirketId: satir.sirket_id ?? null,
    avatarYolu: dolu(satir.avatar_path),
    logoAdresi: dolu(satir.companies?.logo_url),
  };
}

/**
 * Kullanıcı adıyla profil. Satır yoksa null ("Bu profil görüntülenemiyor.");
 * sunucu ya da ağ hatası SosyalHata fırlatır (ekran "Tekrar dene" çizer):
 * "erişimin yok" ile "alınamadı" ayrı durumlar.
 */
export async function kisiProfiliOku(kullaniciAdi: string, istemci: SupabaseClient = supabaseAl()): Promise<KisiProfili | null> {
  const ad = kullaniciAdiNormalize(kullaniciAdi);
  if (!ad) return null;
  const { data, error } = await istemci.from('social_profiles').select(KISI_ALANLARI).eq('username', ad).maybeSingle();
  if (error) {
    const ag = hataTuru(new Error(error.message ?? '')) === 'baglanti';
    throw new SosyalHata('Profil alınamadı. Bağlantını kontrol edip yeniden dene.', ag ? 'baglanti' : 'sunucu');
  }
  return data ? kisiSatiriCevir(data) : null;
}

/** Okul, bölüm ve sınıf satırları çizilir mi: şirket sayfası ve resmî hesap değilse (web kuralı). */
export function ogrenciKimligiCizilir(p: Pick<KisiProfili, 'resmiMi' | 'sirketId'>): boolean {
  return !p.sirketId && ogrenciKimligiGorunurMu(p.resmiMi);
}

/**
 * Okul adı — `sosyal_okullari` RPC'si, tek kimlik. Hata ya da okul yoksa
 * null; satır çizilmez. Şirket ve resmî hesapta hiç sorulmaz (web).
 */
export async function kisiOkulu(p: Pick<KisiProfili, 'profilId' | 'resmiMi' | 'sirketId'>, istemci: SupabaseClient = supabaseAl()): Promise<string | null> {
  if (!ogrenciKimligiCizilir(p)) return null;
  try {
    const { data, error } = await istemci.rpc('sosyal_okullari', { hedefler: [p.profilId] });
    if (error || !Array.isArray(data)) return null;
    const satir = (data as { profil_id: string; okul: string | null }[]).find((x) => x.profil_id === p.profilId);
    return dolu(satir?.okul);
  } catch {
    return null;
  }
}

/** Kendi profilindeki gibi tek satır "Bölüm · Sınıf"; boş parça atlanır, ikisi de boşsa satır yok. */
export function bolumSinifMetni(p: Pick<KisiProfili, 'bolumAdi' | 'sinifEtiketi'>): string {
  return [p.bolumAdi, p.sinifEtiketi].filter(Boolean).join(' · ');
}

/**
 * Paylaşım kartında yazara dokununca nereye: kendi paylaşımında kendi
 * Profil sekmesi, başkasınınkinde /kisi/[kullaniciAdi]. Kullanıcı adı
 * yoksa null: adressiz bir profile bağlantı çizilmez.
 */
export type YazarHedefi = { tur: 'kendi' } | { tur: 'kisi'; kullaniciAdi: string } | null;

export function yazarHedefi(benimMi: boolean, kullaniciAdi: string | null): YazarHedefi {
  if (benimMi) return { tur: 'kendi' };
  const ad = dolu(kullaniciAdi);
  return ad ? { tur: 'kisi', kullaniciAdi: ad } : null;
}

export interface OrtakKulup {
  sektorId: string;
  slug: string;
  ad: string;
  /** Kurucu Üye kaydı yalnız `kurucu_uyeler`den (web). */
  kurucuMu: boolean;
}

/**
 * ORTAK KULÜPLER — web'in ortakKulupleriGetir'i. `community_members` satırı
 * yalnız aynı kulübün üyesine okunuyor: ortaklığı RLS kuruyor, istemci
 * iki listeyi karşılaştırmıyor. Hata fırlar: "ortak kulüp yok" ile
 * "okunamadı" karışmasın.
 */
export async function ortakKuluplerGetir(profilId: string, istemci: SupabaseClient = supabaseAl()): Promise<OrtakKulup[]> {
  const [hepsi, { data, error }, kurucu] = await Promise.all([
    topluluklariGetir(istemci),
    istemci.from('community_members').select('sector_id').eq('profile_id', profilId),
    kurucuRozetleri(profilId, istemci),
  ]);
  if (error) throw genelHata('Ortak kulüpler alınamadı', error);
  const ortak = new Set(((data ?? []) as { sector_id: unknown }[]).map((x) => String(x.sector_id)));
  return hepsi.filter((k) => ortak.has(k.sektorId)).map((k) => ({ sektorId: k.sektorId, slug: k.slug, ad: k.ad, kurucuMu: kurucu.includes(k.ad) }));
}
