/**
 * HESABIMI SİL (mobil Y1) — web src/lib/hesap-silme.ts'in ince kopyası
 *
 * Web dosyası tarayıcı istemcisine bağlı, buraya içe alınamıyor; çağrı,
 * sonuç türleri ve hata cümleleri web'le birebir aynı tutuluyor. İş
 * sunucuda (`hesap-sil` kenar işlevi): kimlik oturumdan alınıyor, yönetici
 * ve şirketin tek sahibi orada 409 ile reddediliyor. İstemci yalnız açık
 * onayı ("SİL") gönderiyor; ekrandaki rol notu yalnız bilgi.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAl } from './istemci';

export const SILME_ONAYI = 'SİL';

export type HesapSilmeSonucu =
  | { ok: true; eposta: boolean }
  | { ok: false; kod: 'son-sahip'; sirketler: string[] }
  | { ok: false; kod: 'yonetici' | 'oturum-yok' | 'ag' | 'hata' | 'kismi' };

/*
  Sunucu (hesap-sil) dosyaları silmeye başlamadan önce düşen hatalar:
  bunlarda gerçekten hiçbir şey değişmedi. Ötekilerde (dosya-silinemedi,
  hazirlik-hatasi, silinemedi) ya da kodu okunamayan yanıtta işin bir
  kısmı yapılmış olabilir; "değişmedi" denmez.
*/
const DEGISIKLIKSIZ = new Set(['onay-yok', 'kontrol-hatasi', 'dosya-listesi', 'yontem']);

/*
  Yanıt alınamadı ya da belirsizse hesabın sunucuda durup durmadığı
  soruluyor. Silinmiş kullanıcının eldeki jetonuyla getUser 403
  user_not_found döner (yerel Supabase'te ölçüldü). true: silinmiş;
  false: duruyor; null: öğrenilemedi.
*/
async function hesapSilindiMi(istemci: SupabaseClient): Promise<boolean | null> {
  try {
    const { data, error } = await istemci.auth.getUser();
    if (data?.user) return false;
    return (error as { code?: string } | null)?.code === 'user_not_found' ? true : null;
  } catch {
    return null;
  }
}

/*
  "sil" yazan da onaylamış sayılsın (web toLocaleUpperCase('tr-TR')).
  Hermes'in yerel ayara duyarlı büyütmesine güvenilmiyor: düz toUpperCase
  "i"yi "I" yapar ve "SİL" hiç tutmaz; Türkçe i/ı elle çevriliyor.
*/
export function onayYazildiMi(yazi: string): boolean {
  return yazi.trim().replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase() === SILME_ONAYI;
}

export async function hesabimiSil(istemci: SupabaseClient = supabaseAl()): Promise<HesapSilmeSonucu> {
  const sonuc = await silmeIstegi(istemci);
  if (sonuc.ok || (sonuc.kod !== 'ag' && sonuc.kod !== 'oturum-yok' && sonuc.kod !== 'kismi')) return sonuc;
  /*
    Silme sunucuda tamamlanmış ama yanıt telefona ulaşmamış olabilir
    (bağlantı koptu, zaman aşımı; yeniden denemede 401). Hesap yoksa
    sonuç başarıdır ve oturum telefonda kapatılır. Bilgi e-postasının
    gidip gitmediği bilinmiyor; ekran o cümleyi kurmaz.
  */
  if ((await hesapSilindiMi(istemci)) !== true) return sonuc;
  await istemci.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return { ok: true, eposta: false };
}

async function silmeIstegi(istemci: SupabaseClient): Promise<HesapSilmeSonucu> {
  let sonuc: { data: unknown; error: unknown };
  try {
    sonuc = await istemci.functions.invoke('hesap-sil', { body: { onay: SILME_ONAYI } });
  } catch {
    return { ok: false, kod: 'ag' };
  }
  const { data, error } = sonuc;
  if (error) {
    /* fetch hiç yanıt almadı: sunucunun ne yaptığı bilinmiyor, "değişmedi" denemez. */
    if ((error as { name?: string }).name === 'FunctionsFetchError') return { ok: false, kod: 'ag' };
    /* 409/401 gövdesi hata nesnesinin bağlamında; kod oradan okunuyor (web'le aynı). */
    let govde: { kod?: string; sirketler?: string[] } = {};
    try {
      const baglam = (error as { context?: Response }).context;
      if (baglam && typeof baglam.json === 'function') govde = await baglam.json();
    } catch {
      /* gövde okunamadı: genel hata */
    }
    if (govde.kod === 'son-sahip') return { ok: false, kod: 'son-sahip', sirketler: govde.sirketler ?? [] };
    if (govde.kod === 'yonetici') return { ok: false, kod: 'yonetici' };
    if (govde.kod === 'oturum-yok') return { ok: false, kod: 'oturum-yok' };
    return { ok: false, kod: govde.kod && DEGISIKLIKSIZ.has(govde.kod) ? 'hata' : 'kismi' };
  }
  const d = (data ?? {}) as { ok?: boolean; eposta?: boolean };
  if (!d.ok) return { ok: false, kod: 'kismi' };
  /*
    Sunucuda hesap yok; eldeki jeton geçersiz. Yerel kapsam: global çıkış
    silinmiş kullanıcı için sunucuya gidip hata dönebilir, yerel ise
    SecureStore'daki oturumu her durumda temizliyor (web'le aynı).
  */
  await istemci.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return { ok: true, eposta: Boolean(d.eposta) };
}

/** Kullanıcıya gösterilen hata cümlesi; kod ekrana basılmıyor. İlk üçü ve sonuncusu web'le aynı. */
export function silmeHataMetni(s: Exclude<HesapSilmeSonucu, { ok: true }>): string {
  if (s.kod === 'son-sahip') {
    const ad = s.sirketler.join(', ');
    return `${ad || 'Şirketinin'} tek sahibi sensin. Hesabını silmeden önce şirket yönetimini ekipten birine devret ya da iletisim@stajimvar.com adresine yaz.`;
  }
  if (s.kod === 'yonetici') return 'Yönetici hesabı buradan silinemez.';
  if (s.kod === 'oturum-yok') return 'Oturumun düşmüş. Yeniden giriş yapıp tekrar dene.';
  if (s.kod === 'ag') return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene.';
  if (s.kod === 'kismi') {
    return 'Hesabın silinemedi, ama yüklediğin bazı dosyalar (CV, fotoğraf, paylaşım görselleri) silinmiş olabilir. Yeniden dene; sorun sürerse iletisim@stajimvar.com adresine yaz.';
  }
  return 'Hesabın silinemedi; hiçbir şey değişmedi. Biraz sonra yeniden dene ya da iletisim@stajimvar.com adresine yaz.';
}

/** Web HesapSilmePenceresi'ndeki liste; öğrenci / şirket üyesi ayrımı aynı. */
export function silinecekler(tur: 'ogrenci' | 'sirket'): string[] {
  return tur === 'sirket'
    ? [
        'Giriş hesabın ve profilin',
        'Şirket ekibindeki üyeliğin (şirket sayfası ve ilanlar şirkette kalır)',
        'Aday notların ve değerlendirmelerin şirkette kalır; adın onlardan kaldırılır',
        'Mesajların, paylaşımların ve bildirimlerin',
      ]
    : [
        'Giriş hesabın ve profilin',
        'CV’n, fotoğrafın ve yüklediğin dosyalar',
        'Bütün başvuruların — başvurduğun şirketler de artık göremez',
        'Paylaşımların, mesajların, bağlantıların ve kaydettiklerin',
      ];
}
