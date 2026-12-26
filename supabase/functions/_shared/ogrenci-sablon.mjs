/**
 * ÖĞRENCİ E-POSTA ŞABLONU — ORTAK ÇERÇEVE (19 Aralık 2026, kullanıcı isteği)
 *
 * NEDEN
 * -----
 * Gmail'de Birincil'e düşen tasarım (19 Aralık 2026 denemesi): kişiye hitap
 * eden konu (emoji yok), "Merhaba <Ad>," ilk satırı, yalnız tablo düzeni ve
 * bgcolor öznitelikleri (gradyan yok, görsel yok), her e-postada düz metin
 * sürümü. Emojili konu, gradyan ve düz metinsiz sürüm Promosyonlar'a düşmüştü.
 * Örnekler: proje klasöründeki eposta-sablonlari/ (hosgeldin, ilan, mesaj).
 *
 * KULLANANLAR
 *   · _shared/eslesme-sablon.mjs (ilan eşleşme özeti ve anlık ilan e-postası)
 *   · eposta-tetik/index.ts ve scripts/bildirim-epostasi.mjs (okunmamış mesaj)
 *
 * Yalnız saf JavaScript: Node 22 ve Deno'da aynı çıktı.
 */

export const SITE = 'https://stajimvar.com';
export const ILETISIM = 'iletisim@stajimvar.com';
export const TERCIHLER = `${SITE}/ayarlar/bildirimler`;
export const GIZLILIK = `${SITE}/gizlilik`;

const MAVI = '#1f5bff';
const LACIVERT = '#0b1b3f';
const GRI = '#4a5878';
const KUTU = '#f2f6fd';

