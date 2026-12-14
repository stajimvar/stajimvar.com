#!/usr/bin/env node
/**
 * BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI
 * (20270305010000, güçlendirme 20270314010000)
 *
 * İKİ TÜR E-POSTA, AYNI İZİN VE AYNI ÇIKIŞ BAĞLANTISI:
 *
 * GÜNLÜK ÖZET (varsayılan)
 * 1) `eslesme_epostalarini_hazirla` bugünün koşularını yazar (izinli,
 *    e-postası doğrulanmış öğrenci; günde en çok bir e-posta; aynı kalem
 *    bir öğrenciye bir kez; en çok 5 ilan, şirketin doğrudan açtığı başta).
 * 2) Kuyruktan alınan her koşu Resend ile gönderilir, sonra işaretlenir.
 *
 * ANLIK (--anlik)
 *    Şirketin StajımVar'da kendisi açtığı ilan, alanı eşleşen öğrenciye
 *    tek ilanlı e-postayla gider (`eslesme_anlik_*`). Öğrenci başına
 *    günde en çok bir. Giden ilan günlük özette tekrar çıkmaz.
 *
 * ZAMANLAMA SUPABASE'DE (20270315010000): asıl gönderici pg_cron'un
 * çağırdığı supabase/functions/eslesme-tetik. Bu betik GitHub'da elle
 * çalıştırılan yedek; şablonlar ortak (supabase/functions/_shared/eslesme-sablon.mjs).
 *
 * GECE GÖNDERİM YOK: kuyruklar İstanbul saatiyle 08:00–20:59 dışında boş
 * dönüyor (GitHub zamanlaması saatlerce gecikebiliyor).
 *
 * İÇERİK SABİT: kalemler satırda (jsonb). Yeniden denemede aynı gövde,
 * aynı Idempotency-Key (tür + kişi + gün + run_id).
 *
 * ABONELİKTEN ÇIKMA: her e-postada tek tıkla çıkma bağlantısı ve
 * List-Unsubscribe başlıkları (RFC 8058). Token durumsuz HMAC, amacı
 * `eslesme-eposta.v1`; günlük özetin token'ı burada geçmiyor (ve tersi).
 *
 * GÖNDEREN: ESLESME_FROM (öğrenci e-postaları için ayrı alt alan adı,
 * ör. "StajımVar <ilan@bildirim.stajimvar.com>"), yoksa RESEND_FROM.
 *
 * HIZ: Resend'in varsayılan sınırı saniyede 2 istek; gönderimler arasında
 * 600 ms bekleniyor.
 *
 *   node scripts/eslesme-epostasi.mjs                 günlük özet: hazırla + gönder
 *   node scripts/eslesme-epostasi.mjs --anlik         anlık e-posta: hazırla + gönder
 *   node scripts/eslesme-epostasi.mjs [--anlik] --kuru  yalnız say (yazmaz, göndermez)
 */

import {
  TURLER,
  idempotencyAnahtari,
  resendGovdesi,
  abonelikTokeni,
  VARSAYILAN_GONDEREN,
} from '../supabase/functions/_shared/eslesme-sablon.mjs';

/* Şablonlar Supabase'deki gönderici (eslesme-tetik) ile ORTAK; testler buradan okuyor. */
export {
  SITE,
  AMAC,
  ILETISIM,
  kacir,
  guvenliBaglanti,
  konuKur,
  abonelikTokeni,
  cikisAdresi,
  govdeKur,
  duzMetinKur,
  tarihYaz,
  anlikKonuKur,
  anlikGovdeKur,
  anlikDuzMetinKur,
} from '../supabase/functions/_shared/eslesme-sablon.mjs';

const ADRES = process.env.SUPABASE_URL;
const ANAHTAR = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND = process.env.RESEND_API_KEY;
const GONDEREN = process.env.ESLESME_FROM || process.env.RESEND_FROM || VARSAYILAN_GONDEREN;
const ABONELIK_SIRRI = process.env.OZET_ABONELIK_SIRRI;
const PARTI = Number(process.env.ESLESME_EPOSTA_PARTI || 100);
const BEKLEME_MS = 600;

