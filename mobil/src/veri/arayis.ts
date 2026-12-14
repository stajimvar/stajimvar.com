/**
 * İŞ ARIYORUM / STAJ ARIYORUM (mobil Profil v3) — web'in arayisiGuncelle ve
 * arayisiOnayla'sının ince kopyası (src/lib/queries/index.ts). Web dosyası
 * tarayıcı istemcisine bağlı, içe alınamıyor; alan adları ve RPC aynı.
 *
 * YAZMA NEDEN GÜVENLİ (göçler okundu):
 * · RLS: "ogrenci kendi profili" (0001) — `for all using (id = auth.uid())
 *   with check (id = auth.uid())`. Başkasının satırı güncellenemez.
 * · Sütun izni: 20261103010000 `grant update (is_arayan, staj_arayan)`;
 *   istemci yalnız bu iki boolean'ı yazar.
 * · Rıza ve onay damgaları (`*_arayan_at`, `*_onay_at`) tetikleyicide
 *   (`arayan_damgasi`, 20270310010000 ile genişledi): açınca now(),
 *   kapatınca null. İstemci damga YAZMAZ; yazsa da tetikleyici geri alır.
 * · "Hâlâ arıyorum" yalnız `arayisi_onayla` RPC'siyle (security definer,
 *   kendi satırı, yalnız açık arayışta).
 *
 * İYİMSER ÇEVİRME YOK (web'le aynı karar, ArayisKartlari): anahtar sunucu
 * onaylayana kadar eski hâlinde kalır ve "bekliyor" görünür; hata olursa
 * eski hâl korunur ve sebep yazılır. Önce çevirip sonra geri almak,
 * öğrencinin kısa bir an listede olduğunu sanmasına yol açardı — bu bir
 * rıza anahtarı, burada yanılmak pahalı.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { guncellik, isOzeti, stajOzeti, translateError, type StudentProfile } from '../ortak/ortak';
import { supabaseAl } from './istemci';

export type ArayisTuru = 'staj' | 'is';

export interface ArayisDurumu {
  stajArayan: boolean;
  isArayan: boolean;
  stajOnayAt: string | null;
  isOnayAt: string | null;
  stajOtomatikPasifAt: string | null;
  isOtomatikPasifAt: string | null;
  /** Web'in stajOzeti/isOzeti'si: kayıtlı tercihlerin kısa satırları. */
  stajTercihleri: string[];
  isTercihleri: string[];
}

/** Tam öğrenci profilinden (tamProfilOku) arayış durumu. Varsayılan KAPALI (web'in dönüştürücüsü). */
export function arayisDurumu(p: StudentProfile): ArayisDurumu {
  return {
    stajArayan: p.stajArayan === true,
    isArayan: p.isArayan === true,
    stajOnayAt: p.stajOnayAt ?? null,
    isOnayAt: p.isOnayAt ?? null,
    stajOtomatikPasifAt: p.stajOtomatikPasifAt ?? null,
    isOtomatikPasifAt: p.isOtomatikPasifAt ?? null,
    stajTercihleri: stajOzeti(p) as string[],
    isTercihleri: isOzeti(p) as string[],
  };
}

/** Bir anahtarın çevrilmiş hâli; öteki aynen kalır (web'deki `yeni`). */
export function arayisYamasi(d: Pick<ArayisDurumu, 'stajArayan' | 'isArayan'>, hangi: ArayisTuru) {
  return {
    stajArayan: hangi === 'staj' ? !d.stajArayan : d.stajArayan,
    isArayan: hangi === 'is' ? !d.isArayan : d.isArayan,
  };
}

/**
 * Sunucu kaydı başarılı olduktan sonraki yerel durum: web'deki gibi açmak
 * onaydır (sunucu damgalıyor, ekranda da öyle görünsün), kapatmak onayı
 * siler; açılınca eski "otomatik kapandı" notu düşer.
 */
export function arayisSonrasi(d: ArayisDurumu, hangi: ArayisTuru, simdi: string): ArayisDurumu {
  const y = arayisYamasi(d, hangi);
  return hangi === 'staj'
    ? { ...d, ...y, stajOnayAt: y.stajArayan ? simdi : null, stajOtomatikPasifAt: y.stajArayan ? null : d.stajOtomatikPasifAt }
    : { ...d, ...y, isOnayAt: y.isArayan ? simdi : null, isOtomatikPasifAt: y.isArayan ? null : d.isOtomatikPasifAt };
}

