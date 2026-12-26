/**
 * OTURUM İZLEYİCİSİ (26 Aralık 2026)
 *
 * Kullanıcı kararı: "Uygulamadan giriş yapıldığında, çıkış yapana kadar
 * hesaptan çıkmasın." Belirtecin süresi dolmuşken internet yoksa auth-js
 * oturumu null bildiriyor ama DEPODAN SİLMİYOR; ekran da "misafir" oluyordu.
 *
 * Kural: misafir yalnız SIGNED_OUT'ta ya da depoda gerçekten kayıt yokken.
 * Null bildirimde karar depoya soruluyor:
 *   · kayıt var        → kayıtlı kullanıcıyla 'giris' (rol null, ad ''); bağlantı
 *                        gelince TOKEN_REFRESHED ile kendini düzeltir
 *   · kayıt yok        → 'misafir' (sunucunun iptal ettiği oturumu auth-js siler)
 *   · depo okunamadı   → yeniden denenir; sonsuz 'yukleniyor' kalmaz
 *
 * Uygulamada TEK izleyici var (hesap.ts): her ekran kendi dinleyicisini
 * kursaydı bağlantısızken yeniden denemeler ekran sayısı kadar katlanırdı.
 * Oturumun kendisi (belirteçler) burada tutulmaz, yalnız kimlik ve e-posta.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Oturum, Rol } from './hesap';
import { girisliYaz } from './oturum-agi';
import type { DepoOkumasi } from './oturum-deposu';

export type KayitliOturum = { durum: 'var'; kullaniciId: string; eposta: string } | { durum: 'yok' } | { durum: 'okunamadi' };

/** auth-js belirteç yenilemeyi 30 sn'ye kadar deniyor; açılış o kadar boş ekran beklemesin. */
export const ACILIS_SINIRI = 2500;
const DEPO_DENEMELERI = [300, 700, 1500, 3000];
const PROFIL_DENEMELERI = [5000, 15000, 30000, 60000];

/** Depodaki kayıttan yalnız kimlik ve e-posta. Biçimi bozuksa auth-js de geçersiz sayıyor: 'yok'. */
export function kayitliOturumCoz(okuma: DepoOkumasi): KayitliOturum {
  if (okuma.durum !== 'var') return okuma;
  try {
    const k = JSON.parse(okuma.deger) as { refresh_token?: unknown; user?: { id?: unknown; email?: unknown } } | null;
    if (k?.refresh_token && typeof k.user?.id === 'string') {
      return { durum: 'var', kullaniciId: k.user.id, eposta: typeof k.user.email === 'string' ? k.user.email : '' };
    }
  } catch {
    /* bozuk kayıt: aşağıda yok sayılıyor */
  }
  return { durum: 'yok' };
}

/** profiles satırından rol ve ad; OKUNAMADIYSA null (satır yok ile karışmasın). */
export async function profilBilgisiOku(istemci: SupabaseClient, kullaniciId: string): Promise<{ rol: Rol | null; ad: string } | null> {
  try {
    const { data, error } = await istemci.from('profiles').select('role, full_name').eq('id', kullaniciId).maybeSingle();
    if (error) return null;
    const rol = data?.role === 'student' || data?.role === 'company' || data?.role === 'admin' ? data.role : null;
    return { rol, ad: (typeof data?.full_name === 'string' && data.full_name.trim()) || '' };
  } catch {
    return null;
  }
}

type Kisi = { id: string; eposta: string };
const ayni = (a: Oturum, b: Oturum) =>
  a.durum === b.durum &&
  (a.durum !== 'giris' || b.durum !== 'giris' || (a.kullaniciId === b.kullaniciId && a.eposta === b.eposta && a.ad === b.ad && a.rol === b.rol));

