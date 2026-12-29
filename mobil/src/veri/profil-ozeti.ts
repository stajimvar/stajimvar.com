/**
 * PROFİL ÖZETİ (mobil Profil v3/v4) — başlık, sayaçlar, paylaşım ızgarası,
 * Hakkında ve Eğitim sekmelerinin verisi; öğrenci satırı görünürlük kuralı.
 *
 * YENİ TABLO, RPC YA DA POLİTİKA YOK. Her okuma web'in kullandığı yoldan:
 * · Başlık: `social_profiles` (kendi satırı; web'in kendiSosyalProfiliGetir'i,
 *   `profile_id = auth.uid()`) ve `profiles.created_at` ("kendi profilini
 *   okur" politikası: id = auth.uid()).
 * · Sayaçlar: web'in sosyalSayaclariGetir'i — `sosyal_sayaclar` RPC'si
 *   (security definer, `sosyal_gorunur` kapısı). Paylaşım, Bağlantı ve
 *   Takip (`takip`: kişinin TAKİP ETTİĞİ sayı; `takipler.takipci_id`)
 *   okunur — kullanıcı 14 Aralık 2026'da Takip sayacını istedi. RPC'nin
 *   kişiyi takip edenleri sayan sütunu BİLEREK OKUNMUYOR: o karar
 *   değişmedi, profilde takipçi sayısı yok.
 * · Paylaşımlar: web'in paylasimlariGetir'i — `posts`, yalnız
 *   `durum = 'hazir'` ve arşivlenmemiş. Kendi profilinde yazar kendi
 *   satırını okur; başkasınınkinde RLS (paylasim_gorunur) yalnız bakanın
 *   görebileceklerini verir, istemci süzgeci aynı.
 * · Öğrenci satırı var mı: `student_profiles` ("ogrenci kendi profili",
 *   id = auth.uid()). Öğrenciye özgü parçalar ROLE değil bu satıra bağlı.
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
  /** Dolu ise şirket sayfası: yazı paylaşımının kitleleri ona kapalı. */
  sirketId: string | null;
  /**
   * `social_profiles.avatar_path` — özel `sosyal-avatar` kovasında DEPOLAMA
   * YOLU, adres değil (web avatarYolu sözleşmesi). Ekran ProfilFotografi
   * ile oturumla indirir; yoksa baş harf.
   */
  avatarYolu: string | null;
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
      .select('username, biyografi, resmi_mi, sector_id, sirket_id, yayinda_mi, avatar_path')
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
    avatarYolu: dolu(sosyal?.avatar_path),
    sirketId: dolu(sosyal?.sirket_id),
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

/**
 * Kurucu Üye rozetleri (kulüp adları) — web'in kurucuRozetleriGetir'i.
 * Görünürlük RLS'te; okunamazsa boş liste, rozet çizilmez.
 */
