/**
 * OTURUMU KORUYAN AĞ KATMANI (26 Aralık 2026)
 *
 * supabase istemcisinin fetch'i. İki iş:
 *
 * 1) BELİRTEÇ YENİLEMEDE GEÇİCİ RET ÇIKIŞ SAYILMASIN: auth-js 5xx'i zaten
 *    geçici sayıyor, ama 429'u ve otel/kafe ağının araya giren HTML sayfasını
 *    (JSON olmayan 4xx) gerçek ret sanıp oturumu siliyor. İkisi de 503'e
 *    çevriliyor. Sunucunun JSON'lu 4xx reddi (iptal edilmiş oturum) aynen geçer.
 *
 * 2) BELİRTEÇ YOKKEN KİŞİYE ÖZEL İSTEK MİSAFİR GİBİ GİTMESİN: supabase-js
 *    belirteç alamayınca isteği herkese açık anahtarla atıyor; RLS boş liste
 *    dönüyor ve ekran "başvurun yok" diyor. Girişli kişide bu yanlış: istek
 *    bağlantı hatası sayılıyor, ekranlar kendi hata cümlesini yazıyor.
 *    Herkese açık içerik (ilan, fırsat …) çalışmaya devam ediyor.
 *
 * İstek ve yanıt içeriği hiçbir yere yazılmaz.
 */
let girisli = false;
/** Ekranlar girişli kişiyi mi çiziyor (oturum-izleyici.ts). */
export const girisliYaz = (d: boolean): void => {
  girisli = d;
};

const ACIK_ICERIK =
  /\/rest\/v1\/(rpc\/get_published_listings|listings\b|opportunities\b|companies\b|sectors\b|discover_events\b|bolum_mesleki_alanlari\b)/;
const GECICI = new Set([408, 425, 429]);

export function oturumAgi(anahtar: string, ag: typeof fetch = (g, a) => fetch(g, a)): typeof fetch {
  return async (girdi, ayar) => {
    const adres = typeof girdi === 'string' ? girdi : girdi instanceof URL ? girdi.href : girdi.url;
    if (adres.includes('/auth/v1/token?grant_type=refresh_token')) {
      const yanit = await ag(girdi, ayar);
      const gercekRet = !GECICI.has(yanit.status) && (yanit.headers.get('content-type') ?? '').includes('json');
      return yanit.ok || yanit.status >= 500 || gercekRet ? yanit : new Response(null, { status: 503 });
    }
    if (girisli && !adres.includes('/auth/v1/') && !ACIK_ICERIK.test(adres)) {
      const yetki = new Headers(ayar?.headers).get('Authorization');
      if (!yetki || yetki === `Bearer ${anahtar}`) throw new TypeError('Network request failed');
    }
    return ag(girdi, ayar);
  };
}