/** Web'in arayisiGuncelle'si: yalnız iki boolean, yalnız kendi satırı. */
export async function arayisiGuncelle(
  kullaniciId: string,
  yama: { isArayan?: boolean; stajArayan?: boolean },
  istemci: SupabaseClient = supabaseAl(),
): Promise<void> {
  const govde: Record<string, boolean> = {};
  if (yama.isArayan !== undefined) govde.is_arayan = yama.isArayan;
  if (yama.stajArayan !== undefined) govde.staj_arayan = yama.stajArayan;
  if (Object.keys(govde).length === 0) return;
  const { error } = await istemci.from('student_profiles').update(govde).eq('id', kullaniciId);
  if (error) throw new Error(translateError(error.message));
}

/**
 * Anahtarı çevirir. Başarılıysa yeni durum, başarısızsa ESKİ durum ve
 * kullanıcı cümlesi (web'in metni). Fırlatmıyor: ekran tek yerden çizer.
 */
export async function arayisiCevir(
  kullaniciId: string,
  d: ArayisDurumu,
  hangi: ArayisTuru,
  istemci: SupabaseClient = supabaseAl(),
  simdi: () => string = () => new Date().toISOString(),
): Promise<{ durum: ArayisDurumu; hata: string | null }> {
  try {
    await arayisiGuncelle(kullaniciId, arayisYamasi(d, hangi), istemci);
    return { durum: arayisSonrasi(d, hangi, simdi()), hata: null };
  } catch {
    return { durum: d, hata: 'Kaydedilemedi. Bağlantını kontrol edip tekrar dene.' };
  }
}

/** "Hâlâ arıyorum": web'in arayisiOnayla'sı. Onay anını sunucu döndürür. */
export async function arayisiOnayla(tur: ArayisTuru, istemci: SupabaseClient = supabaseAl()): Promise<string> {
  const { data, error } = await istemci.rpc('arayisi_onayla', { p_tur: tur });
  if (error) throw new Error(translateError(error.message));
  const an = (data as { onay?: unknown } | null)?.onay;
  if (typeof an !== 'string') throw new Error('Onay kaydedilemedi.');
  return an;
}

/** Güncellik şeridi: web'in guncellik'i (30. gün soru, 45. gün kapanma). */
export function arayisGuncelligi(acik: boolean, onayAt: string | null, simdi = Date.now()): { durum: 'kapali' | 'guncel' | 'soru'; sonGun: Date | null } {
  return guncellik(acik, onayAt, simdi) as { durum: 'kapali' | 'guncel' | 'soru'; sonGun: Date | null };
}

/*
  "15.06.2027" — web'in gunAy'ı (toLocaleDateString tr-TR, Europe/Istanbul).
  Hermes'te Intl'e güvenilmediği için sabit +3 ile elle (bildirim.ts kararı).
*/
export function gunAyYil(d: Date | null): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  const t = new Date(d.getTime() + 3 * 60 * 60 * 1000);
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${iki(t.getUTCDate())}.${iki(t.getUTCMonth() + 1)}.${t.getUTCFullYear()}`;
}

/*
  RIZA METNİ — web'in ArayisKartlari PAYLASILAN sabitiyle BİREBİR.
  Anahtarın kendisi rıza; öğrenci neyin paylaşılacağını açmadan önce
  okuyabilmeli. Web'de şirkete yeni bir alan gidince önce o cümle
  genişliyor; buradaki kopyanın geride kalmaması arayis testinde web
  dosyası okunarak denetleniyor.
*/
export const PAYLASILAN =
  'profil fotoğrafın, adın, e-postan, okul ve bölümün, sınıfın, şehrin, ' +
  'hakkında yazdığın tanıtım, hedef rollerin, becerilerin, projelerin, ' +
  'varsa portföy/LinkedIn/GitHub adreslerin, CV yükleyip yüklemediğin ve ' +
  'açık arayışın için doldurduğun tercihler (staj türü, başlangıç tarihi, ' +
  'süre, iş türü, ilgilendiğin pozisyonlar, çalışma şekli)';