export async function kurucuRozetleri(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<string[]> {
  try {
    const { data, error } = await istemci
      .from('kurucu_uyeler')
      .select('sira, sectors!kurucu_uyeler_sector_id_fkey ( ad )')
      .eq('profile_id', kullaniciId)
      .order('verildi_at', { ascending: true });
    if (error) return [];
    return ((data ?? []) as any[]).map((s) => dolu(s.sectors?.ad)).filter((x): x is string => x !== null);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------ sayaçlar */

/** Her sayaç ayrı ayrı null olabilir (bozuk değer); null olan çizilmez. */
export interface ProfilSayaclari {
  paylasim: number | null;
  baglanti: number | null;
  /** Kişinin takip ettiği sayısı (`takip`). Takipçi sayısı burada YOK. */
  takip: number | null;
}

/** Sayı tam ve sıfırdan küçük değilse kabul; değilse o sayaç null (çizilmez). */
const sayi = (d: unknown): number | null => {
  const n = Number(d);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

/**
 * Paylaşım, Bağlantı ve Takip sayısı — kendi profilinde ve başkasınınkinde
 * aynı çağrı. Hata ya da sıfır satır (profil sana görünmüyor): null, sayaç
 * satırı hiç çizilmez. Bozuk değer yalnız o sayacı düşürür. Takipçi
 * sütunu okunmuyor (başlıktaki karar).
 */
export async function profilSayaclariGetir(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<ProfilSayaclari | null> {
  try {
    const { data, error } = await istemci.rpc('sosyal_sayaclar', { hedef: kullaniciId });
    if (error) return null;
    const satir: any = Array.isArray(data) ? data[0] : data;
    if (!satir) return null;
    return { paylasim: sayi(satir.paylasim), baglanti: sayi(satir.baglanti), takip: sayi(satir.takip) };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ paylaşımlar */

/**
 * Bir yazarın yayındaki paylaşımları, yeniden eskiye (web'in
 * paylasimlariGetir'i, profil ızgarası). Taslak (`durum != 'hazir'`)
 * ızgaraya girmiyor: yükleme yarıda kalırsa boş bir kare "var olmayan
 * paylaşım" olurdu (web'in gerekçesi). Başkasının profilinde görünürlük
 * RLS'te. Tek kitle süzgeci kulüp (28 Aralık 2026): RLS o satırı yazarın
 * kendisine ve aynı kulübün üyesine veriyor, süzgeç olmasa kulüpte yazılan
 * profilde görünürdü. Sınır yok: FlatList yalnız ekrandakileri bağlıyor.
 */
export async function paylasimlariGetir(
  yazarId: string,
  istemci: SupabaseClient = supabaseAl(),
  hataMetni = 'Paylaşımlar alınamadı. Bağlantını kontrol edip yeniden dene.',
): Promise<SosyalPaylasim[]> {
  const { data, error } = await istemci
    .from('posts')
    .select(PAYLASIM_ALANLARI)
    .eq('author_id', yazarId)
    .eq('durum', 'hazir')
    .neq('kitle', 'kulup')
    .is('archived_at', null)
    .order('created_at', { ascending: false });
  if (error) {
    const ag = hataTuru(new Error(error.message ?? '')) === 'baglanti';
    throw new SosyalHata(hataMetni, ag ? 'baglanti' : 'sunucu');
  }
  return ((data ?? []) as any[]).map(paylasimSatiriCevir);
}

/** Oturum sahibinin ızgarası: aynı okuma, kendi profilinin cümlesiyle. */
export function kendiPaylasimlarimiGetir(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<SosyalPaylasim[]> {
  return paylasimlariGetir(kullaniciId, istemci, 'Paylaşımların alınamadı. Bağlantını kontrol edip yeniden dene.');
}

/* ------------------------------------------------- öğrenci satırı kuralı */

/**
 * Oturum sahibinin `student_profiles` satırı var mı. Okunamazsa null:
 * "yok" ile "bilinmiyor" ayrı (ekran bilinmeyende ogrenciSatirlariGorunur'un
 * yedek kuralına düşer). Yalnız kimlik sütunu okunur.
 */
export async function ogrenciSatiriVarMi(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<boolean | null> {
  try {
    const { data, error } = await istemci.from('student_profiles').select('id').eq('id', kullaniciId).maybeSingle();
    if (error) return null;
    return data !== null && data !== undefined;
  } catch {
    return null;
  }
}

/**
 * Öğrenciye özgü parçalar (Ne arıyorsun?, Hesap ve Ayarlar'daki Profil
 * grubu ve Başvurularım) ROL değil VERİ kuralıyla (kullanıcı kararı,
 * 14 Aralık 2026): kendi `student_profiles` satırı varsa görünür —
 * yönetici hesabında da; satırı olmayan şirket hesabında görünmez.
 * Satır henüz bilinmiyorsa (yükleniyor ya da okunamadı) v3'ün rol kuralı:
 * şirket/yönetici gizli, öğrenci ya da okunamayan rol açık. Yetki zaten
 * RLS'te; bu yalnız neyin çizileceği.
 */
export function ogrenciSatirlariGorunur(satirVar: boolean | null, rol: string | null): boolean {
  if (satirVar !== null) return satirVar;
  return rol !== 'company' && rol !== 'admin';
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
