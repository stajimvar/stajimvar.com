#!/usr/bin/env node
/**
 * BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI (20270305010000)
 *
 * 1) `eslesme_epostalarini_hazirla` bugünün koşularını yazar (izinli,
 *    e-postası doğrulanmış öğrenci; günde en çok bir e-posta; aynı kalem
 *    bir öğrenciye bir kez).
 * 2) Kuyruktan alınan her koşu Resend ile gönderilir, sonra işaretlenir.
 *
 * İÇERİK SABİT: ilanlar ve burslar koşu satırında (jsonb). Yeniden
 * denemede aynı gövde, aynı Idempotency-Key (kişi + gün + run_id).
 *
 * ABONELİKTEN ÇIKMA: her e-postada tek tıkla çıkma bağlantısı ve
 * List-Unsubscribe başlıkları (RFC 8058). Token durumsuz HMAC, amacı
 * `eslesme-eposta.v1`; günlük özetin token'ı burada geçmiyor (ve tersi).
 *
 * SAAT: yalnız İstanbul saatiyle 08.00-21.00 arasında gönderiliyor. Ölçüldü
 * (14 Aralık 2026): GitHub zamanlı işleri saatlerce geciktiriyor; e-posta
 * 01.05 ve 00.28'de gitti. Pencere dışındaki çalışma hiçbir şey hazırlamadan
 * çıkıyor; 72 saatlik pencere ve teslim defteri sayesinde ilan kaçmıyor,
 * pencere içindeki ilk çalışma gönderiyor.
 *
 * HIZ: Resend'in varsayılan sınırı saniyede 2 istek; gönderimler arasında
 * 600 ms bekleniyor.
 *
 *   node scripts/eslesme-epostasi.mjs           hazırla + gönder
 *   node scripts/eslesme-epostasi.mjs --kuru    yalnız say (hiçbir şey yazmaz, göndermez)
 */

const ADRES = process.env.SUPABASE_URL;
const ANAHTAR = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND = process.env.RESEND_API_KEY;
const GONDEREN = process.env.RESEND_FROM || 'StajımVar <basvuru@stajimvar.com>';
const ABONELIK_SIRRI = process.env.OZET_ABONELIK_SIRRI;
export const SITE = 'https://stajimvar.com';
export const AMAC = 'eslesme-eposta.v1';
const PARTI = Number(process.env.ESLESME_EPOSTA_PARTI || 100);
const BEKLEME_MS = 600;

const kuru = process.argv.includes('--kuru');

