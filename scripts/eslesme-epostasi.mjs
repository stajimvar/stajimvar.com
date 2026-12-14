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

const ADRES = process.env.SUPABASE_URL;
const ANAHTAR = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND = process.env.RESEND_API_KEY;
const GONDEREN = process.env.ESLESME_FROM || process.env.RESEND_FROM || 'StajımVar <basvuru@stajimvar.com>';
const ABONELIK_SIRRI = process.env.OZET_ABONELIK_SIRRI;
export const SITE = 'https://stajimvar.com';
export const AMAC = 'eslesme-eposta.v1';
export const ILETISIM = 'iletisim@stajimvar.com';
const PARTI = Number(process.env.ESLESME_EPOSTA_PARTI || 100);
const BEKLEME_MS = 600;

const kuru = process.argv.includes('--kuru');
const anlik = process.argv.includes('--anlik');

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

/** "Aselsan stajyer arıyor: Yazılım stajyeri" — şirket adı yoksa null. */
function sirketliKonu(ilan) {
  const sirket = tekSatir(ilan?.sirket, 60);
  if (!sirket) return null;
  const baslik = tekSatir(ilan?.baslik, 80);
  return ilan?.staj === true ? `${sirket} stajyer arıyor: ${baslik}` : `${sirket} yeni bir ilan açtı: ${baslik}`;
}

