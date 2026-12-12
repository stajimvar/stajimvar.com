/**
 * GERÇEK BAŞVURU (mobil B4-4d) — web'in ortak gönderim yolu (basvuruGonder).
 *
 * · Hazırlık: tam profil (tamProfilOku), sosyal profil fotoğrafı ve bu ilana
 *   önceki başvuru aynı anda okunur. Hepsi kendi satırları (RLS).
 * · Profil şartı web'le aynı: okul + bölüm + profil fotoğrafı
 *   (social_profiles.avatar_path ya da profiles.avatar_url). Son söz
 *   sunucuda (basvuru_profil_sarti); buradaki kontrol erken uyarı.
 * · Gönderim: CV başvuru kopyası → applications kaydı → isteğe bağlı paylaşım
 *   izni; sıra ve rıza kuralları basvuru-gonder.ts'te. Profil kopyası web'in
 *   basvuruKopyasi'ndan, puan web'in calculateInternshipMatch'inden;
 *   created_via 'mobil'.
 */
import {
  basvuruGonder,
  basvuruKopyasi,
  calculateInternshipMatch,
  cvYoluOgrenciyemi,
  KVKK_VERSION,
  translateError,
  type StudentProfile,
} from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { tamProfilOku } from './profil';
import type { toInternshipListing } from '../ortak/ortak';

type Ilan = ReturnType<typeof toInternshipListing>;

export type Hazirlik = {
  profil: StudentProfile | null;
  fotografVar: boolean;
  zatenBasvurdu: boolean;
};

export async function basvuruHazirligi(kullaniciId: string, ilanId: string, istemci = supabaseAl()): Promise<Hazirlik> {
  const [profil, sosyal, onceki] = await Promise.all([
    tamProfilOku(kullaniciId, istemci),
    istemci.from('social_profiles').select('avatar_path').eq('profile_id', kullaniciId).maybeSingle(),
    istemci.from('applications').select('id').eq('listing_id', ilanId).eq('student_id', kullaniciId).maybeSingle(),
  ]);
  if (onceki.error) throw new Error(translateError(onceki.error.message));
  const avatarYolu = (sosyal.data as { avatar_path?: string | null } | null)?.avatar_path;
  return {
    profil,
    /* Sosyal satır okunamadıysa "var" sayılır (web'le aynı): istemci engellemez, sunucu denetler. */
    fotografVar: sosyal.error ? true : Boolean(avatarYolu || profil?.avatarUrl),
    zatenBasvurdu: Boolean(onceki.data),
  };
}

/*
  Sonuç cümlesi Başvurularım'a bellekte geçer ve bir kez okunur: adrese
  (URL parametresine) girmez, ekrana sonradan dönüldüğünde yeniden çıkmaz.
*/
let sonucMesaji: string | null = null;
export const sonucuBirak = (mesaj: string) => {
  sonucMesaji = mesaj;
};
export function sonucuAl(): string | null {
  const m = sonucMesaji;
  sonucMesaji = null;
  return m;
}

/** Başvuruyu gönderir; sonuç web'in basvuruGonder sonucudur. */
export async function basvuruyuGonder(
  girdi: {
    ilan: Ilan;
    profil: StudentProfile;
    riza: boolean;
    paylasimIzni: boolean;
    cevaplar?: { soru: string; cevap: string }[];
  },
  istemci = supabaseAl(),
) {
  const { ilan, profil } = girdi;
  try {
    return await basvuruGonder(istemci, {
      /* Yalnız öğrencinin kendi klasöründeki CV (web'le aynı kural; asıl kapı tetikleyici). */
      profilCvYolu: profil.cvPath && cvYoluOgrenciyemi(profil.cvPath, profil.id) ? profil.cvPath : null,
      paylasimIzni: girdi.paylasimIzni,
      listingId: ilan.id,
      studentId: profil.id,
      matchScore: calculateInternshipMatch(profil, ilan).overallScore,
      applicationMethod: ilan.applicationMethod,
      applicationChannelId: ilan.applicationChannelId,
      contactShareConsent: girdi.riza,
      consentVersion: KVKK_VERSION,
      profileSnapshot: basvuruKopyasi(profil),
      onElemeCevaplari: girdi.cevaplar,
      createdVia: 'mobil',
    });
  } catch (e) {
    /*
      Web'in Türkçe mesajları ("Bu ilana zaten başvurdunuz.", profil şartı,
      rıza) olduğu gibi kalır; yalnız ham sunucu/ağ hatası çevrilir.
    */
    const mesaj = e instanceof Error ? e.message : '';
    const ham = /^Başvuru gönderilemedi: (.*)$/s.exec(mesaj);
    throw new Error(ham ? `Başvuru gönderilemedi. ${translateError(ham[1])}` : mesaj || translateError(''));
  }
}