export function kacir(deger) {
  return String(deger ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const tekSatir = (d, n) => String(d ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

/** Yalnız site içi yol bağlantıya dönüşüyor; dış adres ya da şema yok. */
export function guvenliBaglanti(hedef) {
  return typeof hedef === 'string' && /^\/(?!\/)/.test(hedef) ? `${SITE}${hedef}` : `${SITE}/`;
}

export function konuKur({ ilanlar = [], burslar = [], ilan_toplam = 0, burs_toplam = 0 }) {
  const i = ilan_toplam || ilanlar.length;
  const b = burs_toplam || burslar.length;
  const uygunBurs = burslar.some((x) => x?.uygun === true);
  if (i > 0 && b > 0) return `Bölümüne uygun ${i} yeni ilan ve ${b} yeni burs`;
  if (i > 0) return i === 1 ? `Bölümüne uygun yeni ilan: ${tekSatir(ilanlar[0]?.baslik, 80)}` : `Bölümüne uygun ${i} yeni ilan`;
  if (uygunBurs) return b === 1 ? 'Sana uygun yeni bir burs yayında' : `${b} yeni burs, aralarında sana uygun olan var`;
  return b === 1 ? `Yeni burs: ${tekSatir(burslar[0]?.baslik, 80)}` : `${b} yeni burs ilanı`;
}

/**
 * Durumsuz HMAC token: kimlik + son kullanma + imza. Veritabanına yazılmıyor.
 * İmzalanan metin amaçla başlıyor; başka bir uç noktanın token'ı geçmiyor.
 */
export async function abonelikTokeni(studentId, sir, simdi = Date.now()) {
  const bitis = Math.floor(simdi / 1000) + 60 * 60 * 24 * 60;
  const govde = `${AMAC}.${studentId}.${bitis}`;
  const anahtar = await crypto.subtle.importKey('raw', new TextEncoder().encode(sir), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const imza = await crypto.subtle.sign('HMAC', anahtar, new TextEncoder().encode(govde));
  return `${studentId}.${bitis}.${Buffer.from(new Uint8Array(imza)).toString('base64url')}`;
}

export const cikisAdresi = (token) => `${SITE}/api/eslesme-aboneligi?t=${encodeURIComponent(token)}`;

const UYGUN_ROZET =
  '<span style="display:inline-block;margin-left:6px;padding:1px 8px;border-radius:9px;background:#DCFCE7;color:#166534;font:600 11px system-ui;vertical-align:middle">Sana uygun</span>';

function kalemSatiri(k, burs) {
  return [
    '<tr><td style="padding:10px 0;border-bottom:1px solid #E5E7EB">',
    `<a href="${kacir(guvenliBaglanti(k.yol))}" style="font:600 15px system-ui;color:#1D4ED8;text-decoration:none">${kacir(tekSatir(k.baslik, 160))}</a>`,
    burs && k.uygun === true ? UYGUN_ROZET : '',
    k.alt ? `<div style="font:13px system-ui;color:#4B5563;margin-top:2px">${kacir(tekSatir(k.alt, 160))}</div>` : '',
    '</td></tr>',
  ].join('');
}

function bolum({ baslik, kalemler, toplam, burs, tumuYol, tumuMetin }) {
  if (!kalemler.length) return '';
  const kalan = Math.max(0, toplam - kalemler.length);
  return [
    `<p style="margin:24px 0 4px;font:700 16px system-ui;color:#111827">${baslik}</p>`,
    '<table role="presentation" style="border-collapse:collapse;width:100%">',
    kalemler.map((k) => kalemSatiri(k, burs)).join(''),
    '</table>',
    kalan > 0
      ? `<p style="margin:10px 0 0;font:14px system-ui"><a href="${SITE}${tumuYol}" style="color:#1D4ED8">Ve ${kalan} ${tumuMetin} daha</a></p>`
      : '',
  ].join('\n');
}

export function govdeKur(k, token) {
  const ilanlar = Array.isArray(k.ilanlar) ? k.ilanlar : [];
  const burslar = Array.isArray(k.burslar) ? k.burslar : [];
  const merhaba = k.ad ? `Merhaba ${kacir(tekSatir(k.ad, 40))},` : 'Merhaba,';
  return [
    '<div style="font:15px/1.5 system-ui;color:#111827;max-width:560px">',
    `<p style="margin:0 0 4px">${merhaba}</p>`,
    '<p style="margin:0">Son günlerde StajımVar\'a eklenenler:</p>',
    bolum({ baslik: 'Bölümüne uygun yeni ilanlar', kalemler: ilanlar, toplam: k.ilan_toplam ?? ilanlar.length, burs: false, tumuYol: '/staj-ilanlari', tumuMetin: 'ilan' }),
    bolum({ baslik: 'Yeni burslar', kalemler: burslar, toplam: k.burs_toplam ?? burslar.length, burs: true, tumuYol: '/burslar', tumuMetin: 'burs' }),
    burslar.length && !burslar.every((b) => b.uygun === true)
      ? '<p style="margin:10px 0 0;font:12px system-ui;color:#6B7280">Şartlarını henüz doğrulamadığımız burslarda "Sana uygun" yazmıyor; başvurmadan önce burs sayfasındaki şartlara bak.</p>'
      : '',
    '<p style="margin:28px 0 0;font:12px system-ui;color:#6B7280">',
    'Bu e-postayı, StajımVar\'dan ilan ve burs e-postası almayı seçtiğin için alıyorsun. Günde en çok bir e-posta gönderiyoruz.<br>',
    `<a href="${SITE}/ayarlar/bildirimler" style="color:#6B7280">Bildirim ayarları</a> · `,
    `<a href="${kacir(cikisAdresi(token))}" style="color:#6B7280">Bu e-postaları kapat</a>`,
    '</p>',
    '</div>',
  ].filter(Boolean).join('\n');
}

export function duzMetinKur(k, token) {
  const satir = (x) =>
    `- ${tekSatir(x.baslik, 160)}${x.uygun === true ? ' (Sana uygun)' : ''}${x.alt ? ` · ${tekSatir(x.alt, 120)}` : ''}\n  ${guvenliBaglanti(x.yol)}`;
  const ilanlar = Array.isArray(k.ilanlar) ? k.ilanlar : [];
  const burslar = Array.isArray(k.burslar) ? k.burslar : [];
  const parcalar = [k.ad ? `Merhaba ${tekSatir(k.ad, 40)},` : 'Merhaba,'];
  if (ilanlar.length) parcalar.push(`Bölümüne uygun yeni ilanlar:\n${ilanlar.map(satir).join('\n')}`);
  if (burslar.length) parcalar.push(`Yeni burslar:\n${burslar.map(satir).join('\n')}`);
  parcalar.push(`Bu e-postaları kapatmak için: ${cikisAdresi(token)}`);
  return parcalar.join('\n\n');
}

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

async function gonder(k) {
  const token = await abonelikTokeni(k.student_id, ABONELIK_SIRRI);
  const y = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND}`,
      'content-type': 'application/json',
      'Idempotency-Key': `eslesme-${k.student_id}-${k.gun}-${k.run_id}`,
    },
    body: JSON.stringify({
      from: GONDEREN,
      to: [k.alici],
      subject: konuKur(k),
      html: govdeKur(k, token),
      text: duzMetinKur(k, token),
      headers: {
        'List-Unsubscribe': `<${cikisAdresi(token)}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    }),
  });
  if (!y.ok) {
    const ham = (await y.text()).slice(0, 200).replace(/Bearer\s+\S+/gi, 'Bearer ***');
    throw new Error(`Resend HTTP ${y.status}: ${ham}`);
  }
}

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

