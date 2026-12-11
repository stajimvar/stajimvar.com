/**
 * /api/eslesme-aboneligi?t=<token> — bölüme uygun ilan ve yeni burs
 * e-postalarını kapatır (20270305010000, scripts/eslesme-epostasi.mjs).
 *
 * GET  : giriş istemeden bir onay sayfası gösteriyor; yalnız düğmeye
 *        basılınca kapanıyor. Kurumsal posta tarayıcıları bağlantıları
 *        önceden açıyor; GET'te kapatmak, öğrencinin hiç tıklamadan
 *        abonelikten çıkması demek olurdu.
 * POST : kapatıyor. Posta istemcilerinin tek tık çıkışı (RFC 8058,
 *        List-Unsubscribe-Post) da buraya, token adreste olarak geliyor.
 *
 * TOKEN durumsuz HMAC; amacı `eslesme-eposta.v1`. Günlük özetin
 * (`ozet-abonelik.v1`) token'ı burada geçmiyor. Yetkisi tek bir şey:
 * `eslesme_epostasi_kapat_servis` — izni kapatır ve rıza kaydına yazar.
 * Tekrar çağrı güvenli, sonuç aynı.
 */

interface Ortam {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  OZET_ABONELIK_SIRRI?: string;
}

const AMAC = 'eslesme-eposta.v1';

const kacir = (d: string) =>
  d.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const sayfa = (baslik: string, icerik: string, durum = 200) =>
  new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<meta name="robots" content="noindex">` +
      `<title>${baslik} — StajımVar</title></head>` +
      `<body style="font:16px/1.6 system-ui;margin:0;background:#F9FAFB;color:#111827">` +
      `<main style="max-width:32rem;margin:12vh auto;padding:0 1rem">` +
      `<h1 style="font-size:1.25rem;font-weight:800">${baslik}</h1>` +
      icerik +
      `<p><a href="/" style="color:#1D4ED8;font-weight:700">StajımVar'a dön</a></p>` +
      `</main></body></html>`,
    {
      status: durum,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    }
  );

function zamanEsit(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i += 1) fark |= a[i] ^ b[i];
  return fark === 0;
}

function b64urlCoz(deger: string): Uint8Array {
  const temiz = deger.replace(/-/g, '+').replace(/_/g, '/');
  const ham = atob(temiz + '='.repeat((4 - (temiz.length % 4)) % 4));
  return Uint8Array.from(ham, (c) => c.charCodeAt(0));
}

export async function tokenDogrula(
  token: string,
  sir: string,
  simdi = Date.now()
): Promise<{ studentId: string } | { hata: 'bicim' | 'sure' | 'imza' }> {
  const parcalar = token.split('.');
  if (parcalar.length !== 3) return { hata: 'bicim' };
  const [studentId, bitisMetni, imzaMetni] = parcalar;
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) return { hata: 'bicim' };
  const bitis = Number(bitisMetni);
  if (!Number.isFinite(bitis)) return { hata: 'bicim' };
  if (bitis < Math.floor(simdi / 1000)) return { hata: 'sure' };

  const anahtar = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(sir),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const beklenen = new Uint8Array(
    await crypto.subtle.sign('HMAC', anahtar, new TextEncoder().encode(`${AMAC}.${studentId}.${bitis}`))
  );
  let gelen: Uint8Array;
  try {
    gelen = b64urlCoz(imzaMetni);
  } catch {
    return { hata: 'imza' };
  }
  if (!zamanEsit(beklenen, gelen)) return { hata: 'imza' };
  return { studentId };
}

const gecersiz = (hata: string) =>
  sayfa(
    'Bağlantı geçersiz',
    `<p>${
      hata === 'sure'
        ? 'Bu bağlantının süresi dolmuş. E-postaları <a href="/ayarlar/bildirimler">Bildirim ayarlarından</a> kapatabilirsin.'
        : 'Bu bağlantı geçersiz. E-postaları <a href="/ayarlar/bildirimler">Bildirim ayarlarından</a> kapatabilirsin.'
    }</p>`,
    400
  );

export const onRequestGet: PagesFunction<Ortam> = async ({ request, env }) => {
  if (!env.OZET_ABONELIK_SIRRI) return sayfa('Bir şey ters gitti', '<p>Sunucu yapılandırması eksik.</p>', 500);
  const token = new URL(request.url).searchParams.get('t') || '';
  const sonuc = await tokenDogrula(token, env.OZET_ABONELIK_SIRRI);
  if ('hata' in sonuc) return gecersiz(sonuc.hata);
  return sayfa(
    'İlan ve burs e-postalarını kapat',
    '<p>Bölümüne uygun yeni ilan ve yeni burs e-postalarını artık almak istemiyorsan aşağıdaki düğmeye bas. Site içindeki bildirimlerin sürer.</p>' +
      `<form method="post" action="/api/eslesme-aboneligi?t=${encodeURIComponent(kacir(token))}">` +
      '<button type="submit" style="font:700 15px system-ui;background:#2563EB;color:#fff;border:0;border-radius:10px;padding:10px 18px;cursor:pointer">E-postaları kapat</button>' +
      '</form>'
  );
};

export const onRequestPost: PagesFunction<Ortam> = async ({ request, env }) => {
  const adres = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const anahtar = env.SUPABASE_SERVICE_ROLE_KEY;
  const sir = env.OZET_ABONELIK_SIRRI;
  if (!adres || !anahtar || !sir) return sayfa('Bir şey ters gitti', '<p>Sunucu yapılandırması eksik.</p>', 500);

  const token = new URL(request.url).searchParams.get('t') || '';
  const sonuc = await tokenDogrula(token, sir);
  if ('hata' in sonuc) return gecersiz(sonuc.hata);

  const yanit = await fetch(`${adres}/rest/v1/rpc/eslesme_epostasi_kapat_servis`, {
    method: 'POST',
    headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_user: sonuc.studentId }),
  });
  if (!yanit.ok) {
    return sayfa('Bir şey ters gitti', '<p>Tercih kapatılamadı, biraz sonra tekrar dene.</p>', 502);
  }
  return sayfa(
    'İlan ve burs e-postaları kapatıldı',
    '<p>Bundan sonra bölümüne uygun ilan ve yeni burs e-postası göndermeyeceğiz. İstediğinde <a href="/ayarlar/bildirimler">Bildirim ayarlarından</a> yeniden açabilirsin.</p>'
  );
};
