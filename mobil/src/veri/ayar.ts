/**
 * SUPABASE BAĞLANTI AYARI — AÇILIŞ KAPISI (mobil B2b, 12 Aralık 2026)
 *
 * Uygulama yalnız onaylı canlı Supabase adresine ve herkese açık
 * (publishable) anahtara bağlanır. Kurallar:
 *   · Servis anahtarı (sb_secret_… ya da role'ü service_role olan JWT)
 *     HİÇBİR koşulda kabul edilmez.
 *   · Yerel Supabase adresi ve yerel anon JWT'si YALNIZ geliştirme
 *     sürümünde (__DEV__) kabul edilir. Yerel adres listesi `__DEV__`
 *     dalında duruyor; küçültücü onu yayın paketinden atıyor (CI paket
 *     taraması bunu denetliyor).
 * Kural dışı ayarda uygulama açılmaz, Türkçe hata gösterir.
 */

/** Onaylı canlı adres (herkese açık bilgi; web de aynısını kullanıyor). */
export const CANLI_ADRES = 'https://gdumgdgwlfnohkaucfow.supabase.co';

/** Yalnız geliştirme: yerel Docker Supabase (emülatörden 10.0.2.2). */
const yerelAdresler = (): string[] =>
  __DEV__ ? ['http://10.0.2.2:54321', 'http://127.0.0.1:54321', 'http://localhost:54321'] : [];

export type Ayar = { adres: string; anahtar: string };

export class AyarHatasi extends Error {}

/** base64url → metin (atob'a bağlı kalmadan; yalnız ASCII JSON için). */
function base64UrlCoz(parca: string): string {
  const alfabe = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let bitler = 0;
  let deger = 0;
  let cikti = '';
  for (const k of parca.replace(/=+$/, '')) {
    const i = alfabe.indexOf(k);
    if (i < 0) throw new AyarHatasi('Bağlantı anahtarı okunamadı.');
    deger = (deger << 6) | i;
    bitler += 6;
    if (bitler >= 8) {
      bitler -= 8;
      cikti += String.fromCharCode((deger >> bitler) & 0xff);
    }
  }
  return cikti;
}

/** JWT ise içindeki rolü döndürür; JWT değilse null. */
export function jwtRolu(anahtar: string): string | null {
  const parcalar = anahtar.split('.');
  if (parcalar.length !== 3 || !parcalar[0].startsWith('eyJ')) return null;
  try {
    const govde = JSON.parse(base64UrlCoz(parcalar[1])) as { role?: unknown };
    return typeof govde.role === 'string' ? govde.role : '';
  } catch {
    return '';
  }
}

export function ayariDogrula(adres: string | undefined, anahtar: string | undefined, gelistirme: boolean): Ayar {
  const a = (adres ?? '').trim().replace(/\/+$/, '');
  const k = (anahtar ?? '').trim();
  if (!a || !k) throw new AyarHatasi('Uygulama yapılandırması eksik.');

  /* Servis anahtarı: her sürümde, her koşulda ret. */
  if (k.startsWith('sb_secret_')) throw new AyarHatasi('Uygulama yapılandırması geçersiz.');
  const rol = jwtRolu(k);
  if (rol === 'service_role') throw new AyarHatasi('Uygulama yapılandırması geçersiz.');

  const canli = a === CANLI_ADRES;
  const yerel = gelistirme && yerelAdresler().includes(a);
  if (!canli && !yerel) throw new AyarHatasi('Uygulama yapılandırması geçersiz.');

  const publishable = /^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(k);
  /* Yerel Docker'ın anon JWT'si yalnız geliştirmede ve yalnız yerel adreste. */
  const yerelAnon = gelistirme && yerel && rol === 'anon';
  if (!publishable && !yerelAnon) throw new AyarHatasi('Uygulama yapılandırması geçersiz.');

  return { adres: a, anahtar: k };
}

/**
 * Adres yerel Docker Supabase mı? Geliştirme sınama ekranları yalnız yerelde
 * çalışır; canlıya bağlı bir geliştirme sürümünde reddeder (güvenlik incelemesi).
 */
export function yerelAdresMi(adres: string): boolean {
  return yerelAdresler().includes(adres.trim().replace(/\/+$/, ''));
}

/** supabase-js'in kullandığı oturum anahtarı: sb-<ilk ana bilgisayar etiketi>-auth-token. */
export function oturumAnahtari(adres: string): string {
  const ana = adres.replace(/^https?:\/\//, '').split(/[/:]/)[0];
  return `sb-${ana.split('.')[0]}-auth-token`;
}
