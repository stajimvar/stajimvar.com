/**
 * PROFİL ÖZETİ (mobil Profil v3) — başlık, sayaçlar, kendi paylaşımlarım,
 * Hakkında ve Eğitim sekmelerinin verisi.
 *
 * YENİ TABLO, RPC YA DA POLİTİKA YOK. Her okuma web'in kullandığı yoldan:
 * · Başlık: `social_profiles` (kendi satırı; web'in kendiSosyalProfiliGetir'i,
 *   `profile_id = auth.uid()`) ve `profiles.created_at` ("kendi profilini
 *   okur" politikası: id = auth.uid()).
 * · Sayaçlar: web'in sosyalSayaclariGetir'i — `sosyal_sayaclar` RPC'si
 *   (security definer, `sosyal_gorunur` kapısı). RPC takipçi/takip de
 *   döndürüyor; burada OKUNMUYOR: ürün kararı tek ilişkinin karşılıklı
 *   Bağlantı olduğu, profilde takipçi sayısı yok.
 * · Kendi paylaşımlarım: web'in paylasimlariGetir'i — `posts` (yazar kendi
 *   satırını okur), yalnız `durum = 'hazir'` ve arşivlenmemiş.
 *
 * SIFIR UYDURULMAZ: sayaç RPC'si sıfır satır döndürürse ya da hata verirse
 * sonuç null ve ekran o sayacı hiç çizmez (web'deki gerekçe: sıfır satır
 * "sayı sıfır" değil, "sana verilmiyor" demek).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { AY_ADLARI, yilBulunmaEki, type StudentProfile } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { hataTuru } from './katalog';
import { PAYLASIM_ALANLARI, paylasimSatiriCevir, paylasabilirMi, SosyalHata, type SosyalPaylasim } from './topluluk';

/* ------------------------------------------------------------ başlık */

export interface ProfilBasligi {
  kullaniciAdi: string | null;
  /** Web'de tik yalnız `resmi_mi` true iken çiziliyor; okunamazsa false. */
  resmiMi: boolean;
  biyografi: string | null;
  /** `profiles.created_at` OLDUĞU GİBİ; ekranda katilmaMetni ile. */
  katilmaAni: string | null;
  /** Web'in paylasabilirMi kapısı: boş ızgaradaki "Paylaş" düğmesi yalnız true iken. */
  paylasabilir: boolean;
}

const dolu = (d: unknown): string | null => (typeof d === 'string' && d.trim() ? d.trim() : null);

/**
 * İki okuma birbirini düşürmüyor: biri gelmezse onun satırları (kullanıcı
 * adı, katılma) çizilmez, öteki yine görünür. Hata ekrana basılmıyor;
 * eksik satır "bilinmiyor" demek, yanlış bir satır yazılmıyor.
 */