export const GONDERIM_BASLANGIC_SAATI = 8;
export const GONDERIM_BITIS_SAATI = 21;

/** İstanbul saatiyle 08.00 (dahil) ile 21.00 (hariç) arası mı? */
export function gonderimSaatiMi(simdi = new Date()) {
  const saat = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', hourCycle: 'h23' }).format(simdi),
  );
  return saat >= GONDERIM_BASLANGIC_SAATI && saat < GONDERIM_BITIS_SAATI;
}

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

  if (!kuru && !gonderimSaatiMi()) {
    console.log('İstanbul saatiyle 08.00-21.00 dışında; gönderim yok, sonraki çalışma gönderecek.');
    return;
  }

  const hazirlik = await rpc('eslesme_epostalarini_hazirla', { p_kuru: kuru });
  console.log(`Hazırlık: ${Object.entries(hazirlik ?? {}).map(([a, d]) => `${a}: ${d}`).join(' · ')}`);
  if (kuru) return;

  const kosular = await rpc('eslesme_eposta_kuyruktan_al', { p_adet: PARTI, p_kilit_dakika: 15 });
  if (!kosular?.length) {
    console.log('Kuyruk boş.');
    return;
  }
  let basarili = 0;
  let basarisiz = 0;
  for (const k of kosular) {
    try {
      await gonder(k);
      await rpc('eslesme_eposta_isaretle', { p_student: k.student_id, p_gun: k.gun, p_basarili: true });
      basarili += 1;
    } catch (hata) {
      basarisiz += 1;
      const mesaj = hata instanceof Error ? hata.message : String(hata);
      console.log(`  BAŞARISIZ ${String(k.student_id).slice(0, 8)}: ${mesaj}`);
      await rpc('eslesme_eposta_isaretle', { p_student: k.student_id, p_gun: k.gun, p_basarili: false, p_hata: mesaj }).catch((e) =>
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