const kuru = process.argv.includes('--kuru');
const anlik = process.argv.includes('--anlik');

// GÖNDERİM ------------------------------------------------------------------------

async function rpc(ad, govde) {
  const y = await fetch(`${ADRES}/rest/v1/rpc/${ad}`, {
    method: 'POST',
    headers: { apikey: ANAHTAR, Authorization: `Bearer ${ANAHTAR}`, 'content-type': 'application/json' },
    body: JSON.stringify(govde ?? {}),
  });
  if (!y.ok) throw new Error(`${ad}: HTTP ${y.status} ${(await y.text()).slice(0, 300)}`);
  const metin = await y.text();
  return metin ? JSON.parse(metin) : null;
}

async function gonder(tur, k) {
  const token = await abonelikTokeni(k.student_id, ABONELIK_SIRRI);
  const y = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND}`,
      'content-type': 'application/json',
      'Idempotency-Key': idempotencyAnahtari(tur, k),
    },
    body: JSON.stringify(resendGovdesi(tur, k, token, GONDEREN)),
  });
  if (!y.ok) {
    const ham = (await y.text()).slice(0, 200).replace(/Bearer\s+\S+/gi, 'Bearer ***');
    throw new Error(`Resend HTTP ${y.status}: ${ham}`);
  }
}

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const eksik = [];
  if (!ADRES) eksik.push('SUPABASE_URL');
  if (!ANAHTAR) eksik.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!kuru && !RESEND) eksik.push('RESEND_API_KEY');
  if (!kuru && !ABONELIK_SIRRI) eksik.push('OZET_ABONELIK_SIRRI');
  if (eksik.length) {
    console.error(`::error::Ortam değişkenleri eksik: ${eksik.join(', ')}`);
    process.exit(1);
  }

  const tur = anlik ? TURLER.anlik : TURLER.ozet;
  console.log(`Tür: ${anlik ? 'anlık (şirketin doğrudan açtığı ilan)' : 'günlük özet'}`);

  const hazirlik = await rpc(tur.hazirla, { p_kuru: kuru });
  console.log(`Hazırlık: ${Object.entries(hazirlik ?? {}).map(([a, d]) => `${a}: ${d}`).join(' · ')}`);
  if (kuru) return;

  const kosular = await rpc(tur.kuyruk, { p_adet: PARTI, p_kilit_dakika: 15 });
  if (!kosular?.length) {
    console.log('Kuyruk boş (ya da gönderim saati dışında).');
    return;
  }
  let basarili = 0;
  let basarisiz = 0;
  for (const k of kosular) {
    try {
      await gonder(tur, k);
      await rpc(tur.isaretle, { p_student: k.student_id, p_gun: k.gun, p_basarili: true });
      basarili += 1;
    } catch (hata) {
      basarisiz += 1;
      const mesaj = hata instanceof Error ? hata.message : String(hata);
      console.log(`  BAŞARISIZ ${String(k.student_id).slice(0, 8)}: ${mesaj}`);
      await rpc(tur.isaretle, { p_student: k.student_id, p_gun: k.gun, p_basarili: false, p_hata: mesaj }).catch((e) =>
        console.error(`::warning::Hata işaretlenemedi: ${e.message}`),
      );
    }
    await bekle(BEKLEME_MS);
  }
  console.log(`Sonuç: ${basarili} gönderildi, ${basarisiz} başarısız.`);
  if (basarisiz > 0 && basarili === 0) process.exit(1);
}

if (process.argv[1]?.endsWith('eslesme-epostasi.mjs')) {
  main().catch((hata) => {
    console.error(`::error::Eşleşme e-postası: ${hata.message}`);
    process.exit(1);
  });
}