export async function profilBasligiOku(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<ProfilBasligi> {
  const [sosyal, hesap] = await Promise.all([
    istemci
      .from('social_profiles')
      .select('username, biyografi, resmi_mi, sector_id, yayinda_mi')
      .eq('profile_id', kullaniciId)
      .maybeSingle()
      .then(
        (r) => (r.error ? null : (r.data as any)),
        () => null,
      ),
    istemci
      .from('profiles')
      .select('created_at')
      .eq('id', kullaniciId)
      .maybeSingle()
      .then(
        (r) => (r.error ? null : (r.data as any)),
        () => null,
      ),
  ]);
  return {
    kullaniciAdi: dolu(sosyal?.username),
    resmiMi: sosyal?.resmi_mi === true,
    biyografi: dolu(sosyal?.biyografi),
    katilmaAni: dolu(hesap?.created_at),
    paylasabilir: paylasabilirMi(
      sosyal ? { kullaniciAdi: sosyal.username ?? null, sektorId: sosyal.sector_id ?? null, yayindaMi: sosyal.yayinda_mi === true, sirketId: null } : null,
    ),
  };
}

/*
  "Ağustos 2026'da katıldı" — web'in katilmaMetni'yle aynı cümle ve aynı
  yıl eki (yilBulunmaEki). Web Intl.DateTimeFormat'la ay adını alıyor;
  Hermes'te Intl'e güvenilmediği için (ilan-bicimi.ts, bildirim.ts) ay
  adı sabit tablodan (AY_ADLARI) ve an Türkiye saatine sabit +3 ile
  çevriliyor (Türkiye'de yaz saati yok, bildirim.ts'teki karar).
*/
const TURKIYE_FARKI_MS = 3 * 60 * 60 * 1000;

export function katilmaMetni(damga: string | null | undefined): string | null {
  const t = Date.parse(damga ?? '');
  if (Number.isNaN(t)) return null;
  const d = new Date(t + TURKIYE_FARKI_MS);
  const yil = d.getUTCFullYear();
  return `${AY_ADLARI[d.getUTCMonth()]} ${yil}'${yilBulunmaEki(yil)} katıldı`;
}

/* ------------------------------------------------------------ sayaçlar */

export interface ProfilSayaclari {
  paylasim: number;
  baglanti: number;
}

/** Sayı tam ve sıfırdan küçük değilse kabul; değilse o sayaç null (çizilmez). */
const sayi = (d: unknown): number | null => {
  const n = Number(d);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

/**
 * Paylaşım ve Bağlantı sayısı. Hata, sıfır satır ya da bozuk değer: null
 * (o sayaç çizilmez). Takipçi/takip alanları bilerek okunmuyor.
 */
export async function profilSayaclariGetir(
  kullaniciId: string,
  istemci: SupabaseClient = supabaseAl(),
): Promise<{ paylasim: number | null; baglanti: number | null } | null> {
  try {
    const { data, error } = await istemci.rpc('sosyal_sayaclar', { hedef: kullaniciId });
    if (error) return null;
    const satir: any = Array.isArray(data) ? data[0] : data;
    if (!satir) return null;
    return { paylasim: sayi(satir.paylasim), baglanti: sayi(satir.baglanti) };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------ kendi paylaşımlarım */

/**
 * Oturum sahibinin yayındaki paylaşımları, yeniden eskiye (web'in profil
 * ızgarası). Taslak (`durum != 'hazir'`) ızgaraya girmiyor: yükleme
 * yarıda kalırsa boş bir kare "var olmayan paylaşım" olurdu (web'in
 * gerekçesi). Sınır yok: sayaçtaki sayı ile ızgaradaki kare sayısı aynı
 * kalsın; FlatList yalnız ekrandakileri bağlıyor.
 */
export async function kendiPaylasimlarimiGetir(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<SosyalPaylasim[]> {
  const { data, error } = await istemci
    .from('posts')
    .select(PAYLASIM_ALANLARI)
    .eq('author_id', kullaniciId)
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .order('created_at', { ascending: false });
  if (error) {
    const ag = hataTuru(new Error(error.message ?? '')) === 'baglanti';
    throw new SosyalHata('Paylaşımların alınamadı. Bağlantını kontrol edip yeniden dene.', ag ? 'baglanti' : 'sunucu');
  }
  return ((data ?? []) as any[]).map(paylasimSatiriCevir);
}

/* ------------------------------------------------------ Hakkında ve Eğitim */

/**
 * Hakkında metni: önce öğrencinin CV'deki "Hakkımda"sı (`student_profiles.bio`,
 * web'de KisiselBilgiler), yoksa sosyal profil biyografisi. İkisi de boşsa
 * null: ekran dürüst boş durumu çizer.
 */
export function hakkindaMetni(ogrenci: Pick<StudentProfile, 'bio'> | null, baslik: Pick<ProfilBasligi, 'biyografi'> | null): string | null {
  return dolu(ogrenci?.bio) ?? baslik?.biyografi ?? null;
}

/*
  Düzey adları web'in EGITIM_DUZEYI_ETIKET'iyle birebir
  (src/components/profil/form-siniflari.ts). O dosya bileşen klasöründe ve
  ODAK_HALKASI sınıflarını içe aktarıyor; ortak kapıdan alınamıyor. Eşitlik
  profil-ozeti testinde web dosyası okunarak denetleniyor.
*/
export const EGITIM_DUZEYI_ETIKET: Record<string, string> = {
  lise: 'Lise',
  on_lisans: 'Ön lisans',
  lisans: 'Lisans',
  yuksek_lisans: 'Yüksek lisans',
  doktora: 'Doktora',
};

export interface EgitimSatiri {
  anahtar: string;
  okul: string;
  /** "Lisans · Bilgisayar Mühendisliği" gibi; boş parçalar atlanır. */
  alt: string;
  /** "2022 – 2026", "2022 – devam ediyor"; yıl yoksa boş. */
  donem: string;
}

/**
 * Eğitim sekmesi: `student_educations` (tamProfilOku, web'in sırası); boşsa
 * profilin okul/bölüm/sınıf'ından tek kayıt; okul da yoksa boş liste.
 * Yıl uydurulmaz: bilinmeyen yıl yazılmaz.
 */
export function egitimSatirlari(
  ogrenci: Pick<StudentProfile, 'educations' | 'university' | 'department' | 'gradeLevel'> | null,
): EgitimSatiri[] {
  if (!ogrenci) return [];
  const kayitlar = (ogrenci.educations ?? []).filter((e) => dolu(e.school));
  if (kayitlar.length) {
    return kayitlar.map((e) => {
      const bas = e.startYear ?? null;
      const son = e.ongoing ? 'devam ediyor' : e.endYear ? String(e.endYear) : null;
      return {
        anahtar: e.id,
        okul: e.school.trim(),
        alt: [e.level ? EGITIM_DUZEYI_ETIKET[e.level] : null, dolu(e.department)].filter(Boolean).join(' · '),
        donem: bas && son ? `${bas} – ${son}` : bas ? String(bas) : e.endYear ? String(e.endYear) : '',
      };
    });
  }
  const okul = dolu(ogrenci.university);
  if (!okul) return [];
  return [{ anahtar: 'profil', okul, alt: [dolu(ogrenci.department), dolu(ogrenci.gradeLevel)].filter(Boolean).join(' · '), donem: '' }];
}
