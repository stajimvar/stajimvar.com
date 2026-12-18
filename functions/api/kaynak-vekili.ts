/**
 * /api/kaynak-vekili — ilan tarayıcısının bazı kaynaklara giden isteği.
 *
 * Workday, Workable ve Novartis GitHub Actions adreslerinden gelen
 * isteklere 429/403 veriyor; tarayıcı bu kaynaklara isteği buradan,
 * Cloudflare'in çıkışından gönderiyor. Kural ve izin listesi
 * src/lib/kaynak-vekili.mjs içinde.
 *
 * Kullanım (yalnız tarayıcı):
 *   GET|POST /api/kaynak-vekili?u=<hedef adres>
 *   x-vekil-anahtar: <KAYNAK_VEKIL_ANAHTARI>
 *   (POST'ta gövde ve content-type hedefe aynen iletilir)
 *
 * Anahtar yoksa ya da tutmazsa 401; hedef izinli değilse 400. Hedefin
 * durum kodu ve gövdesi olduğu gibi döner (429'u tarayıcı görsün diye).
 * Önbellek yok; hiçbir şey kaydedilmiyor, anahtar ve hedef yanıtı
 * günlüğe yazılmıyor.
 */
import {
  anahtarEsit,
  vekilHedefiIzinli,
  VEKIL_GOVDE_SINIRI,
  VEKIL_YANIT_SINIRI,
  VEKIL_ZAMAN_ASIMI_MS,
} from '../../src/lib/kaynak-vekili.mjs';

interface Ortam {
  KAYNAK_VEKIL_ANAHTARI?: string;
}

const hata = (mesaj: string, durum: number) =>
  new Response(JSON.stringify({ hata: mesaj }), {
    status: durum,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const onRequest: PagesFunction<Ortam> = async ({ request, env }) => {
  if (request.method !== 'GET' && request.method !== 'POST') return hata('Yöntem desteklenmiyor', 405);

  const beklenen = env.KAYNAK_VEKIL_ANAHTARI;
  if (!beklenen) return hata('Vekil yapılandırılmamış', 503);
  if (!anahtarEsit(request.headers.get('x-vekil-anahtar') ?? '', beklenen)) return hata('Yetkisiz', 401);

  const hedef = new URL(request.url).searchParams.get('u') ?? '';
  if (!vekilHedefiIzinli(hedef)) return hata('Hedef izinli değil', 400);

  const basliklar = new Headers();
  basliklar.set('accept', request.headers.get('accept') ?? '*/*');
  basliklar.set('accept-language', request.headers.get('accept-language') ?? 'tr-TR,tr;q=0.9,en;q=0.8');
  basliklar.set('user-agent', request.headers.get('x-vekil-ua') ?? 'StajimVarJobs/1.0 (+https://stajimvar.com)');

  let govde: ArrayBuffer | undefined;
  if (request.method === 'POST') {
    govde = await request.arrayBuffer();
    if (govde.byteLength > VEKIL_GOVDE_SINIRI) return hata('Gövde çok büyük', 413);
    basliklar.set('content-type', request.headers.get('content-type') ?? 'application/json');
  }

  let yanit: Response;
  try {
    yanit = await fetch(hedef, {
      method: request.method,
      headers: basliklar,
      body: govde,
      redirect: 'follow',
      signal: AbortSignal.timeout(VEKIL_ZAMAN_ASIMI_MS),
    });
  } catch {
    return hata('Hedefe ulaşılamadı', 502);
  }

  /* Yönlendirme izin listesi dışına çıktıysa gövde verilmiyor. */
  if (!vekilHedefiIzinli(yanit.url || hedef)) return hata('Yönlendirme izinli değil', 502);

  const icerik = await yanit.arrayBuffer();
  if (icerik.byteLength > VEKIL_YANIT_SINIRI) return hata('Yanıt çok büyük', 502);

  const cikis = new Headers({ 'cache-control': 'no-store', 'x-vekil-hedef-durum': String(yanit.status) });
  const tur = yanit.headers.get('content-type');
  if (tur) cikis.set('content-type', tur);
  const bekle = yanit.headers.get('retry-after');
  if (bekle) cikis.set('retry-after', bekle);
  return new Response(icerik, { status: yanit.status, headers: cikis });
};
