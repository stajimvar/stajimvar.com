/**
 * ÖĞRENCİ PROFİLİ VE CV DURUMU (mobil B4-2)
 *
 * · Okuma: yalnız kendi satırı (RLS: student_profiles id = auth.uid()); web'in
 *   seçimi ve dönüştürücüsüyle tam profil (tamProfilOku), kart bunun özeti.
 * · Kayıt: web'le aynı yol — ogrenci_profilini_kaydet RPC'si, yük web'in
 *   profilKayitYuku'ndan. Mobil şimdilik yalnız temel bilgileri (okul, bölüm,
 *   şehir) yazar; kural web'in temelBilgiHatalari'si.
 * · CV: yalnız durum ve görüntüleme. Görüntüleme kısa ömürlü imzalı adresle
 *   (CV_IMZA_OMRU); adres saklanmaz, loglanmaz. Yükleme sonraki aşamada.
 */
import {
  CV_IMZA_OMRU,
  cvYoluOgrenciyemi,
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

/** Hata yoksa web'in RPC'siyle kaydeder; hata varsa alan → cümle döner, istek atılmaz. */
export async function temelBilgileriKaydet(
  bilgi: TemelBilgiler,
  istemci = supabaseAl(),
): Promise<Partial<Record<keyof TemelBilgiler, string>>> {
  const temiz = { university: bilgi.university.trim(), department: bilgi.department.trim(), city: bilgi.city.trim() };
  const hatalar = temelBilgiHatalari(temiz);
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
