/**
 * EŞLEŞME E-POSTASI ŞABLONLARI — ORTAK (20270315010000)
 *
 * Bölüme uygun ilan özeti ve şirket ilanı anlık e-postasının konu, HTML ve
 * düz metin kurucuları. İKİ YERDEN kullanılıyor:
 *   · supabase/functions/eslesme-tetik (Deno; pg_cron çağırıyor, asıl gönderici)
 *   · scripts/eslesme-epostasi.mjs (Node; GitHub'da elle çalıştırılan yedek)
 * Metin ve Idempotency-Key tek yerde: iki gönderici aynı kuyruktan aynı
 * anahtarla gönderdiği için aynı e-posta iki kez gitmiyor.
 *
 * Yalnız saf JavaScript ve iki ortamda da olan web API'leri (crypto.subtle,
 * btoa, TextEncoder, Intl). Node'a özgü Buffer ya da Deno'ya özgü API yok.
 */

import { SITE, ILETISIM, kacir, tekSatir, merhaba, adliKonu, basHarfler, dugme, kutu, rozet, cerceve, duzAltbilgi } from './ogrenci-sablon.mjs';

export { SITE, ILETISIM, kacir };
export const AMAC = 'eslesme-eposta.v1';
export const VARSAYILAN_GONDEREN = 'StajımVar <basvuru@stajimvar.com>';

