import { rozetSlugu, rozetSvg } from '../../src/lib/isveren-rozeti.mjs';

/*
  /rozet/<slug>.svg — İŞVEREN ROZETİ (27 Aralık 2026)

  Yalnız `companies.verified` true olan şirkete rozet çiziliyor; öteki her
  durumda 404 (olmayan şirket, doğrulanmamış şirket, bozuk adres). Gerekçe
  src/lib/isveren-rozeti.mjs başında.

  ANONİM ANAHTAR: `name`, `slug`, `verified` herkese açık sütunlar
  (20261016010000). Servis anahtarı burada KULLANILMIYOR. Anahtar ortamda
  yoksa derlemenin yazdığı `/_onrender/supabase-genel.json` okunuyor
  (orta katmandakiyle aynı yol).

  ÖNBELLEK: doğrulanmış rozet bir gün (CDN bir saat); 404 kısa, doğrulama
  yeni gelen şirket uzun beklemesin. Supabase okunamazsa 503 + no-store:
  geçici hata 404 diye önbelleğe girmesin.
*/

interface Ortam {
  ASSETS: { fetch: (istek: Request) => Promise<Response> };
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

async function supabaseAyari(env: Ortam, istekAdresi: string): Promise<{ taban?: string; anahtar?: string }> {
  const taban = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const anahtar = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (taban && anahtar) return { taban, anahtar };
  try {
    const cevap = await env.ASSETS.fetch(new Request(new URL('/_onrender/supabase-genel.json', istekAdresi).toString()));
    if (cevap.ok) {
      const veri = (await cevap.json()) as { url?: string; anonKey?: string };
      return { taban: veri.url, anahtar: veri.anonKey };
    }
  } catch {
    /* Ayar okunamadı: aşağıda 503. */
  }
  return {};
}

const bulunamadi = () =>
  new Response('Rozet bulunamadı.', {
    status: 404,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'x-robots-tag': 'noindex',
    },
  });

const gecici = () =>
  new Response('Rozet şu anda yüklenemiyor.', {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });

export const onRequestGet: PagesFunction<Ortam> = async ({ request, env, params }) => {
  const parca = Array.isArray(params.ad) ? params.ad.join('/') : params.ad;
  const slug = rozetSlugu(parca);
  if (!slug) return bulunamadi();

  const { taban, anahtar } = await supabaseAyari(env, request.url);
  if (!taban || !anahtar) return gecici();

  let satir: { name?: string; verified?: boolean } | undefined;
  try {
    const cevap = await fetch(
      `${taban}/rest/v1/companies?slug=eq.${encodeURIComponent(slug)}&select=name,verified&limit=1`,
      { headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, Accept: 'application/json' } },
    );
    if (!cevap.ok) return gecici();
    satir = ((await cevap.json()) as Array<{ name?: string; verified?: boolean }>)[0];
  } catch {
    return gecici();
  }

  if (!satir || satir.verified !== true || !satir.name) return bulunamadi();

  return new Response(rozetSvg(satir.name), {
    status: 200,
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=86400, s-maxage=3600',
      'x-robots-tag': 'noindex',
      /* SVG bir belge: içinde betik çalışmasın (rozetimizde yok, yine de kapalı). */
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
};