export function konuKur({ ilanlar = [], burslar = [], ilan_toplam = 0, burs_toplam = 0 }) {
  const i = ilan_toplam || ilanlar.length;
  const b = burs_toplam || burslar.length;
  const uygunBurs = burslar.some((x) => x?.uygun === true);
  const sirket = tekSatir(ilanlar[0]?.sirket, 60);
  if (i > 0 && b > 0) {
    if (sirket) return i === 1 ? `${sirketliKonu(ilanlar[0])} (+${b} yeni burs)` : `${sirket} dahil ${i} yeni ilan ve ${b} yeni burs seni bekliyor`;
    return `Bölümüne uygun ${i} yeni ilan ve ${b} yeni burs`;
  }
  if (i > 0) {
    if (sirket) return i === 1 ? sirketliKonu(ilanlar[0]) : `${sirket} ve bölümüne uygun ${i - 1} ilan daha`;
    return i === 1 ? `Bölümüne uygun yeni ilan: ${tekSatir(ilanlar[0]?.baslik, 80)}` : `Bölümüne uygun ${i} yeni ilan`;
  }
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

function dugme(href, metin) {
  return `<p style="margin:24px 0 0"><a href="${kacir(href)}" style="display:inline-block;padding:12px 22px;border-radius:8px;background:#2563EB;color:#FFFFFF;font:600 15px system-ui;text-decoration:none">${kacir(metin)}</a></p>`;
}

/** Görünmeyen önizleme satırı: gelen kutusunda konunun altında görünür. */
function onBaslik(metin) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${kacir(tekSatir(metin, 140))}</div>`;
}

/** Ortak çerçeve: logo, beyaz kart, altbilgi (izin nedeni, ayarlar, çıkış, iletişim). */
function cerceve({ onizleme, icerik, neden, token }) {
  return [
    '<div style="background:#F3F4F6;padding:24px 12px">',
    onBaslik(onizleme),
    '<div style="max-width:560px;margin:0 auto">',
    `<p style="margin:0 0 16px;text-align:center"><a href="${SITE}/" style="text-decoration:none;font:800 22px system-ui;color:#111827">`,
    `<img src="${SITE}/logo.png" alt="" width="28" height="28" style="vertical-align:middle;margin-right:6px;border:0">`,
    'Stajım<span style="color:#2563EB">Var</span></a></p>',
    '<div style="background:#FFFFFF;border-radius:12px;padding:24px;font:15px/1.5 system-ui;color:#111827">',
    icerik,
    '</div>',
    '<p style="margin:16px 8px 0;font:12px/1.6 system-ui;color:#6B7280;text-align:center">',
    `${neden}<br>`,
    `<a href="${SITE}/ayarlar/bildirimler" style="color:#6B7280">Bildirim ayarları</a> · `,
    `<a href="${kacir(cikisAdresi(token))}" style="color:#6B7280">Bu e-postaları kapat</a><br>`,
    `StajımVar · <a href="${SITE}/" style="color:#6B7280">stajimvar.com</a> · <a href="mailto:${ILETISIM}" style="color:#6B7280">${ILETISIM}</a>`,
    '</p>',
    '</div>',
    '</div>',
  ].join('\n');
}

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
  const icerik = [
    `<p style="margin:0 0 4px">${merhaba}</p>`,
    '<p style="margin:0">Son günlerde StajımVar\'a eklenenler:</p>',
    bolum({ baslik: 'Bölümüne uygun yeni ilanlar', kalemler: ilanlar, toplam: k.ilan_toplam ?? ilanlar.length, burs: false, tumuYol: '/staj-ilanlari', tumuMetin: 'ilan' }),
    bolum({ baslik: 'Yeni burslar', kalemler: burslar, toplam: k.burs_toplam ?? burslar.length, burs: true, tumuYol: '/burslar', tumuMetin: 'burs' }),
    burslar.length && !burslar.every((b) => b.uygun === true)
      ? '<p style="margin:10px 0 0;font:12px system-ui;color:#6B7280">Şartlarını henüz doğrulamadığımız burslarda "Sana uygun" yazmıyor; başvurmadan önce burs sayfasındaki şartlara bak.</p>'
      : '',
    ilanlar.length ? dugme(`${SITE}/staj-ilanlari`, 'Tüm ilanları gör') : dugme(`${SITE}/burslar`, 'Tüm bursları gör'),
  ].filter(Boolean).join('\n');
  return cerceve({
    onizleme: konuKur(k),
    icerik,
    neden: 'Bu e-postayı, StajımVar\'dan ilan ve burs e-postası almayı seçtiğin için alıyorsun. Günde en çok bir özet gönderiyoruz.',
    token,
  });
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
  parcalar.push(`StajımVar · ${SITE} · ${ILETISIM}`);
  return parcalar.join('\n\n');
}

// ANLIK E-POSTA -----------------------------------------------------------------

/** "2027-01-20" → "20 Ocak 2027"; tanınmayan değer boş. */
export function tarihYaz(gun) {
  if (typeof gun !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(gun)) return '';
  const t = new Date(`${gun}T00:00:00Z`);
  if (Number.isNaN(t.getTime())) return '';
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t);
}

export function anlikKonuKur(k) {
  const ilan = k?.ilan ?? {};
  return sirketliKonu(ilan) ?? `Bölümüne uygun yeni ilan: ${tekSatir(ilan.baslik, 80)}`;
}

function anlikGiris(k) {
  const ilan = k?.ilan ?? {};
  const sirket = tekSatir(ilan.sirket, 60);
  const ne = ilan.staj === true ? 'yeni bir staj ilanı' : 'yeni bir ilan';
  const kiminle = k?.bolum ? `${tekSatir(k.bolum, 80)} bölümüyle` : 'senin alanınla';
  return `${sirket || 'Bir şirket'}, StajımVar'da ${ne} açtı ve ilan ${kiminle} eşleşiyor.`;
}

function anlikAyrintilar(ilan) {
  const satirlar = [];
  if (ilan.sehir) satirlar.push(['Konum', tekSatir(ilan.sehir, 60)]);
  const son = tarihYaz(ilan.son_basvuru);
  if (son) satirlar.push(['Son başvuru', son]);
  if (ilan.ucretli === true) satirlar.push(['Ücret', 'Ücretli']);
  else if (ilan.ucretli === false) satirlar.push(['Ücret', 'Ücretsiz']);
  return satirlar;
}