/** Bayt dizisi → base64url (dolgusuz). Node 22 ve Deno'da aynı sonuç. */
export function base64url(baytlar) {
  let ikili = '';
  for (const b of baytlar) ikili += String.fromCharCode(b);
  return btoa(ikili).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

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

function ozetKonusu({ ilanlar = [], burslar = [], ilan_toplam = 0, burs_toplam = 0 }) {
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
  return `${studentId}.${bitis}.${base64url(new Uint8Array(imza))}`;
}

export const cikisAdresi = (token) => `${SITE}/api/eslesme-aboneligi?t=${encodeURIComponent(token)}`;

const UYGUN_ROZET =
  '<span style="display:inline-block;margin-left:6px;padding:1px 8px;border-radius:9px;background-color:#DCFCE7;color:#166534;font-weight:600;font-size:11px;vertical-align:middle">Sana uygun</span>';

/* Görünüm 19 Aralık 2026'dan beri ortak öğrenci çerçevesinde (_shared/ogrenci-sablon.mjs). */
const cikisBaglantisi = (token) => [['Bu e-postaları kapat', cikisAdresi(token)]];

function kalemSatiri(k, burs) {
  return [
    '<tr><td style="padding:10px 0;border-bottom:1px solid #dfe7f5">',
    `<a href="${kacir(guvenliBaglanti(k.yol))}" style="font-weight:700;font-size:15px;color:#0b1b3f;text-decoration:none">${kacir(tekSatir(k.baslik, 160))}</a>`,
    burs && k.uygun === true ? UYGUN_ROZET : '',
    k.alt ? `<div style="font-size:13px;color:#4a5878;margin-top:2px">${kacir(tekSatir(k.alt, 160))}</div>` : '',
    '</td></tr>',
  ].join('');
}

function bolum({ baslik, kalemler, toplam, burs, tumuYol, tumuMetin }) {
  if (!kalemler.length) return '';
  const kalan = Math.max(0, toplam - kalemler.length);
  const liste = [
    `<div style="font-weight:800;font-size:16px;color:#0b1b3f;margin:0 0 2px">${baslik}</div>`,
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">',
    kalemler.map((k) => kalemSatiri(k, burs)).join(''),
    '</table>',
    kalan > 0
      ? `<div style="margin:10px 0 0;font-size:14px"><a href="${SITE}${tumuYol}" style="color:#1f5bff">Ve ${kalan} ${tumuMetin} daha</a></div>`
      : '',
  ].join('');
  return kutu(liste);
}

export function konuKur(k) {
  return adliKonu(k?.ad, ozetKonusu(k ?? {}));
}

export function govdeKur(k, token) {
  const ilanlar = Array.isArray(k.ilanlar) ? k.ilanlar : [];
  const burslar = Array.isArray(k.burslar) ? k.burslar : [];
  const govde = [
    bolum({ baslik: 'Bölümüne uygun yeni ilanlar', kalemler: ilanlar, toplam: k.ilan_toplam ?? ilanlar.length, burs: false, tumuYol: '/staj-ilanlari', tumuMetin: 'ilan' }),
    bolum({ baslik: 'Yeni burslar', kalemler: burslar, toplam: k.burs_toplam ?? burslar.length, burs: true, tumuYol: '/burslar', tumuMetin: 'burs' }),
    burslar.length && !burslar.every((b) => b.uygun === true)
      ? '<tr><td style="padding:4px 28px 0;font-size:12px;line-height:1.5;color:#4a5878">Şartlarını henüz doğrulamadığımız burslarda "Sana uygun" yazmıyor; başvurmadan önce burs sayfasındaki şartlara bak.</td></tr>'
      : '',
    ilanlar.length ? dugme(`${SITE}/staj-ilanlari`, 'Tüm ilanları gör') : dugme(`${SITE}/burslar`, 'Tüm bursları gör'),
  ].filter(Boolean).join('\n');
  return cerceve({
    onizleme: ozetKonusu(k),
    ad: k.ad,
    baslik: 'Sana uygun',
    vurgu: ilanlar.length ? 'yeni ilanlar var' : 'yeni burslar var',
    giris: "Son günlerde StajımVar'a eklenenler:",
    govde,
    neden: "Bu e-postayı, StajımVar'dan ilan ve burs e-postası almayı seçtiğin için alıyorsun. Günde en çok bir özet gönderiyoruz.",
    ekBaglantilar: cikisBaglantisi(token),
  });
}

export function duzMetinKur(k, token) {
  const satir = (x) =>
    `- ${tekSatir(x.baslik, 160)}${x.uygun === true ? ' (Sana uygun)' : ''}${x.alt ? ` · ${tekSatir(x.alt, 120)}` : ''}\n  ${guvenliBaglanti(x.yol)}`;
  const ilanlar = Array.isArray(k.ilanlar) ? k.ilanlar : [];
  const burslar = Array.isArray(k.burslar) ? k.burslar : [];
  const parcalar = [merhaba(k.ad), "Son günlerde StajımVar'a eklenenler:"];
  if (ilanlar.length) parcalar.push(`Bölümüne uygun yeni ilanlar:\n${ilanlar.map(satir).join('\n')}`);
  if (burslar.length) parcalar.push(`Yeni burslar:\n${burslar.map(satir).join('\n')}`);
  parcalar.push(duzAltbilgi([`Bu e-postaları kapatmak için: ${cikisAdresi(token)}`]));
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
  return adliKonu(k?.ad, sirketliKonu(ilan) ?? `Bölümüne uygun yeni ilan: ${tekSatir(ilan.baslik, 80)}`);
}

function anlikGiris(k) {
  const ilan = k?.ilan ?? {};
  const sirket = tekSatir(ilan.sirket, 60);
  const ne = ilan.staj === true ? 'yeni bir staj ilanı' : 'yeni bir ilan';
  const kiminle = k?.bolum ? `${tekSatir(k.bolum, 80)} bölümüyle` : 'senin alanınla';
  return `${sirket || 'Bir şirket'}, StajımVar'da ${ne} açtı ve ilan ${kiminle} eşleşiyor.`;
}

/** "İstanbul · Ücretli · Son başvuru 27 Aralık 2026" parçaları. */
function anlikAyrintilar(ilan) {
  const parcalar = [];
  if (ilan.sehir) parcalar.push(tekSatir(ilan.sehir, 60));
  if (ilan.ucretli === true) parcalar.push('Ücretli');
  else if (ilan.ucretli === false) parcalar.push('Ücretsiz');
  const son = tarihYaz(ilan.son_basvuru);
  if (son) parcalar.push(`Son başvuru ${son}`);
  return parcalar;
}

export function anlikGovdeKur(k, token) {
  const ilan = k?.ilan ?? {};
  const sirket = tekSatir(ilan.sirket, 60);
  const ayrinti = anlikAyrintilar(ilan);
  const kart = kutu(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
      `<td width="52" valign="top">${rozet(basHarfler(sirket || ilan.baslik))}</td>` +
      `<td style="padding-left:12px"><a href="${kacir(guvenliBaglanti(ilan.yol))}" style="font-weight:800;font-size:16px;color:#0b1b3f;text-decoration:none">${kacir(tekSatir(ilan.baslik, 160))}</a>` +
      (sirket ? `<div style="font-size:14px;color:#4a5878;margin-top:2px">${kacir(sirket)}</div>` : '') +
      '</td></tr>' +
      (ayrinti.length ? `<tr><td colspan="2" style="padding-top:10px;font-size:13px;color:#33415f">${kacir(ayrinti.join(' · '))}</td></tr>` : '') +
      '</table>',
  );
  return cerceve({
    onizleme: anlikGiris(k),
    ad: k?.ad,
    baslik: 'Sana uygun',
    vurgu: 'yeni bir ilan var',
    giris: anlikGiris(k),
    govde: [
      kart,
      dugme(guvenliBaglanti(ilan.yol), 'İlanı incele ve başvur'),
      `<tr><td style="padding:4px 28px 0;font-size:14px;line-height:1.55;color:#4a5878">Bu ilanı şirket StajımVar'da kendisi açtı. Tüm staj ve iş ilanlarına <a href="${SITE}/staj-ilanlari" style="color:#1f5bff">StajımVar'dan</a> bakabilirsin.</td></tr>`,
    ].join('\n'),
    neden: "Bu e-postayı, StajımVar'dan ilan ve burs e-postası almayı seçtiğin için alıyorsun. Bölümüne uygun bir şirket ilan açtığında günde en çok bir kez yazıyoruz.",
    ekBaglantilar: cikisBaglantisi(token),
  });
}

export function anlikDuzMetinKur(k, token) {
  const ilan = k?.ilan ?? {};
  const parcalar = [
    merhaba(k?.ad),
    anlikGiris(k),
    [tekSatir(ilan.baslik, 160), tekSatir(ilan.sirket, 60), anlikAyrintilar(ilan).join(' · ')].filter(Boolean).join('\n'),
    `İlanı incele ve başvur: ${guvenliBaglanti(ilan.yol)}`,
    duzAltbilgi([`Bu e-postaları kapatmak için: ${cikisAdresi(token)}`]),
  ];
  return parcalar.join('\n\n');
}

// TÜRLER VE RESEND İSTEĞİ ------------------------------------------------------------

/** Tür başına: hazırlık, kuyruk, işaret RPC'leri; konu/gövde kurucuları; anahtar öneki. */
export const TURLER = {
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

/** Aynı koşu her yeniden denemede aynı anahtarı üretir (tür + kişi + gün + run_id). */
export const idempotencyAnahtari = (tur, k) => `${tur.onek}-${k.student_id}-${k.gun}-${k.run_id}`;

/** Resend /emails gövdesi: konu, HTML, düz metin ve tek tıkla çıkış başlıkları. */
export function resendGovdesi(tur, k, token, gonderen) {
  return {
    from: gonderen || VARSAYILAN_GONDEREN,
    to: [k.alici],
    subject: tur.konu(k),
    html: tur.html(k, token),
    text: tur.metin(k, token),
    headers: {
      'List-Unsubscribe': `<${cikisAdresi(token)}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}