export function oturumIzleyicisi(istemci: SupabaseClient, kayitliOku: () => Promise<KayitliOturum>) {
  let simdi: Oturum = { durum: 'yukleniyor' };
  let kisi: Kisi | null = null;
  let depoOkunamadi = false;
  /* Kimlik değişince artar: eski kişinin geç dönen okuması yeni durumu ezmesin. */
  let nesil = 0;
  let okunuyor = false;
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const dinleyenler = new Set<() => void>();

  const yaz = (o: Oturum) => {
    if (ayni(simdi, o)) return;
    simdi = o;
    dinleyenler.forEach((f) => f());
  };
  const sonra = (ms: number, is: () => void) => {
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(is, ms);
  };
  const kimlikDegisti = (yeni: Kisi | null) => {
    nesil++;
    okunuyor = false;
    depoOkunamadi = false;
    kisi = yeni;
    girisliYaz(yeni !== null);
    clearTimeout(zamanlayici);
  };
  const bilgisizGiris = (k: Kisi) => {
    if (simdi.durum !== 'giris') yaz({ durum: 'giris', kullaniciId: k.id, eposta: k.eposta, ad: '', rol: null });
  };

  const misafirOl = () => {
    kimlikDegisti(null);
    yaz({ durum: 'misafir' });
  };

  const profiliYenile = async (deneme = 0) => {
    const k = kisi;
    if (!k || okunuyor) return;
    const n = nesil;
    okunuyor = true;
    const p = await profilBilgisiOku(istemci, k.id);
    if (n !== nesil) return;
    okunuyor = false;
    if (p) {
      clearTimeout(zamanlayici);
      yaz({ durum: 'giris', kullaniciId: k.id, eposta: k.eposta, ...p });
      return;
    }
    /* Okunamadı: bilinen rol ve ad korunuyor, bağlantı gelince yeniden okunuyor. */
    bilgisizGiris(k);
    sonra(PROFIL_DENEMELERI[Math.min(deneme, PROFIL_DENEMELERI.length - 1)], () => void profiliYenile(deneme + 1));
  };

  const oturumGeldi = (k: Kisi) => {
    if (kisi?.id !== k.id) {
      kimlikDegisti(k);
      /* Önceki durum (misafir ya da başka hesap) yeni kişinin ekranında bir an bile görünmesin. */
      yaz({ durum: 'yukleniyor' });
      sonra(ACILIS_SINIRI, () => bilgisizGiris(k));
    } else {
      kisi = k;
    }
    void profiliYenile();
  };

  const depoyaBak = async (deneme = 0) => {
    const n = nesil;
    const k = await kayitliOku().catch((): KayitliOturum => ({ durum: 'okunamadi' }));
    if (n !== nesil) return;
    if (k.durum === 'yok') return misafirOl();
    if (k.durum === 'okunamadi') {
      if (simdi.durum === 'giris') return;
      depoOkunamadi = true;
      /* Denemeler bitince ekran misafir gibi çiziliyor ama kayıt durduğu için denemek sürüyor. */
      if (deneme >= DEPO_DENEMELERI.length) yaz({ durum: 'misafir' });
      sonra(DEPO_DENEMELERI[deneme] ?? 30000, () => void depoyaBak(deneme + 1));
      return;
    }
    const kayitli = { id: k.kullaniciId, eposta: k.eposta };
    if (kisi?.id !== kayitli.id) kimlikDegisti(kayitli);
    bilgisizGiris(kayitli);
    /* Null, deponun bir an okunamamasından da gelmiş olabilir: auth-js'e bir kez daha okutuluyor. */
    const m = nesil;
    const sonuc = await istemci.auth.getSession().catch(() => null);
    const u = sonuc?.data.session?.user;
    if (u && m === nesil) oturumGeldi({ id: u.id, eposta: u.email ?? '' });
  };

  const { data } = istemci.auth.onAuthStateChange((olay, s) => {
    /* Bu geri çağrının içinde auth beklenmiyor: auth-js kendi kilidinde takılırdı. */
    if (olay === 'SIGNED_OUT') misafirOl();
    else if (s?.user) oturumGeldi({ id: s.user.id, eposta: s.user.email ?? '' });
    else void depoyaBak();
  });
  sonra(ACILIS_SINIRI, () => void depoyaBak());

  return {
    al: () => simdi,
    abone: (f: () => void) => {
      dinleyenler.add(f);
      return () => {
        dinleyenler.delete(f);
      };
    },
    /** Uygulama öne geldi: web'de değişmiş olabilecek rol ve ad ya da okunamamış depo yeniden okunur. */
    oneGeldi: () => {
      if (kisi) void profiliYenile();
      else if (depoOkunamadi) void depoyaBak(1);
    },
    /** Yerel oturum gitti ama auth-js SIGNED_OUT duyuramadı (cikisYap). */
    cikildi: misafirOl,
    birak: () => {
      nesil++;
      clearTimeout(zamanlayici);
      data.subscription.unsubscribe();
      dinleyenler.clear();
    },
  };
}
