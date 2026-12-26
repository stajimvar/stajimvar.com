/**
 * ÖĞRENCİ PROFİLİ VE CV DURUMU (mobil B4-2)
 *
 * · Okuma: yalnız kendi satırı (RLS: student_profiles id = auth.uid()); web'in
 *   seçimi ve dönüştürücüsüyle tam profil (tamProfilOku), kart bunun özeti.
 * · Kayıt: web'le aynı yol — ogrenci_profilini_kaydet RPC'si, yük web'in
 *   profilKayitYuku'ndan. Mobil şimdilik yalnız temel bilgileri (okul, bölüm,
 *   şehir) yazar; kural web'in temelBilgiHatalari'si.
 * · CV görüntüleme kısa ömürlü imzalı adresle (CV_IMZA_OMRU); adres
 *   saklanmaz, loglanmaz.
 * · CV yükleme/değiştirme/silme (B4-4c): web'in CvAlani sırası ve kuralları
 *   (cvSorunu, cvProfilYolu). Yükle → profilde yolu kaydet → eskiyi sil;
 *   kayıt düşerse yeni dosya geri silinir. Silme: önce yol boşaltılır, sonra
 *   dosya. Başvuru kopyalarına (…/basvurular/) dokunulmaz.
 * · İlerleme (B5c): web'in profilDolulugu'su; fotoğraf web'deki gibi
 *   social_profiles.avatar_path ya da eski avatarUrl.
 */
import {
  CV_IMZA_OMRU,
  CV_TURU,
  cvProfilYolu,
  cvSorunu,
  cvYoluOgrenciyemi,
  profilDolulugu,
  profilKayitYuku,
  STUDENT_SELECT,
  temelBilgiHatalari,
  toStudentProfile,
  translateError,
  type StudentProfile,
  type StudentRowBundle,
} from '../ortak/ortak';
import { supabaseAl } from './istemci';

export type Profil = {
  ad: string;
  okul: string;
  fakulte: string;
  bolum: string;
  sinif: string;
  sehir: string;
  cvYolu: string | null;
};
export type TemelBilgiler = { university: string; department: string; city: string };

const metin = (d: unknown) => (typeof d === 'string' ? d.trim() : '');

/**
 * Tam öğrenci profili (mobil B4-4b): web'in fetchStudentProfile'ıyla aynı
 * seçim (STUDENT_SELECT) ve dönüştürücü (toStudentProfile). Gerçek
 * başvurunun (uygunluk, eşleşme, başvuru kopyası) ön koşulu. Satır yoksa null.
 */
export async function tamProfilOku(kullaniciId: string, istemci = supabaseAl()): Promise<StudentProfile | null> {
  const { data, error } = await istemci.from('student_profiles').select(STUDENT_SELECT).eq('id', kullaniciId).maybeSingle();
  if (error) throw new Error(translateError(error.message));
  return data ? toStudentProfile(data as unknown as StudentRowBundle) : null;
}

/**
 * Profil ilerlemesi (mobil B5c): web'in profil ekranıyla aynı yüzde ve aynı
 * adım sırası. Fotoğraf kuralı StudentProfileView'daki gibi
 * `avatar_path || avatarUrl`. Sosyal satır okunamazsa hata fırlatılır:
 * yolu bilmeden "fotoğraf eksik" demek yanlış olur, ekran satırı hiç çizmez.
 * (Başvuru hazırlığı aynı hatada "var" sayar; orada son söz sunucuda.)
 * Profil satırı yoksa null.
 */
export async function profilIlerlemesi(kullaniciId: string, istemci = supabaseAl()) {
  return (await ogrenciVeIlerleme(kullaniciId, istemci))?.ilerleme ?? null;
}

