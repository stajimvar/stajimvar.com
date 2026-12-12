/**
 * ÖĞRENCİ PROFİLİ VE CV DURUMU (mobil B4-2)
 *
 * · Okuma: yalnız kendi satırı (RLS: student_profiles id = auth.uid()).
 * · Kayıt: web'le aynı yol — ogrenci_profilini_kaydet RPC'si, yük web'in
 *   profilKayitYuku'ndan. Mobil şimdilik yalnız temel bilgileri (okul, bölüm,
 *   şehir) yazar; kural web'in temelBilgiHatalari'si.
 * · CV: yalnız durum ve görüntüleme. Görüntüleme kısa ömürlü imzalı adresle
 *   (CV_IMZA_OMRU); adres saklanmaz, loglanmaz. Yükleme sonraki aşamada.
 */
import { CV_IMZA_OMRU, cvYoluOgrenciyemi, profilKayitYuku, temelBilgiHatalari, translateError } from '../ortak/ortak';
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

export async function profilOku(kullaniciId: string, istemci = supabaseAl()): Promise<Profil> {
  const [ogrenci, kisi] = await Promise.all([
    istemci
      .from('student_profiles')
      .select('university, faculty, department, grade_level, city, cv_path')
      .eq('id', kullaniciId)
      .maybeSingle(),
    istemci.from('profiles').select('full_name').eq('id', kullaniciId).maybeSingle(),
  ]);
  if (ogrenci.error) throw new Error(translateError(ogrenci.error.message));
  const o: Record<string, unknown> = ogrenci.data ?? {};
  return {
    ad: metin(kisi.data?.full_name),
    okul: metin(o.university),
    fakulte: metin(o.faculty),
    bolum: metin(o.department),
    sinif: metin(o.grade_level),
    sehir: metin(o.city),
    /* Yalnız öğrencinin kendi klasöründeki yol (web'deki kuralla aynı). */
    cvYolu: typeof o.cv_path === 'string' && cvYoluOgrenciyemi(o.cv_path, kullaniciId) ? o.cv_path : null,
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