export function kacir(deger) {
  return String(deger ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const tekSatir = (d, n) => String(d ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

/** "Merhaba Oğulcan," ya da adı yoksa "Merhaba,". */
export const merhaba = (ad) => (tekSatir(ad, 40) ? `Merhaba ${tekSatir(ad, 40)},` : 'Merhaba,');

/**
 * Konuya ad öneki: "Oğulcan, ..." ya da adı yoksa olduğu gibi. Kalıp açılışlar
 * ("Bölümüne", "Yeni", "Sana") virgülden sonra küçük harfle; şirket adı olduğu gibi.
 */
export function adliKonu(ad, konu) {
  const a = tekSatir(ad, 40);
  if (!a) return konu;
  const k = /^(Bölümüne|Yeni|Sana)\b/u.test(konu) ? konu[0].toLocaleLowerCase('tr-TR') + konu.slice(1) : konu;
  return `${a}, ${k}`;
}

/** "Levi Strauss & Co." → "LS", "Aselsan" → "AS"; harf yoksa boş. */
export function basHarfler(ad) {
  const kelimeler = tekSatir(ad, 80)
    .split(/\s+/)
    .map((k) => k.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  if (!kelimeler.length) return '';
  const harfler = kelimeler.length > 1 ? kelimeler[0][0] + kelimeler[1][0] : kelimeler[0].slice(0, 2);
  return harfler.toLocaleUpperCase('tr-TR');
}

/** Tablo düğme: hap biçimli, bgcolor ile (Outlook ve Gmail aynı görünür). */
export function dugme(href, metin) {
  return [
    `<tr><td align="center" style="padding:16px 28px 8px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>`,
    `<td bgcolor="${MAVI}" style="background-color:${MAVI};border-radius:999px">`,
    `<a href="${kacir(href)}" style="display:block;padding:14px 32px;color:#ffffff;font-weight:700;font-size:16px;text-decoration:none">${kacir(metin)} &rarr;</a>`,
    '</td></tr></table></td></tr>',
  ].join('');
}

/** Açık mavi kutu (ilan kartı, mesaj kartı, madde listesi). */
export function kutu(icerik) {
  return `<tr><td style="padding:10px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${KUTU}" style="background-color:${KUTU};border-radius:12px"><tr><td style="padding:14px 16px">${icerik}</td></tr></table></td></tr>`;
}

/** Baş harf rozeti: kare (şirket) ya da yuvarlak (kişi). */
export function rozet(metin, { yuvarlak = false } = {}) {
  const boy = yuvarlak ? 44 : 48;
  const zemin = yuvarlak ? '#c9d8f5' : '#1d2a4a';
  const renk = yuvarlak ? '#1f3a7a' : '#ffffff';
  const kose = yuvarlak ? 22 : 8;
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="${boy}" height="${boy}" bgcolor="${zemin}" align="center" style="background-color:${zemin};border-radius:${kose}px;color:${renk};font-weight:800;font-size:${yuvarlak ? 15 : 14}px">${kacir(metin || '·')}</td></tr></table>`;
}

/** Görünmeyen önizleme satırı: gelen kutusunda konunun altında görünür. */
function onBaslik(metin) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${kacir(tekSatir(metin, 140))}</div>`;
}

/**
 * Ortak çerçeve. `govde` hazır tablo satırları (<tr>…</tr>); `neden` altbilgide
 * e-postanın neden gönderildiği; `ekBaglantilar` altbilgiye eklenen [metin, adres]
 * çiftleri (ör. tek tıkla çıkış).
 */
export function cerceve({ onizleme, ad, baslik, vurgu, giris, govde = '', neden = '', ekBaglantilar = [] }) {
  const altLink = (metin, adres) => `<a href="${kacir(adres)}" style="color:#7a869f">${kacir(metin)}</a>`;
  const baglantilar = [['E-posta tercihlerini yönet', TERCIHLER], ...ekBaglantilar, ['Gizlilik Politikası', GIZLILIK]]
    .map(([m, a]) => altLink(m, a))
    .join(' &nbsp;|&nbsp; ');
  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef3fb" style="background-color:#eef3fb"><tr><td align="center" style="padding:20px 8px">`,
    onBaslik(onizleme),
    `<table role="presentation" width="560" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:560px;width:100%;background-color:#ffffff;border-radius:16px;font-family:Arial,Helvetica,sans-serif;color:${LACIVERT}">`,
    `<tr><td style="padding:24px 28px 0"><a href="${SITE}/" style="text-decoration:none"><span style="font-size:26px;font-weight:800;color:${LACIVERT}">Stajım</span><span style="font-size:26px;font-weight:800;color:${MAVI}">Var</span></a></td></tr>`,
    `<tr><td style="padding:12px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="3" bgcolor="${MAVI}" style="background-color:${MAVI};font-size:0;line-height:0">&nbsp;</td></tr></table></td></tr>`,
    `<tr><td style="padding:22px 28px 0;font-size:16px;line-height:1.55;color:${LACIVERT}">${kacir(merhaba(ad))}</td></tr>`,
    `<tr><td style="padding:22px 28px 4px;font-size:26px;line-height:1.2;font-weight:800;color:${LACIVERT}">${kacir(baslik)}<br><span style="color:${MAVI}">${kacir(vurgu)}</span></td></tr>`,
    giris ? `<tr><td style="padding:8px 28px;font-size:15px;line-height:1.55;color:#33415f">${kacir(giris)}</td></tr>` : '',
    govde,
    neden ? `<tr><td style="padding:4px 28px 18px;font-size:13px;line-height:1.55;color:${GRI}">${kacir(neden)}</td></tr>` : '',
    `<tr><td style="padding:20px 28px 6px;text-align:center;border-top:1px solid #e3eaf6"><div style="font-weight:700;font-size:15px">StajımVar Ekibi</div><div style="font-size:13px;color:${GRI};margin-top:4px">Öğrencilerin kariyer yolculuğunda yanındayız.</div>`,
    `<div style="font-size:13px;margin-top:10px"><a href="${SITE}/" style="color:${MAVI};text-decoration:none">stajimvar.com</a> &nbsp;|&nbsp; <a href="mailto:${ILETISIM}" style="color:${MAVI};text-decoration:none">${ILETISIM}</a></div></td></tr>`,
    `<tr><td style="padding:10px 28px 22px;text-align:center;font-size:12px;color:#7a869f">${baglantilar}</td></tr>`,
    '</table></td></tr></table>',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Düz metin altbilgisi (her öğrenci e-postasında aynı). */
export function duzAltbilgi(ekSatirlar = []) {
  return ['StajımVar Ekibi', ...ekSatirlar, `E-posta tercihlerini yönet: ${TERCIHLER}`, `StajımVar · ${SITE} · ${ILETISIM}`].join('\n');
}

// OKUNMAMIŞ MESAJ E-POSTASI (20270308010000, mobil A6) ---------------------------------
/*
  Mesaj bir saat okunmazsa TEK e-posta. 8 Aralık kararı: mesaj METNİ e-postaya
  girmiyor (bildirim satırında da yok). Yalnız gönderenin adı (bildirim
  başlığı "<Ad Soyad> sana mesaj gönderdi.") ve alıcının adı kullanılıyor.
*/

/** "Selin Dikme sana mesaj gönderdi." → "Selin Dikme"; tanınmazsa boş. */
export function mesajGondereni(baslik) {
  const m = tekSatir(baslik, 160).match(/^(.*?)\s+sana mesaj gönderdi\.?$/u);
  return m ? m[1].trim() : '';
}

export function mesajKonusu(b) {
  const kim = mesajGondereni(b?.baslik);
  return kim ? `${tekSatir(kim, 80)} sana mesaj gönderdi` : 'Okunmamış bir mesajın var';
}

export function mesajHtml(b) {
  const kim = mesajGondereni(b?.baslik) || 'Bir kullanıcı';
  const kart = kutu(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="48" valign="top">${rozet(basHarfler(kim), { yuvarlak: true })}</td>` +
      `<td style="padding-left:12px"><div style="font-weight:700;font-size:15px">${kacir(tekSatir(kim, 80))}</div><div style="font-size:13px;color:${GRI}">sana StajımVar'da mesaj gönderdi</div></td></tr>` +
      `<tr><td colspan="2" style="padding-top:10px;font-size:14px;line-height:1.5;color:#1d2a4a">Güvenliğin için mesajın içeriği e-postada yer almaz. Okumak için StajımVar'a giriş yap.</td></tr></table>`,
  );
  return cerceve({
    onizleme: `${kim} sana StajımVar'da mesaj gönderdi.`,
    ad: b?.ad,
    baslik: 'Yeni bir',
    vurgu: 'mesajın var',
    giris: "StajımVar'da sana bir mesaj geldi.",
    govde: kart + dugme(`${SITE}/mesajlar`, 'Mesajı aç'),
    neden: 'Mesaj bir saat okunmadığı için gönderildi; bu e-postaları tercihlerinden kapatabilirsin.',
  });
}

export function mesajMetni(b) {
  const kim = mesajGondereni(b?.baslik) || 'Bir kullanıcı';
  return [
    merhaba(b?.ad),
    `${tekSatir(kim, 80)} sana StajımVar'da mesaj gönderdi. Güvenliğin için mesajın içeriği e-postada yer almaz.`,
    `Mesajı aç: ${SITE}/mesajlar`,
    'Mesaj bir saat okunmadığı için gönderildi.',
    duzAltbilgi(),
  ].join('\n\n');
}

// ÖĞRENCİ HOŞ GELDİN E-POSTASI (20270325010000) ---------------------------------------
/*
  E-postasını doğrulayan her yeni öğrenciye BİR KEZ (hesap e-postası; pazarlama
  izni gerektirmiyor). Kuyruk: ogrenci_hosgeldin_epostalari. Gönderen: eposta-tetik.
*/

const HOSGELDIN_MADDELERI = [
  ['Sana uygun staj ve iş ilanlarını keşfet', '/staj-ilanlari'],
  ['Burs, etkinlik ve yarışmalardan haberdar ol', '/firsatlar'],
  ['Kariyerine destek olacak rehberlere ulaş', '/rehber'],
];

export const hosgeldinKonusu = (k) => adliKonu(k?.ad, 'StajımVar hesabın hazır');

export function hosgeldinHtml(k) {
  const maddeler = HOSGELDIN_MADDELERI.map(
    ([metin, yol]) =>
      `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0"><tr><td width="22" height="22" bgcolor="${MAVI}" align="center" style="background-color:${MAVI};border-radius:11px;color:#ffffff;font-size:13px;font-weight:700">&#10003;</td>` +
      `<td style="padding-left:10px;font-size:15px;color:#1d2a4a"><a href="${SITE}${yol}" style="color:#1d2a4a;text-decoration:none">${kacir(metin)}</a></td></tr></table>`,
  ).join('');
  return cerceve({
    onizleme: 'Hesabın açıldı. Staj, iş, burs ve kariyer fırsatlarına tek yerden ulaşabilirsin.',
    ad: k?.ad,
    baslik: "StajımVar'a",
    vurgu: 'hoş geldin!',
    giris: 'Hesabın açıldı. Artık staj, iş, burs ve kariyer fırsatlarına tek yerden ulaşabilirsin.',
    govde: [
      kutu(maddeler),
      dugme(`${SITE}/profil`, 'Profilini tamamla'),
      `<tr><td style="padding:4px 28px 0;font-size:14px;line-height:1.55;color:${GRI}">Bölümünü ve ilgi alanlarını eklersen sana uygun ilanları daha hızlı gösteririz.</td></tr>`,
    ].join('\n'),
    neden: "Bu e-postayı StajımVar'da yeni bir hesap açtığın için bir kez gönderiyoruz.",
  });
}

export function hosgeldinMetni(k) {
  return [
    merhaba(k?.ad),
    'StajımVar hesabın açıldı. Artık staj, iş, burs ve kariyer fırsatlarına tek yerden ulaşabilirsin.',
    HOSGELDIN_MADDELERI.map(([m, yol]) => `- ${m}: ${SITE}${yol}`).join('\n'),
    `Profilini tamamla: ${SITE}/profil`,
    'Bölümünü ve ilgi alanlarını eklersen sana uygun ilanları daha hızlı gösteririz.',
    duzAltbilgi(),
  ].join('\n\n');
}
