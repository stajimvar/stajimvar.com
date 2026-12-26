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
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { kayitSonucu, mevcutHesapMetni, ogrenciKayitMetaVerisi, sifreSorunu, translateError } from '../ortak/ortak';
import { SITE_ADRESI } from './ilan-bicimi';
import { supabaseAl } from './istemci';

export type Rol = 'student' | 'company' | 'admin';
export type Oturum =
  | { durum: 'yukleniyor' }
  | { durum: 'misafir' }
  | { durum: 'giris'; kullaniciId: string; eposta: string; ad: string; rol: Rol | null };

const hata = (mesaj: string) => new Error(translateError(mesaj));

/** profiles satırından rol ve ad; okunamazsa rol null (oturum yine açık). */
async function profilBilgisi(istemci: SupabaseClient, oturum: Session): Promise<Oturum> {
  const { data } = await istemci.from('profiles').select('role, full_name').eq('id', oturum.user.id).maybeSingle();
  const rol = data?.role === 'student' || data?.role === 'company' || data?.role === 'admin' ? data.role : null;
  return {
    durum: 'giris',
    kullaniciId: oturum.user.id,
    eposta: oturum.user.email ?? '',
    ad: (typeof data?.full_name === 'string' && data.full_name.trim()) || '',
    rol,
  };
}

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
  return profilBilgisi(istemci, data.session);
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

export async function cikisYap(istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.auth.signOut();
  if (error) throw hata(error.message);
}

/** Geçerli oturum; giriş/çıkış olunca kendiliğinden güncellenir. */
export function useOturum(): Oturum {
  const [oturum, setOturum] = useState<Oturum>({ durum: 'yukleniyor' });
  useEffect(() => {
    const istemci = supabaseAl();
    let canli = true;
    const uygula = (s: Session | null) => {
      if (!s) {
        if (canli) setOturum({ durum: 'misafir' });
        return;
      }
      profilBilgisi(istemci, s).then(
        (o) => canli && setOturum(o),
        () => canli && setOturum({ durum: 'giris', kullaniciId: s.user.id, eposta: s.user.email ?? '', ad: '', rol: null }),
      );
    };
    istemci.auth.getSession().then(({ data }) => uygula(data.session));
    const { data } = istemci.auth.onAuthStateChange((_olay, s) => uygula(s));
    return () => {
      canli = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return oturum;
}