/** Ana sayfa: aynı iki okumadan hem profil ("Senin İçin", uyum) hem ilerleme; ikinci kez istek atılmaz. */
export async function ogrenciVeIlerleme(kullaniciId: string, istemci = supabaseAl()) {
  const [profil, sosyal] = await Promise.all([
    tamProfilOku(kullaniciId, istemci),
    istemci.from('social_profiles').select('avatar_path').eq('profile_id', kullaniciId).maybeSingle(),
  ]);
  if (sosyal.error) throw new Error(translateError(sosyal.error.message));
  if (!profil) return null;
  const avatarYolu = (sosyal.data as { avatar_path?: string | null } | null)?.avatar_path;
  return { ogrenci: profil, ilerleme: profilDolulugu(profil, { fotografVar: Boolean(avatarYolu || profil.avatarUrl) }) };
}

/*
  Mobilde gerçekten tamamlanabilen adımlar. Temel bilgiler ekranı yalnız
  okul, bölüm ve şehir yazıyor. 'egitim' bilerek yok: web kuralı
  (egitimTamamMi) düzey ve başlangıç yılını da istiyor, mobil bunları
  yazmıyor; oraya göndermek kullanıcıyı tamamlanamayan adımda bırakır.
*/
const MOBILDE_DUZENLENIR = new Set(['sehir']);

export type IlerlemeHedefi = { tur: 'uygulama'; yol: '/profil/temel-bilgiler' } | { tur: 'web' };

/** İlk eksik adım (web'in sırası) mobilde düzenlenebiliyorsa uygulama içi ekran, değilse web profili; eksik yoksa null. */
export function ilerlemeHedefi(adimlar: ReadonlyArray<{ anahtar: string; tamam: boolean }>): IlerlemeHedefi | null {
  const ilk = adimlar.find((a) => !a.tamam);
  if (!ilk) return null;
  return MOBILDE_DUZENLENIR.has(ilk.anahtar) ? { tur: 'uygulama', yol: '/profil/temel-bilgiler' } : { tur: 'web' };
}

export async function profilOku(kullaniciId: string, istemci = supabaseAl()): Promise<Profil> {
  const p = await tamProfilOku(kullaniciId, istemci);
  return {
    ad: metin(p?.fullName),
    okul: metin(p?.university),
    fakulte: metin(p?.faculty),
    bolum: metin(p?.department),
    sinif: metin(p?.gradeLevel),
    sehir: metin(p?.city),
    /* Yalnız öğrencinin kendi klasöründeki yol (web'deki kuralla aynı). */
    cvYolu: p?.cvPath && cvYoluOgrenciyemi(p.cvPath, kullaniciId) ? p.cvPath : null,
  };
}

/* Sunucudaki student_profiles_city_bicimi kısıtının aynısı (20260926130000); testi göçle karşılaştırıyor. */
export const SEHIR_BICIMI = /^[A-ZÇĞİÖŞÜ][a-zçğıiöşü]+(?:[ -][A-ZÇĞİÖŞÜ]?[a-zçğıiöşü]+)*$/;

/** Kısıta takılacak şehir için alan altı cümlesi; uygunsa null. */
export function sehirSorunu(sehir: string): string | null {
  if (SEHIR_BICIMI.test(sehir)) return null;
  /* Kısıt şapkalı harfi tanımıyor: listedeki "Hakkâri" de reddediliyor. */
  const sapkasiz = sehir.replace(/[âîû]/g, (h) => ({ â: 'a', î: 'i', û: 'u' })[h] ?? h);
  if (sapkasiz !== sehir && SEHIR_BICIMI.test(sapkasiz)) return `Şapkasız yaz: ${sapkasiz}`;
  return 'Şehrini listeden seç ya da büyük harfle başlatıp yaz (ör. Ankara).';
}

