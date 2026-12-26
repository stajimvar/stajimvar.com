/**
 * HESAP — GİRİŞ, KAYIT, ŞİFRE SIFIRLAMA, ÇIKIŞ (mobil B4-1)
 *
 * Web'in Supabase Auth sistemi; ikinci bir kimlik doğrulama yok. İstemci
 * B2b'deki supabaseAl() (oturum SecureStore'da, B2a).
 * · Kayıt meta verisi, KVKK sürümü, şifre kuralı ve hata çevirisi web'le
 *   aynı modülden (lib/auth-sozlesmesi.mjs). profiles ve student_profiles
 *   satırlarını handle_new_user tetikleyicisi açıyor; rol DAİMA 'student'.
 * · E-posta doğrulama ve yeni şifre belirleme bağlantıları web'e gider
 *   (stajimvar.com); uygulamada ayrı yönlendirme ayarı gerekmez.
 * · Ham hata gösterilmez; Supabase mesajı web'deki gibi Türkçeleştirilir.
 */
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { kayitSonucu, mevcutHesapMetni, ogrenciKayitMetaVerisi, sifreSorunu, translateError } from '../ortak/ortak';
import { SITE_ADRESI } from './ilan-bicimi';
import { kayitliOturumOku, supabaseAl } from './istemci';
import { oturumIzleyicisi, profilBilgisiOku } from './oturum-izleyici';

export type Rol = 'student' | 'company' | 'admin';
export type Oturum =
  | { durum: 'yukleniyor' }
  | { durum: 'misafir' }
  | { durum: 'giris'; kullaniciId: string; eposta: string; ad: string; rol: Rol | null };

const hata = (mesaj: string) => new Error(translateError(mesaj));

/*
  E-POSTADAKİ GÖRÜNMEZ KARAKTERLER (14 Aralık 2026)

  Android emülatöründe yapılan girişte e-posta değerinde görünmez bir NUL
  (\u0000) vardı (Postgres günlüğü: "invalid byte sequence 0x00",
  e-posta parametresi). Supabase Auth bunu veritabanına sorunca 500
  "Database error querying schema" dönüyor; çeviride karşılığı olmadığı
  için ekran "Bir sorun oluştu" diyordu ve doğru şifre de girmiyordu.
  Denetim karakterleri ve sıfır genişlikli boşluklar e-posta adresinde
  geçerli olamaz; istekten önce ayıklanıyor. Şifreye dokunulmuyor.
*/
const GORUNMEZ = /[\u0000-\u001F\u007F​-‍⁠﻿]/g;
export const epostaTemizle = (eposta: string): string => eposta.replace(GORUNMEZ, '').trim();

/** Boş alan cümlesi; ikisi de doluysa null. Web'de bunu tarayıcının `required` denetimi yapıyor. */
export const girisEksigi = (eposta: string, sifre: string): string | null =>
  !epostaTemizle(eposta) ? 'E-postanı yaz.' : !sifre ? 'Şifreni yaz.' : null;

export async function girisYap(eposta: string, sifre: string, istemci = supabaseAl()): Promise<Oturum> {
  const { data, error } = await istemci.auth.signInWithPassword({ email: epostaTemizle(eposta), password: sifre });
  if (error || !data.session) throw hata(error?.message ?? '');
  const { id, email } = data.session.user;
  /* Profil okunamazsa rol null: oturum yine açık. */
  const profil = (await profilBilgisiOku(istemci, id)) ?? { rol: null, ad: '' };
  return { durum: 'giris', kullaniciId: id, eposta: email ?? '', ...profil };
}

export type KayitSonucu = { dogrulamaGerekli: boolean; mevcutHesapMesaji: string | null };

export async function kayitOl(
  girdi: { ad: string; eposta: string; sifre: string; pazarlamaIzni: boolean },
  istemci = supabaseAl(),
): Promise<KayitSonucu> {
  if (!girdi.ad.trim()) throw new Error('Adını ve soyadını yaz.');
  const sorun = sifreSorunu(girdi.sifre);
  if (sorun) throw new Error(sorun);
  const { data, error } = await istemci.auth.signUp({
    email: epostaTemizle(girdi.eposta),
    password: girdi.sifre,
    options: { data: ogrenciKayitMetaVerisi({ fullName: girdi.ad, marketingConsent: girdi.pazarlamaIzni }) },
  });
  if (error) throw hata(error.message);
  const durum = kayitSonucu(data.user);
  return {
    dogrulamaGerekli: !data.session,
    /* Kayıtlı e-postada Supabase hata dönmüyor; "hesabın oluşturuldu" denmez (web'le aynı). */
    mevcutHesapMesaji: durum === 'yeni' ? null : mevcutHesapMetni(durum, false),
  };
}

/** Yeni şifre bağlantısı web'deki sayfaya gider (web'deki sendPasswordReset ile aynı adres). */
export async function sifreSifirlamaIste(eposta: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.auth.resetPasswordForEmail(epostaTemizle(eposta),{ redirectTo: `${SITE_ADRESI}/sifre-yenile` });
  if (error) throw hata(error.message);
}

/**
 * Yalnız BU cihazdan çıkar (scope 'local', 26 Aralık 2026): varsayılan 'global'
 * kişinin sitedeki ve öteki telefonundaki oturumunu da kapatıyordu.
 *
 * auth-js yerel oturumu sunucuya sormadan önce siliyor; çevrimdışıyken hata
 * dönse de kişi çıkmış oluyor. Hata yalnız kayıt gerçekten duruyorsa söyleniyor.
 */
export async function cikisYap(istemci = supabaseAl(), kayitliOku = kayitliOturumOku): Promise<void> {
  const mesaj = await istemci.auth.signOut({ scope: 'local' }).then(
    ({ error }) => error?.message ?? null,
    (e: unknown) => (e instanceof Error ? e.message : ''),
  );
  if (mesaj !== null && (await kayitliOku()).durum !== 'yok') throw hata(mesaj);
  izleyici?.cikildi();
}

let izleyici: ReturnType<typeof oturumIzleyicisi> | null = null;
function izleyiciAl() {
  if (!izleyici) {
    izleyici = oturumIzleyicisi(supabaseAl(), kayitliOturumOku);
    AppState.addEventListener('change', (durum) => {
      if (durum === 'active') izleyici?.oneGeldi();
    });
  }
  return izleyici;
}

/** Geçerli oturum; giriş/çıkış olunca kendiliğinden güncellenir. Kural: oturum-izleyici.ts. */
export function useOturum(): Oturum {
  const i = izleyiciAl();
  return useSyncExternalStore(i.abone, i.al, i.al);
}