export function anlikGovdeKur(k, token) {
  const ilan = k?.ilan ?? {};
  const merhaba = k?.ad ? `Merhaba ${kacir(tekSatir(k.ad, 40))},` : 'Merhaba,';
  const sirket = tekSatir(ilan.sirket, 60);
  const icerik = [
    `<p style="margin:0 0 4px">${merhaba}</p>`,
    `<p style="margin:0">${kacir(anlikGiris(k))}</p>`,
    '<div style="margin:20px 0 0;padding:16px;border:1px solid #E5E7EB;border-radius:10px">',
    `<a href="${kacir(guvenliBaglanti(ilan.yol))}" style="font:700 17px system-ui;color:#111827;text-decoration:none">${kacir(tekSatir(ilan.baslik, 160))}</a>`,
    sirket ? `<div style="font:14px system-ui;color:#4B5563;margin-top:2px">${kacir(sirket)}</div>` : '',
    anlikAyrintilar(ilan)
      .map(([a, d]) => `<div style="font:13px system-ui;color:#4B5563;margin-top:6px"><b style="color:#111827">${kacir(a)}:</b> ${kacir(d)}</div>`)
      .join(''),
    '</div>',
    dugme(guvenliBaglanti(ilan.yol), 'İlanı incele ve başvur'),
    '<p style="margin:16px 0 0;font:13px system-ui;color:#6B7280">Bu ilanı şirket StajımVar\'da kendisi açtı.</p>',
  ].filter(Boolean).join('\n');
  return cerceve({
    onizleme: anlikGiris(k),
    icerik,
    neden: 'Bu e-postayı, StajımVar\'dan ilan ve burs e-postası almayı seçtiğin için alıyorsun. Bölümüne uygun bir şirket ilan açtığında günde en çok bir kez yazıyoruz.',
    token,
  });
}

export function anlikDuzMetinKur(k, token) {
  const ilan = k?.ilan ?? {};
  const parcalar = [
    k?.ad ? `Merhaba ${tekSatir(k.ad, 40)},` : 'Merhaba,',
    anlikGiris(k),
    [tekSatir(ilan.baslik, 160), tekSatir(ilan.sirket, 60), ...anlikAyrintilar(ilan).map(([a, d]) => `${a}: ${d}`)]
      .filter(Boolean)
      .join('\n'),
    `İlanı incele ve başvur: ${guvenliBaglanti(ilan.yol)}`,
    `Bu e-postaları kapatmak için: ${cikisAdresi(token)}`,
    `StajımVar · ${SITE} · ${ILETISIM}`,
  ];
  return parcalar.join('\n\n');
}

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

/** Tür başına: hazırlık, kuyruk, işaret RPC'leri; konu/gövde kurucuları; anahtar öneki. */
const TURLER = {
  ozet: {
    hazirla: 'eslesme_epostalarini_hazirla',
    kuyruk: 'eslesme_eposta_kuyruktan_al',
    isaretle: 'eslesme_eposta_isaretle',
    onek: 'eslesme',
    konu: konuKur,
    html: govdeKur,
    metin: duzMetinKur,
  },
  anlik: {
    hazirla: 'eslesme_anlik_hazirla',
    kuyruk: 'eslesme_anlik_kuyruktan_al',
    isaretle: 'eslesme_anlik_isaretle',
    onek: 'eslesme-anlik',
    konu: anlikKonuKur,
    html: anlikGovdeKur,
    metin: anlikDuzMetinKur,
  },
};

async function gonder(tur, k) {
  const token = await abonelikTokeni(k.student_id, ABONELIK_SIRRI);
  const y = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND}`,
      'content-type': 'application/json',
      'Idempotency-Key': `${tur.onek}-${k.student_id}-${k.gun}-${k.run_id}`,
    },
    body: JSON.stringify({
      from: GONDEREN,
      to: [k.alici],
      subject: tur.konu(k),
      html: tur.html(k, token),
      text: tur.metin(k, token),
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