/** Hata yoksa web'in RPC'siyle kaydeder; hata varsa alan → cümle döner, istek atılmaz. */
export async function temelBilgileriKaydet(
  bilgi: TemelBilgiler,
  istemci = supabaseAl(),
): Promise<Partial<Record<keyof TemelBilgiler, string>>> {
  const temiz = { university: bilgi.university.trim(), department: bilgi.department.trim(), city: bilgi.city.trim() };
  const hatalar: Partial<Record<keyof TemelBilgiler, string>> = temelBilgiHatalari(temiz);
  const sehir = hatalar.city ? null : sehirSorunu(temiz.city);
  if (sehir) hatalar.city = sehir;
  if (Object.keys(hatalar).length > 0) return hatalar;
  const { error } = await istemci.rpc('ogrenci_profilini_kaydet', { p: profilKayitYuku(temiz) });
  if (error) throw new Error(translateError(error.message));
  return {};
}

/** CV'yi açmak için kısa ömürlü imzalı adres. */
export async function cvAdresi(yol: string, istemci = supabaseAl()): Promise<string> {
  const { data, error } = await istemci.storage.from('cvs').createSignedUrl(yol, CV_IMZA_OMRU);
  if (error || !data?.signedUrl) throw new Error(translateError(error?.message ?? ''));
  return data.signedUrl;
}

/** Seçilen dosya (expo-document-picker varlığından gereken alanlar). */
export type SecilenDosya = { uri: string; name: string; size?: number | null; mimeType?: string | null };

/* Profil yolunu web'in RPC'siyle yazar; boş dize sunucuda NULL olur (web'deki silme ile aynı). */
async function cvYolunuKaydet(yol: string | null, istemci: ReturnType<typeof supabaseAl>): Promise<void> {
  const { error } = await istemci.rpc('ogrenci_profilini_kaydet', { p: profilKayitYuku({ cvPath: yol ?? '' }) });
  if (error) throw new Error(translateError(error.message));
}

/* Bulunamayan dosya hata sayılmaz (web: cvDosyasiniSil). */
async function dosyaSil(yol: string, istemci: ReturnType<typeof supabaseAl>): Promise<void> {
  await istemci.storage.from('cvs').remove([yol]).catch(() => undefined);
}

/**
 * CV'yi yükler (ya da değiştirir) ve yeni yolu döndürür.
 * Baytlar fetch(uri).arrayBuffer() ile okunur; kural gerçek bayt sayısına da
 * uygulanır, böylece sıfır baytlı bir CV kovaya hiç yazılmaz.
 */
export async function cvYukle(
  kullaniciId: string,
  dosya: SecilenDosya,
  eskiYol: string | null,
  istemci = supabaseAl(),
): Promise<string> {
  const tur = { name: dosya.name, type: dosya.mimeType ?? '' };
  const sorun = cvSorunu({ ...tur, size: dosya.size ?? undefined });
  if (sorun) throw new Error(sorun);

  let bayt: ArrayBuffer;
  try {
    bayt = await (await fetch(dosya.uri)).arrayBuffer();
  } catch {
    throw new Error('Dosya okunamadı. Tekrar seç.');
  }
  const gercekSorun = cvSorunu({ ...tur, size: bayt.byteLength });
  if (gercekSorun) throw new Error(gercekSorun);

  const yol = cvProfilYolu(kullaniciId);
  const { error } = await istemci.storage.from('cvs').upload(yol, bayt, { contentType: CV_TURU });
  if (error) throw new Error('CV yüklenemedi. Bağlantını kontrol edip tekrar dene.');
  try {
    await cvYolunuKaydet(yol, istemci);
  } catch (e) {
    await dosyaSil(yol, istemci);
    throw e;
  }
  if (eskiYol && eskiYol !== yol) await dosyaSil(eskiYol, istemci);
  return yol;
}

/** Profildeki CV'yi kaldırır: önce yol boşaltılır, sonra dosya silinir. */
export async function cvSil(yol: string, istemci = supabaseAl()): Promise<void> {
  await cvYolunuKaydet(null, istemci);
  await dosyaSil(yol, istemci);
}
